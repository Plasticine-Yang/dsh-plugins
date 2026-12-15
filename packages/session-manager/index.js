/**
 * Host half of the DSH Session Manager bundle.
 *
 * The DSH 0.3 Session API has no delete operation: `archivedSessionIds` only
 * hides logs, `sessionPersistence` can create/open/stat, and the projection
 * cache is a separate storage domain. This plugin owns the missing operation
 * end to end:
 *
 *   - list every stored session with its log/cache footprint and title;
 *   - delete a session log directory, its projection-cache record, its
 *     workspace accounting slot, and its archive/pin membership;
 *   - clean projection-cache records whose session log is already gone;
 *   - archive/unarchive/pin/unpin/rename through the public Host services.
 *
 * Destructive work is deliberately user-only: this bundle registers no agent
 * tool, so a model can never delete a Session on its own.
 *
 * The browser half talks to this file over one private JSON route. The route
 * runs on the Host web server, so it needs no Remote/Typert code generation and
 * still inherits the desktop shell's authenticated Fetch bridge.
 */

import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'

/** Loader row id; keep it equal to the bundle patch id. */
export const name = 'session-manager'

/** Host services that must be active before the route can do useful work. */
export const inject = ['webServer', 'sessionPersistence', 'workspaceRegistry', 'storageDomain']

/** The page's one private API prefix. */
const ROUTE = '/__dsh-session-manager/api'

/** Maximum ids accepted in one action request. */
const MAX_IDS = 500

/** Session ids this plugin is willing to touch. */
const ID_PATTERN = /^session-[A-Za-z0-9-]{8,80}$/

/** Upper bound for a request body; every accepted payload is tiny. */
const MAX_BODY_BYTES = 256 * 1024

/** How long one attachment-size scan is reused by repeated overview reads. */
const ATTACHMENT_CACHE_MS = 15_000

/** Last attachment scan, keyed by home directory. */
let attachmentScanCache

/** A refusal this plugin owns; `code` is localized by the client. */
class SessionManagerError extends Error {
  /**
   * @param code - stable machine code shown through the client dictionary.
   * @param message - diagnostic detail for the Host log and the API body.
   */
  constructor(code, message) {
    super(message)
    this.name = 'SessionManagerError'
    this.code = code
  }
}

/**
 * Register the private HTTP route.
 * @param ctx - Host plugin context with every injected service available.
 */
export function apply(ctx) {
  const home = resolveHome()
  const dispose = ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler: (req, res) => {
      void handleRequest(ctx, home, req, res).catch((error) => {
        ctx.logger?.warn?.(`session-manager: request failed: ${String(error)}`)
      })
    },
  })
  ctx.effect(() => dispose, 'session-manager: private API route')
}

/**
 * Resolve the DSH home exactly as the rest of the Host does for the default
 * layout: `$DSH_HOME`, else `~/.dsh`. This is only used for sizes and the
 * attachment scan; every destructive Session path comes from persistence.
 * @returns absolute home directory.
 */
function resolveHome() {
  const configured = process.env.DSH_HOME?.trim()
  return configured !== undefined && configured.length > 0 ? path.resolve(configured) : path.join(homedir(), '.dsh')
}

/**
 * Answer one route request.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param req - incoming HTTP request.
 * @param res - response owned here.
 */
async function handleRequest(ctx, home, req, res) {
  res.setHeader('cache-control', 'no-store')
  const url = new URL(req.url ?? '/', 'http://localhost')
  const subpath = url.pathname.slice(ROUTE.length).replace(/^\/+/, '')

  try {
    if (req.method === 'GET' && (subpath === '' || subpath === 'overview')) {
      return respond(res, 200, { ok: true, data: await buildOverview(ctx, home) })
    }
    if (req.method === 'POST' && subpath === 'action') {
      const body = await readJsonBody(req)
      return respond(res, 200, { ok: true, data: await runAction(ctx, home, body) })
    }
    return respond(res, 404, { ok: false, error: { code: 'not-found', message: `no route for ${req.method} ${url.pathname}` } })
  } catch (error) {
    const code = error instanceof SessionManagerError ? error.code : classifyError(error)
    const message = errorMessage(error)
    if (!(error instanceof SessionManagerError)) ctx.logger?.warn?.(`session-manager: ${message}`)
    return respond(res, code === 'invalid-request' ? 400 : 500, { ok: false, error: { code, message } })
  }
}

/**
 * Write one JSON response.
 * @param res - response.
 * @param status - HTTP status.
 * @param payload - JSON-safe body.
 */
function respond(res, status, payload) {
  if (res.headersSent) return
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}

/**
 * Read and parse a bounded JSON request body.
 * @param req - request carrying the body.
 * @returns parsed object; an absent body is `{}`.
 */
async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new SessionManagerError('invalid-request', 'request body is too large')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  let value
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw new SessionManagerError('invalid-request', 'request body is not valid JSON')
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new SessionManagerError('invalid-request', 'request body must be a JSON object')
  }
  return value
}

/**
 * Build the complete page snapshot: sessions, orphan caches, storage totals,
 * and the workspace roster.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @returns JSON-safe overview.
 */
async function buildOverview(ctx, home) {
  const persistence = ctx.sessionPersistence
  const registry = ctx.workspaceRegistry
  const snapshots = await persistence.list()
  const liveIds = collectLiveIds(ctx)
  const archived = new Set(registry.archivedSessionIds)
  const pinned = new Set(registry.pinnedSessionIds)
  const summaries = await readSummaries(ctx)
  const summaryById = new Map(summaries.map(summary => [String(summary.sessionId), summary]))

  const workspaces = safeWorkspaceList(registry)
  const workspaceBySession = new Map()
  for (const workspace of workspaces) {
    for (const sessionId of workspace.sessionIds) workspaceBySession.set(String(sessionId), workspace)
  }

  const rows = []
  let logBytes = 0
  let cacheBytes = 0
  let archivedCount = 0
  let liveCount = 0
  let runningCount = 0

  // One stat per session, resolved together: a large history should not pay
  // one filesystem round trip after another before the page can paint.
  const cacheSizes = await Promise.all(
    snapshots.map(snapshot => cacheBytesOf(home, String(snapshot.header.id))),
  )
  for (let index = 0; index < snapshots.length; index += 1) {
    const snapshot = snapshots[index]
    const cache = cacheSizes[index]
    const id = String(snapshot.header.id)
    const summary = summaryById.get(id)
    const log = Number.isFinite(snapshot.sizeBytes) ? snapshot.sizeBytes : 0
    const workspace = workspaceBySession.get(id)
    const row = {
      id,
      title: titleFromSummary(summary) ?? titleFromCache(ctx, snapshot.header) ?? null,
      cwd: snapshot.header.cwd ?? summary?.cwd ?? null,
      createdAt: snapshot.header.createdAt,
      updatedAt: Number.isFinite(summary?.updatedAt) ? summary.updatedAt : snapshot.header.createdAt,
      archived: archived.has(id),
      pinned: pinned.has(id),
      live: liveIds.has(id),
      running: summary?.running === true,
      blank: summary?.blank === true,
      origin: snapshot.header.origin ?? summary?.origin ?? null,
      parentSessionId: snapshot.header.parentSession?.toString() ?? summary?.parentSessionId?.toString() ?? null,
      agentPreset: snapshot.header.agentPreset ?? null,
      formatStatus: snapshot.formatStatus ?? 'current',
      logBytes: log,
      cacheBytes: cache,
      workspaceId: workspace?.id ?? null,
      workspaceTitle: workspace?.title ?? null,
      workspacePath: workspace?.path ?? null,
      deletable: !liveIds.has(id) && snapshot.formatStatus !== 'migration-required',
      blockedReason: liveIds.has(id) ? 'live' : snapshot.formatStatus === 'migration-required' ? 'migration-required' : null,
      _header: snapshot.header,
    }
    if (row.archived) archivedCount += 1
    if (row.live) liveCount += 1
    if (row.running) runningCount += 1
    logBytes += log
    cacheBytes += cache
    rows.push(row)
  }

  await fillMissingTitles(ctx, rows)
  for (const row of rows) delete row._header

  const orphanCaches = await readOrphanCaches(ctx, home, new Set(rows.map(row => row.id)), liveIds)
  const attachment = await attachmentStats(home)

  rows.sort((left, right) => right.updatedAt - left.updatedAt || String(right.id).localeCompare(String(left.id)))
  orphanCaches.sort((left, right) => right.createdAt - left.createdAt)

  return {
    generatedAt: Date.now(),
    home,
    sessions: rows,
    orphanCaches,
    workspaces: workspaces.map(workspace => ({
      id: String(workspace.id),
      title: workspace.title,
      path: workspace.path,
    })),
    stats: {
      sessions: rows.length,
      archived: archivedCount,
      live: liveCount,
      running: runningCount,
      logBytes,
      cacheBytes,
      orphanCacheBytes: orphanCaches.reduce((total, entry) => total + entry.cacheBytes, 0),
      attachmentBytes: attachment.bytes,
      attachmentFiles: attachment.files,
    },
  }
}

/**
 * Read every session summary through the controller when it is mounted.
 * A missing controller simply means rows fall back to persistence snapshots.
 * @param ctx - Host context.
 * @returns summary rows, or an empty array.
 */
async function readSummaries(ctx) {
  const controller = ctx.get('sessionController')
  if (controller === undefined || typeof controller.list !== 'function') return []
  try {
    const value = await controller.list({}, AbortSignal.timeout(20_000))
    return Array.isArray(value?.items) ? value.items : []
  } catch {
    return []
  }
}

/**
 * Live session ids from the store and the agent registry; either can exist.
 * @param ctx - Host context.
 * @returns id set.
 */
function collectLiveIds(ctx) {
  const ids = new Set()
  for (const session of ctx.get('sessions')?.list() ?? []) ids.add(String(session.id))
  for (const agent of ctx.get('agents')?.list() ?? []) ids.add(String(agent.id))
  return ids
}

/**
 * Workspace entities in durable order, tolerating a registry that is not ready.
 * @param registry - workspace registry.
 * @returns workspace list.
 */
function safeWorkspaceList(registry) {
  try {
    return registry.list()
  } catch {
    return []
  }
}

/**
 * Projection `title` value from one list summary.
 * @param summary - controller summary.
 * @returns title or undefined.
 */
function titleFromSummary(summary) {
  const value = summary?.projections?.values?.title
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

/**
 * Read the title from the persisted projection cache without opening a log.
 * `titleSnapshot` is the host-only projection; `title` is the client one.
 * @param ctx - Host context.
 * @param header - session header, the identity witness.
 * @returns title or undefined.
 */
function titleFromCache(ctx, header) {
  const data = ctx.get('sessionData')
  if (data === undefined || typeof data.getStatesFromCache !== 'function') return undefined
  try {
    const snapshotState = data.getStatesFromCache(
      header,
      ['titleSnapshot'],
      { acceptLowerFormatVersion: true },
    )?.states?.titleSnapshot
    if (snapshotState !== null && typeof snapshotState === 'object' && typeof snapshotState.title === 'string' && snapshotState.title.length > 0) {
      return snapshotState.title
    }
    const title = data.getStatesFromCache(header, ['title'], { acceptLowerFormatVersion: true })?.states?.title
    return typeof title === 'string' && title.length > 0 ? title : undefined
  } catch {
    return undefined
  }
}

/**
 * Fill titles the cache could not serve by folding the remaining logs in one
 * bounded query. Titles are cosmetic: a failure leaves them null.
 * @param ctx - Host context.
 * @param rows - overview rows carrying a private `_header`.
 */
async function fillMissingTitles(ctx, rows) {
  // Bound the log-folding fallback: titles are cosmetic, and a large history
  // without cached titles must not turn one page load into hundreds of reads.
  const missing = rows.filter(row => row.title === null).slice(0, 100)
  if (missing.length === 0) return
  const query = ctx.get('sessionQuery')
  if (query === undefined || typeof query.readTitleSnapshots !== 'function') return
  try {
    const results = await query.readTitleSnapshots(missing.map(row => row._header.id))
    const byId = new Map(missing.map(row => [row.id, row]))
    for (const result of results) {
      if (result.status !== 'fulfilled') continue
      const title = result.value?.title?.title
      if (typeof title !== 'string' || title.length === 0) continue
      const row = byId.get(String(result.sessionId))
      if (row !== undefined) row.title = title
    }
  } catch {
    // Best effort: a missing query or an unreadable legacy log keeps the row.
  }
}

/**
 * Projection-cache records with no stored session log. These are the ghosts a
 * delete of the log leaves behind; the page can clean them in one action.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param knownIds - ids the persistence listing returned.
 * @param liveIds - ids live in this process.
 * @returns orphan cache rows.
 */
async function readOrphanCaches(ctx, home, knownIds, liveIds) {
  const domain = ctx.storageDomain.get('session_projcache')
  if (domain === undefined) return []
  let table
  try {
    table = domain.table('sessions')
  } catch {
    return []
  }
  const candidates = []
  for (const key of table.keys()) {
    const id = String(key)
    if (knownIds.has(id) || liveIds.has(id)) continue
    let record
    try {
      record = table.get(key)
    } catch {
      record = undefined
    }
    candidates.push({
      id,
      title: titleFromCacheRecord(record) ?? null,
      createdAt: Number.isFinite(record?.identity?.createdAt) ? record.identity.createdAt : 0,
    })
  }
  const sizes = await Promise.all(candidates.map(entry => cacheBytesOf(home, entry.id)))
  return candidates.map((entry, index) => ({ ...entry, cacheBytes: sizes[index] }))
}

/**
 * Decode a title out of one stored checkpoint record.
 * @param record - checkpoint record or undefined.
 * @returns title or undefined.
 */
function titleFromCacheRecord(record) {
  const rows = record?.rows
  if (rows === null || typeof rows !== 'object') return undefined
  const snapshot = rows.titleSnapshot?.val
  if (snapshot !== null && typeof snapshot === 'object' && typeof snapshot.title === 'string' && snapshot.title.length > 0) {
    return snapshot.title
  }
  const title = rows.title?.val
  return typeof title === 'string' && title.length > 0 ? title : undefined
}

/**
 * Physical size of one projection-cache document. The shipped json backend
 * stores the per-record domain as `<root>/session_projcache/sessions/<key>.json`.
 * @param home - resolved DSH home.
 * @param id - session id.
 * @returns bytes, or 0 when the document is absent or unreadable.
 */
async function cacheBytesOf(home, id) {
  try {
    const stats = await fs.stat(cacheDocumentPath(home, id))
    return stats.isFile() ? stats.size : 0
  } catch {
    return 0
  }
}

/**
 * Scan the attachment store for the storage summary. The result is cached for
 * a few seconds because the page refreshes after every action.
 * @param home - resolved DSH home.
 * @returns file count and total bytes.
 */
async function attachmentStats(home) {
  const now = Date.now()
  if (attachmentScanCache !== undefined && attachmentScanCache.home === home && now - attachmentScanCache.at < ATTACHMENT_CACHE_MS) {
    return attachmentScanCache.value
  }
  const value = await directoryStats(path.join(home, 'attachments'))
  attachmentScanCache = { home, at: now, value }
  return value
}

/**
 * Recursively total one directory without following symlinks.
 * @param root - directory to scan; an absent directory is an empty result.
 * @returns file count and total bytes.
 */
async function directoryStats(root) {
  let bytes = 0
  let files = 0
  const stack = [root]
  while (stack.length > 0) {
    const current = stack.pop()
    let entries
    try {
      entries = await fs.readdir(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      const target = path.join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(target)
      } else if (entry.isFile()) {
        try {
          const stats = await fs.stat(target)
          bytes += stats.size
          files += 1
        } catch {
          // A concurrent delete removed the entry; skip it.
        }
      }
    }
  }
  return { bytes, files }
}

/**
 * Execute one page action.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param body - parsed request body.
 * @returns per-id results.
 */
async function runAction(ctx, home, body) {
  const action = typeof body.action === 'string' ? body.action : ''
  if (action === 'rename') {
    const id = requireId(body.id)
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    if (title.length === 0 || title.length > 200) throw new SessionManagerError('title-invalid', 'title must contain 1 to 200 characters')
    const controller = ctx.get('sessionController')
    if (controller === undefined || typeof controller.rename !== 'function') throw new SessionManagerError('unsupported', 'session controller is not available')
    const value = await controller.rename({ sessionId: id, title })
    return { results: [{ id, ok: true, value }] }
  }

  const ids = requireIds(body.ids)
  const results = []
  for (const id of ids) {
    try {
      const value = await runOneAction(ctx, home, action, id)
      results.push({ id, ok: true, value })
    } catch (error) {
      results.push({ id, ok: false, code: classifyError(error), message: errorMessage(error) })
      if (!(error instanceof SessionManagerError)) ctx.logger?.warn?.(`session-manager: ${action} ${id} failed: ${errorMessage(error)}`)
    }
  }
  return { results }
}

/**
 * Apply one action to one id. Each branch maps a public Host operation.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param action - action name.
 * @param id - validated session id.
 * @returns JSON-safe action value.
 */
async function runOneAction(ctx, home, action, id) {
  switch (action) {
    case 'archive':
      await ctx.workspaceRegistry.archiveSession(id)
      return { archived: true }
    case 'unarchive':
      await ctx.workspaceRegistry.unarchiveSession(id)
      return { archived: false }
    case 'pin':
      await ctx.workspaceRegistry.pinSession(id)
      return { pinned: true }
    case 'unpin':
      await ctx.workspaceRegistry.unpinSession(id)
      return { pinned: false }
    case 'delete':
      return await deleteSession(ctx, home, id)
    case 'prune-cache':
      return await pruneCache(ctx, home, id)
    default:
      throw new SessionManagerError('unknown-action', `unknown action '${action}'`)
  }
}

/**
 * Permanently remove one session.
 *
 * Order matters: the durable log is removed first, so the session disappears
 * from every list immediately; metadata is detached afterwards, and a failure
 * there leaves no dangling cache or archive row that could resurrect a row.
 * Every path is derived from the persistence snapshot, never from the id.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param id - validated session id.
 * @returns freed bytes and whether a log existed.
 */
async function deleteSession(ctx, home, id) {
  if (collectLiveIds(ctx).has(id)) {
    throw new SessionManagerError('live', `session '${id}' is open in a tab or running; close it before deleting`)
  }

  const snapshot = await ctx.sessionPersistence.stat(id)
  let freedBytes = 0
  let hadLog = false

  if (snapshot !== undefined) {
    if (snapshot.formatStatus === 'migration-required') {
      throw new SessionManagerError('migration-required', `session '${id}' needs a log migration before it can be deleted`)
    }
    const location = snapshot.location
    if (location === undefined || location.kind !== 'jsonl') {
      throw new SessionManagerError('unsupported-backend', `session '${id}' is stored by an unsupported backend`)
    }
    const directory = path.dirname(location.path)
    assertSessionDirectory(directory, home)
    await assertWritableForDeletion(ctx, id)
    freedBytes += Number.isFinite(snapshot.sizeBytes) ? snapshot.sizeBytes : 0
    await fs.rm(directory, { recursive: true, force: true })
    // A project directory exists only to hold its session directories. Once
    // the last one is gone, remove the empty shell; a concurrent creation in
    // that project makes rmdir fail with ENOTEMPTY, which is the safe outcome.
    try {
      await fs.rmdir(path.dirname(directory))
    } catch {
      // Another session still lives there, or the directory is already gone.
    }
    if (await ctx.sessionPersistence.stat(id) !== undefined) {
      throw new SessionManagerError('delete-failed', `session '${id}' still exists after removing its directory`)
    }
    hadLog = true
  }

  const cacheBytes = await cacheBytesOf(home, id)
  await deleteCacheRecord(ctx, home, id)
  freedBytes += cacheBytes
  await detachEverywhere(ctx, id)

  return { deleted: true, hadLog, freedBytes }
}

/**
 * Remove one orphan projection-cache record.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param id - cache key.
 * @returns freed bytes and whether a record existed.
 */
async function pruneCache(ctx, home, id) {
  const snapshot = await ctx.sessionPersistence.stat(id)
  if (snapshot !== undefined) throw new SessionManagerError('not-orphan', `session '${id}' still has a stored log`)
  const bytes = await cacheBytesOf(home, id)
  const deleted = await deleteCacheRecord(ctx, home, id)
  return { deleted, freedBytes: bytes }
}

/**
 * Detach one id from every workspace account plus the archive and pin sets.
 * `detachSession` and the unarchive/unpin calls are idempotent.
 * @param ctx - Host context.
 * @param id - session id.
 */
async function detachEverywhere(ctx, id) {
  const registry = ctx.workspaceRegistry
  for (const workspace of safeWorkspaceList(registry)) {
    try {
      await workspace.detachSession(id)
    } catch (error) {
      // Keep going: one workspace's failure must not leave the other
      // metadata behind, and a retried delete repeats this safely.
      ctx.logger?.warn?.(`session-manager: detaching '${id}' from workspace '${workspace.id}' failed: ${errorMessage(error)}`)
    }
  }
  await registry.unarchiveSession(id)
  await registry.unpinSession(id)
}

/**
 * Delete one id's projection-cache record through the live storage domain and
 * its on-disk document. The domain call keeps the running cache coherent; the
 * file removal also covers a record the domain never loaded (for example a
 * document copied in from another Host) and a quarantine that refuses writes.
 * @param ctx - Host context.
 * @param home - resolved DSH home.
 * @param id - session id.
 * @returns whether a record was removed.
 */
async function deleteCacheRecord(ctx, home, id) {
  const domain = ctx.storageDomain.get('session_projcache')
  let removed = false
  if (domain !== undefined) {
    try {
      removed = await domain.table('sessions').delete(id) === true
    } catch (error) {
      // Keep going: the log is already gone, so leaving the document would
      // create exactly the orphan this action exists to remove.
      ctx.logger?.warn?.(`session-manager: deleting cache record '${id}' from the domain failed: ${errorMessage(error)}`)
    }
  }
  const document = cacheDocumentPath(home, id)
  try {
    await fs.stat(document)
    await fs.rm(document, { force: true })
    removed = true
  } catch (error) {
    if (!(error instanceof Error && error.code === 'ENOENT')) {
      ctx.logger?.warn?.(`session-manager: deleting cache document '${id}' failed: ${errorMessage(error)}`)
    }
  }
  return removed
}

/**
 * Conventional document path of one projection-cache record under the shipped
 * per-record JSON layout.
 * @param home - resolved DSH home.
 * @param id - session id.
 * @returns absolute document path.
 */
function cacheDocumentPath(home, id) {
  return path.join(home, 'storages', 'session_projcache', 'sessions', `${id}.json`)
}

/**
 * Refuse deletion while another process holds the session's write lock.
 * Opening (and immediately closing) a write handle exercises the same
 * cross-process check a real writer would, without appending anything.
 * @param ctx - Host context.
 * @param id - session id.
 */
async function assertWritableForDeletion(ctx, id) {
  let handle
  try {
    handle = await ctx.sessionPersistence.open(id, 'write')
  } catch (error) {
    if (error instanceof Error && (error.name === 'SessionAlreadyOwnedError' || /already owned/i.test(error.message))) {
      throw new SessionManagerError('in-use', `session '${id}' is locked by another process`)
    }
    throw error
  }
  await handle.close()
}

/**
 * Prove a directory is one session's own directory under the DSH sessions
 * root, so a malformed persistence location can never widen the rm target.
 * @param directory - candidate session directory.
 * @param home - resolved DSH home.
 */
function assertSessionDirectory(directory, home) {
  const root = path.resolve(home, 'sessions')
  const resolved = path.resolve(directory)
  const relative = path.relative(root, resolved)
  const inside = relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
  const depth = inside ? relative.split(path.sep).length : 0
  if (!inside || depth !== 2) {
    throw new SessionManagerError('delete-failed', `refusing to delete '${resolved}': it is not a session directory under '${root}'`)
  }
}

/**
 * Validate a list of session ids.
 * @param value - request field.
 * @returns unique validated ids.
 */
function requireIds(value) {
  if (!Array.isArray(value) || value.length === 0) throw new SessionManagerError('invalid-request', 'ids must be a non-empty array')
  if (value.length > MAX_IDS) throw new SessionManagerError('invalid-request', `at most ${MAX_IDS} ids are accepted per request`)
  const unique = [...new Set(value.map(requireId))]
  return unique
}

/**
 * Validate one session id.
 * @param value - candidate.
 * @returns the id.
 */
function requireId(value) {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) throw new SessionManagerError('invalid-id', 'invalid session id')
  return value
}

/**
 * Map a thrown value to a stable client code.
 * @param error - thrown value.
 * @returns code.
 */
function classifyError(error) {
  if (error instanceof SessionManagerError) return error.code
  const name = error instanceof Error ? error.name : ''
  switch (name) {
    case 'SessionAlreadyOwnedError':
      return 'in-use'
    case 'WorkspaceActiveSessionError':
    case 'WorkspaceActiveSessionsError':
      return 'session-active'
    case 'WorkspaceUnknownSessionError':
    case 'SessionPersistenceNotFoundError':
      return 'not-found'
    case 'WorkspaceArchivedSessionPinError':
      return 'archived'
    case 'SessionTitleInvalidError':
      return 'title-invalid'
    case 'SessionFormatUnsupportedError':
      return 'migration-required'
    default:
      return 'error'
  }
}

/**
 * Readable message from any thrown value.
 * @param error - thrown value.
 * @returns message text.
 */
function errorMessage(error) {
  if (error instanceof Error) return error.message
  return String(error)
}
