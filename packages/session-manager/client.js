/**
 * Browser half of the DSH Session Manager bundle.
 *
 * Contributes one `main` panel (key `session-manager`) and its sidebar entry.
 * The panel is a dense ledger: search, filter, sort, select, archive, rename,
 * and permanently delete sessions, plus one cleanup action for projection
 * caches whose session log is already gone.
 *
 * All data and mutations go through the Host half's private JSON route. The
 * desktop shell forwards `dsh-app://app/__dsh-session-manager/...` to the
 * authenticated Host web server, so the page needs no Remote/Typert code
 * generation; a plain browser reaches the same route on the same origin.
 */

window.__ModuleLoader__.load({
  id: '@plasticine-yang/dsh-session-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'sessionManager'
    const PANEL_ID = 'session-manager'
    const API_BASE = '/__dsh-session-manager/api'

    // ---------------------------------------------------------------------
    // Dictionaries
    // ---------------------------------------------------------------------

    const zh = {
      'panel.label': '会话管理',
      'page.title': '会话管理',
      'page.subtitle': '本机共 {count} 个会话',
      'page.running': ' · {count} 个运行中',
      'stat.sessions': '会话',
      'stat.archived': '已归档',
      'stat.footprint': '会话占用',
      'stat.attachments': '附件',
      'stat.files': '{count} 个文件',
      'stat.noteRunning': '运行中 {count}',
      'stat.noteArchived': '占全部 {percent}%',
      'stat.noteFootprint': '日志 {log} · 缓存 {cache}',
      'insight.workspaces': '工作区',
      'insight.storage': '存储构成',
      'insight.log': '日志',
      'insight.cache': '缓存',
      'insight.attachments': '附件',
      'insight.allWorkspaces': '全部',
      'search.label': '搜索会话',
      'search.placeholder': '搜索标题、路径或 ID',
      'search.clear': '清除搜索',
      'filter.label': '会话筛选',
      'filter.all': '全部',
      'filter.archived': '已归档',
      'filter.active': '未归档',
      'sort.label': '排序方式',
      'sort.updated': '最近更新',
      'workspace.label': '工作区筛选',
      'workspace.all': '全部工作区',
      'workspace.none': '未关联工作区',
      'sort.created': '创建时间',
      'sort.size': '占用大小',
      'refresh': '刷新会话列表',
      'refresh.busy': '正在刷新',
      'table.label': '会话列表',
      'col.session': '会话',
      'col.state': '状态',
      'col.updated': '更新',
      'col.size': '大小',
      'col.actions': '操作',
      'select.all': '选择全部可见会话',
      'select.row': '选择会话：{title}',
      'select.clear': '取消选择',
      'state.running': '运行中',
      'state.archived': '已归档',
      'state.blank': '空白',
      'state.saved': '本地',
      'untitled': '未命名会话',
      'open.archived': '已归档会话无法打开',
      'open.label': '打开会话：{title}',
      'action.rename': '重命名',
      'action.archive': '归档',
      'action.unarchive': '取消归档',
      'action.delete': '删除',
      'action.cancel': '取消',
      'action.close': '关闭',
      'action.deleting': '正在删除…',
      'action.deleteForever': '永久删除',
      'action.archiving': '正在归档…',
      'action.unarchiving': '正在取消归档…',
      'action.prune': '清理',
      'action.pruning': '正在清理…',
      'selected.count': '已选 {count} 个',
      'selected.archive': '归档所选',
      'selected.unarchive': '取消归档',
      'selected.delete': '删除所选',
      'bulk.aria': '批量操作',
      'delete.title': '永久删除 {count} 个会话？',
      'delete.titleOne': '永久删除这个会话？',
      'delete.body': '以下会话的日志、投影缓存和归档记录会被立即移除，无法撤销。',
      'delete.more': '另有 {count} 个未列出',
      'delete.warning': '正在运行或已在标签页中打开的会话会被跳过；重启 DSH 后可再删除。附件对象不会被删除。',
      'prune.title': '清理 {count} 份无主缓存？',
      'prune.body': '这些缓存对应的会话日志已经不存在，清理不会删除任何会话。',
      'prune.warning': '清理后无法恢复，但不会影响现有会话。',
      'rename.title': '重命名会话',
      'rename.label': '会话标题',
      'rename.placeholder': '输入新的标题',
      'rename.empty': '标题不能为空',
      'rename.tooLong': '标题不能超过 200 个字符',
      'rename.save': '保存',
      'rename.saving': '正在保存…',
      'rename.failed': '重命名失败：{reason}',
      'notice.deleted': '已永久删除 {count} 个会话，释放 {size}',
      'notice.archived': '已归档 {count} 个会话',
      'notice.unarchived': '已取消归档 {count} 个会话',
      'notice.pruned': '已清理 {count} 份无主缓存，释放 {size}',
      'notice.partial': '，跳过 {count} 个：{reason}',
      'notice.renamed': '标题已更新',
      'notice.failed': '操作失败：{reason}',
      'notice.close': '关闭提示',
      'notice.working': '正在处理…',
      'orphan.title': '发现 {count} 份无主缓存',
      'orphan.body': '对应的会话日志已不存在，占用 {size}。',
      'orphan.action': '清理',
      'empty.filtered.title': '没有匹配的会话',
      'empty.filtered.body': '调整搜索词或筛选条件后再试。',
      'empty.filtered.action': '清除筛选',
      'empty.none.title': '还没有会话',
      'empty.none.body': '开始一个对话后，会话会出现在这里。',
      'error.title': '无法读取会话列表',
      'error.retry': '重试',
      'error.live': '会话仍在当前应用中打开或运行；请重启 DSH 后再删除',
      'error.in-use': '会话被另一个进程锁定',
      'error.migration-required': '会话日志需要先升级格式',
      'error.unsupported-backend': '当前会话存储后端不支持删除',
      'error.session-active': '会话正在运行，请先停止再归档',
      'error.archived': '已归档的会话不能固定',
      'error.not-found': '会话不存在',
      'error.not-orphan': '该缓存对应的会话仍然存在',
      'error.invalid-id': '会话 ID 无效',
      'error.delete-failed': '删除未能完成',
      'error.title-invalid': '标题无效',
      'error.unknown-action': '未知操作',
      'error.unsupported': '当前 Host 不支持该操作',
      'error.invalid-request': '请求无效',
      'error.network': '无法连接 Host',
      'error.http': '服务返回了状态 {status}',
      'error.error': '发生未知错误',
      'footnote': '删除会移除会话日志、投影缓存和归档记录；附件对象不会被删除。仍在当前应用中打开或运行的会话会被跳过，重启 DSH 后可再删除。',
      'time.justNow': '刚刚',
      'list.more': '另有 {count} 个',
    }

    const en = {
      'panel.label': 'Sessions',
      'page.title': 'Session manager',
      'page.subtitle': '{count} sessions on this Host',
      'page.running': ' · {count} running',
      'stat.sessions': 'Sessions',
      'stat.archived': 'Archived',
      'stat.footprint': 'Session storage',
      'stat.attachments': 'Attachments',
      'stat.files': '{count} files',
      'stat.noteRunning': '{count} running',
      'stat.noteArchived': '{percent}% of all',
      'stat.noteFootprint': 'log {log} · cache {cache}',
      'insight.workspaces': 'Workspaces',
      'insight.storage': 'Storage mix',
      'insight.log': 'Logs',
      'insight.cache': 'Caches',
      'insight.attachments': 'Attachments',
      'insight.allWorkspaces': 'All',
      'search.label': 'Search sessions',
      'search.placeholder': 'Search title, path, or id',
      'search.clear': 'Clear search',
      'filter.label': 'Session filter',
      'filter.all': 'All',
      'filter.archived': 'Archived',
      'filter.active': 'Active',
      'sort.label': 'Sort by',
      'sort.updated': 'Last updated',
      'workspace.label': 'Workspace filter',
      'workspace.all': 'All workspaces',
      'workspace.none': 'No workspace',
      'sort.created': 'Created',
      'sort.size': 'Size',
      'refresh': 'Refresh sessions',
      'refresh.busy': 'Refreshing',
      'table.label': 'Sessions',
      'col.session': 'Session',
      'col.state': 'State',
      'col.updated': 'Updated',
      'col.size': 'Size',
      'col.actions': 'Actions',
      'select.all': 'Select every visible session',
      'select.row': 'Select session: {title}',
      'select.clear': 'Clear selection',
      'state.running': 'Running',
      'state.archived': 'Archived',
      'state.blank': 'Blank',
      'state.saved': 'Local',
      'untitled': 'Untitled session',
      'open.archived': 'An archived session cannot be opened',
      'open.label': 'Open session: {title}',
      'action.rename': 'Rename',
      'action.archive': 'Archive',
      'action.unarchive': 'Unarchive',
      'action.delete': 'Delete',
      'action.cancel': 'Cancel',
      'action.close': 'Close',
      'action.deleting': 'Deleting…',
      'action.deleteForever': 'Delete permanently',
      'action.archiving': 'Archiving…',
      'action.unarchiving': 'Unarchiving…',
      'action.prune': 'Clean up',
      'action.pruning': 'Cleaning up…',
      'selected.count': '{count} selected',
      'selected.archive': 'Archive selected',
      'selected.unarchive': 'Unarchive selected',
      'selected.delete': 'Delete selected',
      'bulk.aria': 'Bulk actions',
      'delete.title': 'Permanently delete {count} sessions?',
      'delete.titleOne': 'Permanently delete this session?',
      'delete.body': 'The session logs, projection caches, and archive records below are removed immediately. This cannot be undone.',
      'delete.more': 'and {count} more',
      'delete.warning': 'Running sessions and sessions open in a tab are skipped; restart DSH, then delete them. Attachment objects are not deleted.',
      'prune.title': 'Clean up {count} orphaned caches?',
      'prune.body': 'The session logs these caches belong to are already gone. No session is deleted.',
      'prune.warning': 'This cannot be undone, but existing sessions are not affected.',
      'rename.title': 'Rename session',
      'rename.label': 'Session title',
      'rename.placeholder': 'Enter a new title',
      'rename.empty': 'The title cannot be empty',
      'rename.tooLong': 'The title cannot exceed 200 characters',
      'rename.save': 'Save',
      'rename.saving': 'Saving…',
      'rename.failed': 'Rename failed: {reason}',
      'notice.deleted': 'Permanently deleted {count} sessions and freed {size}',
      'notice.archived': 'Archived {count} sessions',
      'notice.unarchived': 'Unarchived {count} sessions',
      'notice.pruned': 'Cleaned up {count} orphaned caches and freed {size}',
      'notice.partial': ', skipped {count}: {reason}',
      'notice.renamed': 'Title updated',
      'notice.failed': 'The action failed: {reason}',
      'notice.close': 'Dismiss notice',
      'notice.working': 'Working…',
      'orphan.title': '{count} orphaned caches found',
      'orphan.body': 'Their session logs are already gone; they hold {size}.',
      'orphan.action': 'Clean up',
      'empty.filtered.title': 'No matching sessions',
      'empty.filtered.body': 'Adjust the search or filters and try again.',
      'empty.filtered.action': 'Clear filters',
      'empty.none.title': 'No sessions yet',
      'empty.none.body': 'Start a conversation and the session will appear here.',
      'error.title': 'Could not read the session list',
      'error.retry': 'Retry',
      'error.live': 'The session is still open or running in this app; restart DSH, then delete it',
      'error.in-use': 'The session is locked by another process',
      'error.migration-required': 'The session log needs a format upgrade first',
      'error.unsupported-backend': 'This session storage backend does not support deletion',
      'error.session-active': 'The session is running; stop it before archiving',
      'error.archived': 'An archived session cannot be pinned',
      'error.not-found': 'The session does not exist',
      'error.not-orphan': 'That cache still has a stored session',
      'error.invalid-id': 'Invalid session id',
      'error.delete-failed': 'Deletion did not complete',
      'error.title-invalid': 'Invalid title',
      'error.unknown-action': 'Unknown action',
      'error.unsupported': 'This Host does not support that action',
      'error.invalid-request': 'Invalid request',
      'error.network': 'Cannot reach the Host',
      'error.http': 'The service returned status {status}',
      'error.error': 'Something went wrong',
      'footnote': 'Deleting removes the session log, projection cache, and archive record. Attachment objects are not deleted. Sessions still open or running in this app are skipped; restart DSH, then delete them.',
      'time.justNow': 'just now',
      'list.more': 'and {count} more',
    }

    // ---------------------------------------------------------------------
    // Formatting
    // ---------------------------------------------------------------------

    const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

    function formatBytes(bytes) {
      const value = Number(bytes)
      if (!Number.isFinite(value) || value <= 0) return '0 B'
      let size = value
      let unit = 0
      while (size >= 1024 && unit < BYTE_UNITS.length - 1) {
        size /= 1024
        unit += 1
      }
      const digits = size >= 100 || unit === 0 ? 0 : size >= 10 ? 1 : 2
      return `${size.toFixed(digits)} ${BYTE_UNITS[unit]}`
    }

    function shortId(id) {
      return typeof id === 'string' && id.length > 20 ? id.slice(0, 17) + '…' : id
    }

    function relativeTime(timestamp, locale, translate) {
      const value = Number(timestamp)
      if (!Number.isFinite(value)) return '—'
      const delta = Date.now() - value
      if (delta < 45_000 && delta > -45_000) return translate('time.justNow')
      const abs = Math.abs(delta)
      let amount
      let unit
      if (abs < 3_600_000) {
        amount = Math.round(delta / 60_000)
        unit = 'minute'
      } else if (abs < 86_400_000) {
        amount = Math.round(delta / 3_600_000)
        unit = 'hour'
      } else if (abs < 2_592_000_000) {
        amount = Math.round(delta / 86_400_000)
        unit = 'day'
      } else {
        try {
          return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric' }).format(value)
        } catch {
          return new Date(value).toISOString().slice(0, 10)
        }
      }
      try {
        return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(amount, unit)
      } catch {
        return new Date(value).toISOString().slice(0, 10)
      }
    }

    function fullTime(timestamp, locale) {
      try {
        return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp)
      } catch {
        return new Date(timestamp).toISOString()
      }
    }

    // ---------------------------------------------------------------------
    // Host API
    // ---------------------------------------------------------------------

    function createApi() {
      async function request(pathname, init, signal) {
        let response
        try {
          response = await fetch(API_BASE + pathname, {
            credentials: 'same-origin',
            cache: 'no-store',
            ...init,
            signal,
          })
        } catch (error) {
          if (error && error.name === 'AbortError') throw error
          throw fail('network', 'cannot reach the Host')
        }
        let body
        try {
          body = await response.json()
        } catch {
          body = undefined
        }
        if (!response.ok || body === undefined || body.ok !== true) {
          const code = body && body.error && typeof body.error.code === 'string'
            ? body.error.code
            : `http-${response.status}`
          const message = body && body.error && typeof body.error.message === 'string'
            ? body.error.message
            : code
          throw fail(code, message)
        }
        return body.data
      }

      return {
        overview(signal) {
          return request('/overview', { method: 'GET', headers: { accept: 'application/json' } }, signal)
        },
        action(payload, signal) {
          return request('/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(payload),
          }, signal)
        },
      }
    }

    function fail(code, message) {
      const error = new Error(message)
      error.code = code
      return error
    }

    // ---------------------------------------------------------------------
    // Icons (one linear family, 1.5px stroke)
    // ---------------------------------------------------------------------

    function icon(size, children) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block', flex: 'none' },
      }, children)
    }

    function IconSearch({ size = 16 }) {
      return icon(size, [
        h('circle', { key: 'c', cx: 7, cy: 7, r: 4.5 }),
        h('path', { key: 'l', d: 'M10.5 10.5 14 14' }),
      ])
    }

    function IconClose({ size = 16 }) {
      return icon(size, h('path', { d: 'M4 4l8 8M12 4l-8 8' }))
    }

    function IconRefresh({ size = 16 }) {
      return icon(size, [
        h('path', { key: 'a', d: 'M13.2 6.4A5.4 5.4 0 1 0 13 10' }),
        h('path', { key: 'b', d: 'M13.4 2.8v3.8H9.6' }),
      ])
    }

    function IconArchive({ size = 16 }) {
      return icon(size, [
        h('path', { key: 'b', d: 'M2.5 5.5h11v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z' }),
        h('path', { key: 'l', d: 'M2 2.5h12v3H2z' }),
        h('path', { key: 'a', d: 'M8 7.5v3.2M6.6 9.3 8 10.8l1.4-1.5' }),
      ])
    }

    function IconUnarchive({ size = 16 }) {
      return icon(size, [
        h('path', { key: 'b', d: 'M2.5 5.5h11v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z' }),
        h('path', { key: 'l', d: 'M2 2.5h12v3H2z' }),
        h('path', { key: 'a', d: 'M8 10.7V7.5M6.6 8.9 8 7.4l1.4 1.5' }),
      ])
    }

    function IconTrash({ size = 16 }) {
      return icon(size, [
        h('path', { key: 'l', d: 'M2.5 4.5h11' }),
        h('path', { key: 't', d: 'M6 4.5V2.8h4v1.7' }),
        h('path', { key: 'b', d: 'M3.8 4.5l.7 8.2a1 1 0 0 0 1 .9h5a1 1 0 0 0 1-.9l.7-8.2' }),
        h('path', { key: 's', d: 'M6.6 7v4M9.4 7v4' }),
      ])
    }

    function IconPencil({ size = 16 }) {
      return icon(size, [
        h('path', { key: 'p', d: 'M10.4 2.9a1.4 1.4 0 0 1 2 2L5.2 12.1l-2.7.7.7-2.7z' }),
        h('path', { key: 'l', d: 'M9.3 4l2 2' }),
      ])
    }

    function IconChevron({ size = 16 }) {
      return icon(size, h('path', { d: 'M4 6.2 8 10l4-3.8' }))
    }

    function IconFolder({ size = 16 }) {
      return icon(size, h('path', {
        d: 'M2.2 5.8a1.2 1.2 0 0 1 1.2-1.2h2.8l1.4 1.6h4.9a1.2 1.2 0 0 1 1.2 1.2v4.8a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2z',
      }))
    }

    function IconWarning({ size = 20 }) {
      return icon(size, [
        h('path', { key: 't', d: 'M8 2.4 14.4 13.4H1.6z' }),
        h('path', { key: 'a', d: 'M8 6v3.4' }),
        h('path', { key: 'd', d: 'M8 11.6v.4' }),
      ])
    }

    function IconLedger({ size = 28 }) {
      return icon(size, [
        h('rect', { key: 'r', x: 2.2, y: 2.6, width: 11.6, height: 10.8, rx: 2 }),
        h('path', { key: 'a', d: 'M5 6h6' }),
        h('path', { key: 'b', d: 'M5 9.5h4' }),
      ])
    }

    /** Centered check for the custom checkbox; drawn as SVG so it cannot
     * inherit the offset that a rotated CSS border pair is prone to. */
    function CheckGlyph() {
      return h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 18 18',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block' },
      }, h('path', {
        d: 'M3.6 9.3l3.6 3.6 7.2-7.4',
        stroke: 'currentColor',
        strokeWidth: 2.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    // Artwork palette: the sidebar icon is loaded as an image by the Host and
    // cannot consume theme tokens, so its two ink colors are fixed here. The
    // glyph is a session ledger — one active marker on a rail of entries — not
    // a delete badge; the plugin is a general session manager.
    const PANEL_INK = '#5F708A' /* pd-disable-line no-raw-hex-in-components: sidebar artwork color, not UI chrome */
    const PANEL_ACCENT = '#4C7DF0' /* pd-disable-line no-raw-hex-in-components: sidebar artwork color, not UI chrome */

    function PanelGlyph({ size = 20 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block', flex: 'none' },
      }, [
        h('path', {
          key: 'rail',
          d: 'M9.5 10.8V25.2',
          stroke: PANEL_INK,
          strokeWidth: 1.6,
          strokeLinecap: 'round',
          opacity: 0.45,
        }),
        h('circle', { key: 'dot-1', cx: 9.5, cy: 11, r: 2.2, fill: PANEL_ACCENT }),
        h('circle', { key: 'dot-2', cx: 9.5, cy: 18, r: 2.1, stroke: PANEL_INK, strokeWidth: 1.8 }),
        h('circle', { key: 'dot-3', cx: 9.5, cy: 25, r: 2.1, stroke: PANEL_INK, strokeWidth: 1.8 }),
        h('path', { key: 'row-1', d: 'M15.3 11H28.8', stroke: PANEL_INK, strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { key: 'row-2', d: 'M15.3 18H24.6', stroke: PANEL_INK, strokeWidth: 2.2, strokeLinecap: 'round' }),
        h('path', { key: 'row-3', d: 'M15.3 25H27.4', stroke: PANEL_INK, strokeWidth: 2.2, strokeLinecap: 'round' }),
      ])
    }

    // ---------------------------------------------------------------------
    // Styles
    // ---------------------------------------------------------------------

    const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');

.dsm-root {
  --dsm-bg: oklch(0.961 0.019 256);
  --dsm-surface: oklch(1 0 0);
  --dsm-surface-2: oklch(0.985 0.01 256);
  --dsm-recessed: oklch(0.925 0.028 256);
  --dsm-border: oklch(0.84 0.045 266);
  --dsm-ink: oklch(0.316 0.115 269);
  --dsm-ink-2: oklch(0.49 0.09 274);
  --dsm-accent: oklch(0.82 0.171 78);
  --dsm-accent-ink: oklch(0.24 0.095 269);
  --dsm-danger: oklch(0.57 0.21 25);
  --dsm-success: oklch(0.55 0.15 150);
  --dsm-hover: color-mix(in oklch, var(--dsm-accent) 10%, transparent);
  --dsm-selected: color-mix(in oklch, var(--dsm-accent) 24%, transparent);
  --dsm-skeleton: color-mix(in oklch, var(--dsm-accent) 12%, transparent);
  --dsm-warning-bg: color-mix(in oklch, var(--dsm-accent) 22%, transparent);
  --dsm-shadow: 8px 8px 0 color-mix(in oklch, var(--dsm-ink) 14%, transparent);
  --dsm-radius-sm: 10px;
  --dsm-radius-md: 20px;
  --dsm-radius-lg: 32px;
  --dsm-font: 'Fredoka', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif;
  --dsm-mono: 'IBM Plex Mono', 'JetBrains Mono', ui-monospace, monospace;
  --dsm-ease: cubic-bezier(0.22, 1, 0.36, 1);
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  background: var(--dsm-bg);
  color: var(--dsm-ink);
  font-family: var(--dsm-font);
  font-size: 17px;
  line-height: 1.55;
  caret-color: var(--dsm-accent);
}
[data-ds-dark-theme] .dsm-root {
  --dsm-bg: oklch(0.18 0.05 269);
  --dsm-surface: oklch(0.23 0.06 269);
  --dsm-surface-2: oklch(0.20 0.055 269);
  --dsm-recessed: oklch(0.145 0.045 269);
  --dsm-border: oklch(0.38 0.07 272);
  --dsm-ink: oklch(0.96 0.015 256);
  --dsm-ink-2: oklch(0.76 0.045 266);
  --dsm-accent: oklch(0.84 0.17 78);
  --dsm-accent-ink: oklch(0.20 0.08 269);
  --dsm-danger: oklch(0.60 0.20 25);
  --dsm-success: oklch(0.70 0.14 150);
  --dsm-hover: color-mix(in oklch, var(--dsm-accent) 12%, transparent);
  --dsm-selected: color-mix(in oklch, var(--dsm-accent) 26%, transparent);
  --dsm-skeleton: color-mix(in oklch, var(--dsm-accent) 14%, transparent);
  --dsm-warning-bg: color-mix(in oklch, var(--dsm-accent) 20%, transparent);
  --dsm-shadow: 8px 8px 0 color-mix(in oklch, var(--dsm-ink) 12%, transparent);
}
.dsm-root *, .dsm-root *::before, .dsm-root *::after { box-sizing: border-box; }
.dsm-root ::selection { background: color-mix(in oklch, var(--dsm-accent) 35%, transparent); }
.dsm-scroll { display: flex; flex-direction: column; flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; }
.dsm-content {
  flex: 1 0 auto;
  width: auto;
  max-width: none;
  margin: 24px;
  padding: 0 30px 30px;
  border: 3px solid var(--dsm-ink);
  border-radius: 32px;
  background: var(--dsm-surface);
  box-shadow: var(--dsm-shadow);
  display: flex;
  flex-direction: column;
  container-type: inline-size;
}
.dsm-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

.dsm-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  padding-top: 28px;
}
.dsm-head h1 {
  margin: 0;
  font-family: var(--dsm-font);
  font-size: clamp(34px, 3vw, 44px);
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.025em;
  text-wrap: balance;
}
.dsm-subtitle { margin: 8px 0 0; color: var(--dsm-ink-2); font-size: 14px; line-height: 1.5; }
.dsm-head-actions { display: flex; flex: none; align-items: center; gap: 8px; }

.dsm-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink);
  cursor: pointer;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease), color 160ms var(--dsm-ease);
}
.dsm-icon-btn:hover:not(:disabled) { border-color: var(--dsm-ink); background: var(--dsm-hover); }
.dsm-icon-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.dsm-icon-btn.dsm-danger:hover:not(:disabled) { border-color: var(--dsm-danger); background: color-mix(in oklch, var(--dsm-danger) 10%, transparent); color: var(--dsm-danger); }

.dsm-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 22px 12px 0;
  overflow: hidden;
  border: 2px dashed var(--dsm-border);
  border-radius: 22px;
}
.dsm-stat { min-width: 0; padding: 16px 18px; }
.dsm-stat-label { display: block; color: var(--dsm-ink-2); font-size: 13px; font-weight: 500; line-height: 1.4; }
.dsm-stat-value {
  display: block;
  margin-top: 4px;
  font-family: var(--dsm-font);
  font-size: 32px;
  font-weight: 600;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
}
.dsm-stat-note { display: block; margin-top: 2px; color: var(--dsm-ink-2); font-size: 12px; font-variant-numeric: tabular-nums; }

.dsm-orphans {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 16px;
  padding: 12px 16px;
  border: 2px dashed var(--dsm-border);
  border-radius: 18px;
  background: var(--dsm-warning-bg);
}
.dsm-orphans-text { min-width: 0; }
.dsm-orphans-title { display: block; font-size: 15px; font-weight: 600; }
.dsm-orphans-desc { display: block; margin-top: 1px; color: var(--dsm-ink-2); font-size: 13px; line-height: 1.5; }

.dsm-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 22px; }
.dsm-search {
  display: flex;
  flex: 1 1 290px;
  align-items: center;
  gap: 9px;
  min-width: 0;
  height: 44px;
  padding: 0 15px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink-2);
  transition: border-color 160ms var(--dsm-ease), box-shadow 160ms var(--dsm-ease);
}
.dsm-search:focus-within {
  border-color: var(--dsm-accent);
  box-shadow: 0 0 0 4px color-mix(in oklch, var(--dsm-accent) 26%, transparent);
}
.dsm-search-icon { display: flex; flex: none; color: var(--dsm-ink-2); pointer-events: none; }
.dsm-search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsm-ink);
  font: inherit;
  font-size: 14px;
}
.dsm-search input:focus-visible { outline: none; }
.dsm-search input::placeholder { color: var(--dsm-ink-2); opacity: 1; }
.dsm-search-clear {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsm-ink-2);
  cursor: pointer;
}
.dsm-search-clear:hover { background: var(--dsm-hover); color: var(--dsm-ink); }

.dsm-filters { display: flex; flex: none; flex-wrap: wrap; gap: 8px; }
.dsm-filter {
  height: 44px;
  padding: 0 14px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink-2);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease), color 160ms var(--dsm-ease);
}
.dsm-filter:hover { border-color: var(--dsm-ink); color: var(--dsm-ink); }
.dsm-filter[aria-pressed='true'] { border-color: var(--dsm-accent); background: var(--dsm-accent); color: var(--dsm-accent-ink); }

.dsm-menu { position: relative; flex: none; }
.dsm-menu-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 14px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease);
}
.dsm-menu-trigger:hover { border-color: var(--dsm-ink); }
.dsm-menu-trigger[aria-expanded='true'] { border-color: var(--dsm-accent); background: color-mix(in oklch, var(--dsm-accent) 13%, var(--dsm-surface)); }
.dsm-menu-trigger:focus-visible { outline: none; box-shadow: 0 0 0 4px color-mix(in oklch, var(--dsm-accent) 26%, transparent); }
.dsm-menu-chevron { flex: none; transition: transform 160ms var(--dsm-ease); }
.dsm-menu-trigger[aria-expanded='true'] .dsm-menu-chevron { transform: rotate(180deg); }
.dsm-menu-label { max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
.dsm-menu-popover {
  position: absolute;
  inset-block-start: calc(100% + 8px);
  inset-inline-start: 0;
  z-index: 30;
  min-width: 210px;
  max-width: calc(100vw - 40px);
  max-height: 320px;
  margin: 0;
  padding: 6px;
  overflow: auto;
  border: 2px solid var(--dsm-border);
  border-radius: 18px;
  background: var(--dsm-surface);
  box-shadow: 0 14px 32px color-mix(in oklch, var(--dsm-ink) 16%, transparent);
}
.dsm-menu.dsm-menu-end .dsm-menu-popover { inset-inline-start: auto; inset-inline-end: 0; }
.dsm-menu-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--dsm-ink);
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
}
.dsm-menu-option:hover { background: var(--dsm-hover); }
.dsm-menu-option[aria-checked='true'] { background: var(--dsm-selected); font-weight: 600; }
.dsm-menu-option-meta { color: var(--dsm-ink-2); font-size: 12px; font-variant-numeric: tabular-nums; }
.dsm-menu-check { flex: none; color: var(--dsm-ink); opacity: 0; }
.dsm-menu-option[aria-checked='true'] .dsm-menu-check { opacity: 1; }
.dsm-menu-icon { display: flex; flex: none; color: var(--dsm-ink-2); }

.dsm-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 14px;
  border: 2px solid var(--dsm-border);
  border-radius: 16px;
  background: var(--dsm-surface);
  color: var(--dsm-ink-2);
  font-size: 14px;
  line-height: 1.5;
}
.dsm-notice[data-tone='warning'] { border-color: color-mix(in oklch, var(--dsm-accent) 65%, var(--dsm-border)); background: var(--dsm-warning-bg); }
.dsm-notice[data-tone='error'] { border-color: color-mix(in oklch, var(--dsm-danger) 55%, var(--dsm-border)); }
.dsm-notice-text { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.dsm-notice-close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin: -3px -6px 0 0;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsm-ink-2);
  cursor: pointer;
}
.dsm-notice-close:hover { background: var(--dsm-hover); color: var(--dsm-ink); }

.dsm-table { width: 100%; margin-top: 22px; border-collapse: collapse; table-layout: fixed; }
.dsm-table th {
  padding: 10px 8px;
  border-bottom: 2px dashed var(--dsm-border);
  color: var(--dsm-ink-2);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  text-align: start;
  white-space: nowrap;
}
.dsm-table td { padding: 14px 8px; border-bottom: 2px dashed var(--dsm-border); vertical-align: middle; }
.dsm-table th:first-child, .dsm-table td:first-child { padding-inline-start: 0; }
.dsm-table th:last-child, .dsm-table td:last-child { padding-inline-end: 0; }
.dsm-col-check { width: 48px; }
.dsm-col-state { width: 110px; }
.dsm-col-time { width: 110px; }
.dsm-col-size { width: 94px; text-align: end !important; }
.dsm-col-actions { width: 132px; text-align: end !important; }
.dsm-row { transition: background 160ms var(--dsm-ease); }
.dsm-row:hover td { background: color-mix(in oklch, var(--dsm-accent) 8%, transparent); }
.dsm-row[data-selected='true'] td { background: var(--dsm-selected); }
.dsm-row-archived .dsm-title { color: var(--dsm-ink-2); }
.dsm-row-archived .dsm-state, .dsm-row-archived .dsm-sub { opacity: 0.85; }

.dsm-check { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; cursor: pointer; }
.dsm-check input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.dsm-check-box {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 2px solid var(--dsm-border);
  border-radius: 6px;
  background: var(--dsm-surface);
  color: var(--dsm-accent-ink);
  pointer-events: none;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease);
}
.dsm-check-box svg { display: block; opacity: 0; transform: scale(0.72); transition: opacity 160ms var(--dsm-ease), transform 160ms var(--dsm-ease); }
.dsm-check input:checked + .dsm-check-box { border-color: var(--dsm-accent); background: var(--dsm-accent); }
.dsm-check input:checked + .dsm-check-box svg { opacity: 1; transform: scale(1); }
.dsm-check input:indeterminate + .dsm-check-box { border-color: var(--dsm-accent); background: var(--dsm-accent); }
.dsm-check input:indeterminate + .dsm-check-box svg { opacity: 0; }
.dsm-check input:indeterminate + .dsm-check-box::after { content: ''; position: absolute; inset-inline-start: 5px; inset-block-start: 7px; width: 6px; height: 2px; border-radius: 1px; background: var(--dsm-accent-ink); }
.dsm-check input:focus-visible { outline: none; }
.dsm-check input:focus-visible + .dsm-check-box { box-shadow: 0 0 0 2px var(--dsm-surface), 0 0 0 4px color-mix(in oklch, var(--dsm-accent) 55%, transparent); }

.dsm-title {
  display: block;
  max-width: 100%;
  padding: 0;
  overflow: hidden;
  border: 0;
  background: transparent;
  color: var(--dsm-ink);
  font: inherit;
  font-weight: 600;
  text-align: start;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.dsm-title:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 3px; }
.dsm-title:disabled { color: var(--dsm-ink-2); cursor: default; }
.dsm-sub { display: block; margin-top: 3px; overflow: hidden; color: var(--dsm-ink-2); font-size: 13px; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
.dsm-state { display: inline-flex; align-items: center; gap: 6px; color: var(--dsm-ink-2); font-size: 14px; white-space: nowrap; }
.dsm-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsm-ink-2); }
.dsm-dot[data-tone='running'] { background: var(--dsm-success); }
.dsm-dot[data-tone='archived'] { opacity: 0.55; }
.dsm-dot[data-tone='blank'] { border: 1px solid var(--dsm-border); background: transparent; }
.dsm-time { color: var(--dsm-ink-2); font-size: 14px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsm-size { color: var(--dsm-ink-2); font-family: var(--dsm-mono); font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsm-row-actions { display: inline-flex; justify-content: flex-end; gap: 4px; opacity: 0.72; transition: opacity 160ms var(--dsm-ease); }
.dsm-row:hover .dsm-row-actions, .dsm-row:focus-within .dsm-row-actions { opacity: 1; }
.dsm-row-actions .dsm-icon-btn { width: 38px; height: 38px; border: 0; background: transparent; color: var(--dsm-ink-2); }
.dsm-row-actions .dsm-icon-btn:hover:not(:disabled) { background: var(--dsm-hover); color: var(--dsm-ink); }
.dsm-row-actions .dsm-icon-btn.dsm-danger:hover:not(:disabled) { background: color-mix(in oklch, var(--dsm-danger) 12%, transparent); color: var(--dsm-danger); }
.dsm-footnote { max-width: 980px; margin: 16px 0 0; color: var(--dsm-ink-2); font-size: 13px; line-height: 1.6; }

.dsm-bulk {
  position: absolute;
  inset-inline: 0;
  bottom: 20px;
  z-index: 30;
  display: flex;
  justify-content: center;
  padding: 0 16px;
  pointer-events: none;
}
.dsm-bulk-inner {
  display: flex;
  align-items: center;
  gap: 7px;
  max-width: 100%;
  padding: 8px 10px 8px 16px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  box-shadow: 0 14px 34px color-mix(in oklch, var(--dsm-ink) 15%, transparent);
  pointer-events: auto;
}
.dsm-bulk-count { margin-inline-end: 5px; color: var(--dsm-ink-2); font-size: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.dsm-bulk-count strong { color: var(--dsm-ink); font-weight: 600; }

.dsm-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 42px;
  padding: 0 15px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease), color 160ms var(--dsm-ease);
}
.dsm-btn:hover:not(:disabled) { border-color: var(--dsm-ink); background: var(--dsm-hover); }
.dsm-btn:disabled { opacity: 0.42; cursor: not-allowed; }
.dsm-btn-primary { border-color: var(--dsm-accent); background: var(--dsm-accent); color: var(--dsm-accent-ink); }
.dsm-btn-primary:hover:not(:disabled) { background: color-mix(in oklch, var(--dsm-accent) 86%, var(--dsm-ink)); }
.dsm-btn-danger { border-color: var(--dsm-danger); background: var(--dsm-danger); color: white; }
.dsm-btn-danger:hover:not(:disabled) { background: color-mix(in oklch, var(--dsm-danger) 86%, var(--dsm-ink)); }

.dsm-empty { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 64px 20px; color: var(--dsm-ink-2); text-align: center; }
.dsm-empty-icon { color: var(--dsm-ink-2); opacity: 0.7; }
.dsm-empty-title { margin-top: 6px; color: var(--dsm-ink); font-family: var(--dsm-font); font-size: 20px; font-weight: 600; }
.dsm-empty-body { font-size: 14px; }
.dsm-empty .dsm-btn { margin-top: 8px; }
.dsm-error { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 16px; padding: 16px 18px; border: 2px dashed var(--dsm-border); border-radius: 18px; background: var(--dsm-surface); }
.dsm-error-text { min-width: 0; }
.dsm-error-title { display: block; font-weight: 600; }
.dsm-error-detail { display: block; margin-top: 2px; color: var(--dsm-ink-2); font-size: 13px; line-height: 1.5; overflow-wrap: anywhere; }
.dsm-skeleton { margin-top: 8px; }
.dsm-skeleton-row { display: grid; grid-template-columns: 48px 1fr 110px 110px 94px 132px; gap: 12px; align-items: center; padding: 16px 0; border-bottom: 2px dashed var(--dsm-border); }
.dsm-skeleton-bar { height: 12px; border-radius: 6px; background: var(--dsm-skeleton); }
.dsm-skeleton-bar.short { width: 60%; }

.dsm-dialog {
  width: min(470px, calc(100vw - 32px));
  padding: 0;
  border: 2px solid var(--dsm-border);
  border-radius: 26px;
  background: var(--dsm-surface);
  color: var(--dsm-ink);
  box-shadow: 0 24px 64px color-mix(in oklch, var(--dsm-ink) 22%, transparent);
}
.dsm-dialog::backdrop { background: color-mix(in oklch, var(--dsm-ink) 28%, transparent); }
.dsm-dialog-body { display: grid; gap: 11px; padding: 24px; }
.dsm-dialog-icon { display: flex; color: var(--dsm-danger); }
.dsm-dialog-title { margin: 0; font-family: var(--dsm-font); font-size: 20px; line-height: 1.3; font-weight: 600; text-wrap: balance; }
.dsm-dialog-text { margin: 0; color: var(--dsm-ink-2); font-size: 14px; line-height: 1.6; }
.dsm-dialog-list { max-height: 180px; margin: 0; padding-inline-start: 18px; overflow: auto; color: var(--dsm-ink-2); font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
.dsm-dialog-list li + li { margin-top: 2px; }
.dsm-dialog-warning { margin: 0; padding: 10px 12px; border-radius: 14px; background: var(--dsm-warning-bg); color: var(--dsm-ink) !important; font-size: 13px !important; line-height: 1.5; }
.dsm-dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 5px; }
.dsm-field { display: grid; gap: 6px; }
.dsm-field-label { color: var(--dsm-ink-2); font-size: 13px; line-height: 1.5; }
.dsm-input {
  width: 100%;
  height: 44px;
  padding: 0 12px;
  border: 2px solid var(--dsm-border);
  border-radius: 14px;
  background: var(--dsm-surface);
  color: var(--dsm-ink);
  font: inherit;
  font-size: 15px;
}
.dsm-input:focus-visible { border-color: var(--dsm-accent); box-shadow: 0 0 0 4px color-mix(in oklch, var(--dsm-accent) 26%, transparent); outline: none; }
.dsm-field-error { color: var(--dsm-danger); font-size: 13px; line-height: 1.5; }

.dsm-root :focus-visible { outline: 2px solid var(--dsm-accent); outline-offset: 2px; }
.dsm-search input:focus-visible { outline: none; }


.dsm-body { display: flex; flex: 1; flex-direction: column; gap: 26px; min-width: 0; }
.dsm-main { min-width: 0; }

.dsm-stat + .dsm-stat { border-inline-start: 2px dashed var(--dsm-border); }
.dsm-title-line { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dsm-title-line .dsm-title { flex: 1 1 auto; min-width: 0; }
.dsm-workspace-chip {
  flex: none;
  max-width: 170px;
  padding: 1px 8px;
  overflow: hidden;
  border: 1px dashed var(--dsm-border);
  border-radius: 999px;
  background: color-mix(in oklch, var(--dsm-accent) 7%, transparent);
  color: var(--dsm-ink-2);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-insights {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 28px;
  margin-top: 26px;
  padding-top: 20px;
  border-top: 2px dashed var(--dsm-border);
}
.dsm-insight { min-width: 0; }
.dsm-insight-title { margin: 0 0 10px; font-family: var(--dsm-font); font-size: 16px; font-weight: 600; }
.dsm-workspace-list { display: flex; flex-wrap: wrap; gap: 8px; }
.dsm-workspace-filter {
  height: 36px;
  padding: 0 12px;
  border: 2px solid var(--dsm-border);
  border-radius: 999px;
  background: var(--dsm-surface);
  color: var(--dsm-ink-2);
  font: inherit;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  cursor: pointer;
  transition: background 160ms var(--dsm-ease), border-color 160ms var(--dsm-ease), color 160ms var(--dsm-ease);
}
.dsm-workspace-filter:hover { border-color: var(--dsm-ink); color: var(--dsm-ink); }
.dsm-workspace-filter[aria-pressed='true'] { border-color: var(--dsm-accent); background: var(--dsm-accent); color: var(--dsm-accent-ink); }
.dsm-storage-bar { display: flex; height: 14px; overflow: hidden; border: 2px solid var(--dsm-border); border-radius: 999px; background: var(--dsm-recessed); }
.dsm-storage-seg { min-width: 0; height: 100%; }
.dsm-storage-log { background: var(--dsm-accent); }
.dsm-storage-cache { background: color-mix(in oklch, var(--dsm-accent) 55%, var(--dsm-ink)); }
.dsm-storage-attachments { background: var(--dsm-ink-2); }
.dsm-storage-legend { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 10px; color: var(--dsm-ink-2); font-size: 13px; }
.dsm-storage-legend > span { display: inline-flex; align-items: center; gap: 6px; }
.dsm-legend-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
.dsm-legend-log { background: var(--dsm-accent); }
.dsm-legend-cache { background: color-mix(in oklch, var(--dsm-accent) 55%, var(--dsm-ink)); }
.dsm-legend-attachments { background: var(--dsm-ink-2); }


@container (min-width: 1120px) {
  .dsm-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(280px, 320px); align-items: stretch; gap: 26px; }
  .dsm-insights {
    display: grid;
    grid-template-columns: 1fr;
    align-content: start;
    gap: 22px;
    margin-top: 0;
    padding-top: 22px;
    padding-inline-start: 22px;
    border-top: 0;
    border-inline-start: 2px dashed var(--dsm-border);
  }
}
@media (max-width: 960px) {
  .dsm-table .dsm-col-time { display: none; }
  .dsm-table .dsm-col-size { width: 84px; }
}

@media (max-width: 720px) {
  .dsm-content { margin: 12px 12px 84px; padding: 0 18px 22px; border-radius: 26px; box-shadow: 5px 5px 0 color-mix(in oklch, var(--dsm-ink) 14%, transparent); }
  .dsm-head { padding-top: 22px; }
  .dsm-head h1 { font-size: clamp(32px, 9vw, 40px); }
  .dsm-stats { margin: 18px 0 0; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dsm-stat { padding: 14px 16px; }
  .dsm-stat:nth-child(-n + 2) { border-bottom: 2px dashed var(--dsm-border); }
  .dsm-toolbar { gap: 8px; }
  .dsm-search { flex-basis: 100%; height: 48px; }
  .dsm-filters { flex: 1 1 100%; }
  .dsm-filter { flex: 1; padding: 0 10px; }
  .dsm-menu { flex: 1 1 auto; }
  .dsm-menu-trigger { width: 100%; justify-content: space-between; }
  .dsm-menu-popover { width: min(280px, calc(100vw - 64px)); }
  .dsm-table, .dsm-table tbody, .dsm-table tr, .dsm-table td { display: block; width: auto; }
  .dsm-table thead { display: none; }
  .dsm-row {
    display: grid !important;
    grid-template-columns: 44px minmax(0, 1fr) auto;
    grid-template-areas: 'check title actions' 'check state actions';
    align-items: start;
    gap: 2px 8px;
    padding: 12px 0;
    border-bottom: 2px dashed var(--dsm-border);
  }
  .dsm-row td { padding: 0; border: 0; }
  .dsm-row td:first-child { padding-inline-start: 0; }
  .dsm-col-check { grid-area: check; padding-top: 0 !important; }
  .dsm-col-title { grid-area: title; padding-top: 4px !important; }
  .dsm-col-state { grid-area: state; width: auto; padding-top: 2px !important; }
  .dsm-col-time, .dsm-col-size { display: none; }
  .dsm-col-actions { grid-area: actions; width: auto; padding-top: 3px !important; }
  .dsm-title { height: 44px; line-height: 44px; }
  .dsm-row-actions { opacity: 1; gap: 0; }
  .dsm-row-actions .dsm-icon-btn { width: 44px; height: 44px; }
  .dsm-row:hover td, .dsm-row[data-selected='true'] td { background: transparent; }
  .dsm-row[data-selected='true'] { background: var(--dsm-selected); }
  .dsm-bulk { bottom: 12px; padding: 0 12px; }
  .dsm-bulk-inner { width: 100%; flex-wrap: wrap; border-radius: 22px; }
  .dsm-bulk-count { flex-basis: 100%; margin: 0 0 2px; }
  .dsm-btn { height: 44px; }
  .dsm-dialog { width: calc(100vw - 24px); }
  .dsm-skeleton-row { grid-template-columns: 44px 1fr 88px; }
  .dsm-skeleton-row > :nth-child(3), .dsm-skeleton-row > :nth-child(4) { display: none; }
  .dsm-stat + .dsm-stat { border-inline-start: 0; }
  .dsm-stat:nth-child(even) { border-inline-start: 2px dashed var(--dsm-border); }
  .dsm-title-line { flex-wrap: wrap; gap: 2px 8px; }
  .dsm-workspace-chip { max-width: 100%; }
  .dsm-body { gap: 22px; }
  .dsm-insights { grid-template-columns: 1fr; gap: 20px; margin-top: 22px; padding-top: 16px; }
  .dsm-workspace-filter { height: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-root *, .dsm-root *::before, .dsm-root *::after {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
  }
}

`

    function Stylesheet() {
      return h('style', { 'data-dsm-css': 'v1' }, CSS)
    }

    // ---------------------------------------------------------------------
    // Small controls
    // ---------------------------------------------------------------------

    function IconButton({ label, disabled, danger, onClick, children }) {
      return h('button', {
        type: 'button',
        className: danger === true ? 'dsm-icon-btn dsm-danger' : 'dsm-icon-btn',
        'aria-label': label,
        title: label,
        disabled,
        onClick,
      }, children)
    }

    /**
     * One custom select-like menu. It keeps the preset's pill geometry instead
     * of native <select> chrome, and a pointer close blurs the trigger so the
     * menu never leaves a square focus ring behind.
     */
    function Menu({ label, value, options, onChange, align, icon }) {
      const [open, setOpen] = React.useState(false)
      const rootRef = React.useRef(null)
      const triggerRef = React.useRef(null)
      const optionRefs = React.useRef([])
      const focusOnOpenRef = React.useRef(false)
      const selectedIndex = options.findIndex(option => option.value === value)
      const current = options[selectedIndex] ?? options[0]

      React.useEffect(() => {
        if (!open) return undefined
        const onPointerDown = (event) => {
          if (rootRef.current?.contains(event.target) !== true) {
            setOpen(false)
            triggerRef.current?.blur()
          }
        }
        document.addEventListener('pointerdown', onPointerDown)
        return () => document.removeEventListener('pointerdown', onPointerDown)
      }, [open])

      React.useEffect(() => {
        if (!open || focusOnOpenRef.current !== true) return
        focusOnOpenRef.current = false
        const target = optionRefs.current[selectedIndex >= 0 ? selectedIndex : 0]
        target?.focus({ preventScroll: true })
      }, [open, selectedIndex])

      const close = (focusTrigger, blur) => {
        setOpen(false)
        if (blur === true) triggerRef.current?.blur()
        else if (focusTrigger === true) triggerRef.current?.focus({ preventScroll: true })
      }

      const openMenu = (focusOption) => {
        focusOnOpenRef.current = focusOption === true
        setOpen(true)
      }

      return h('div', {
        ref: rootRef,
        className: align === 'end' ? 'dsm-menu dsm-menu-end' : 'dsm-menu',
      },
      h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'dsm-menu-trigger',
        'aria-label': label,
        'aria-haspopup': 'menu',
        'aria-expanded': open ? 'true' : 'false',
        onClick(event) {
          const keyboard = event.detail === 0
          if (open) close(keyboard, keyboard !== true)
          else openMenu(keyboard)
        },
        onKeyDown(event) {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            openMenu(true)
          } else if (event.key === 'Escape' && open) {
            event.preventDefault()
            close(true, false)
          } else if (event.key === 'Tab' && open) {
            close(false, false)
          }
        },
      },
      icon !== undefined ? h('span', { className: 'dsm-menu-icon', 'aria-hidden': true }, icon) : null,
      h('span', { className: 'dsm-menu-label' }, current?.label ?? value),
      h('span', { className: 'dsm-menu-chevron', 'aria-hidden': true }, h(IconChevron, { size: 14 })),
      ),
      open ? h('div', { className: 'dsm-menu-popover', role: 'menu', 'aria-label': label },
        options.map((option, index) => h('button', {
          key: option.value,
          ref: (node) => { optionRefs.current[index] = node },
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': option.value === value ? 'true' : 'false',
          className: 'dsm-menu-option',
          onClick(event) {
            onChange(option.value)
            close(event.detail === 0, event.detail > 0)
          },
          onKeyDown(event) {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const next = event.key === 'ArrowDown'
                ? (index + 1) % options.length
                : (index - 1 + options.length) % options.length
              optionRefs.current[next]?.focus({ preventScroll: true })
            } else if (event.key === 'Home') {
              event.preventDefault()
              optionRefs.current[0]?.focus({ preventScroll: true })
            } else if (event.key === 'End') {
              event.preventDefault()
              optionRefs.current[options.length - 1]?.focus({ preventScroll: true })
            } else if (event.key === 'Escape') {
              event.preventDefault()
              close(true, false)
            } else if (event.key === 'Tab') {
              close(false, false)
            }
          },
        },
        h('span', { className: 'dsm-menu-label' }, option.label),
        option.meta !== undefined ? h('span', { className: 'dsm-menu-option-meta' }, option.meta) : null,
        h('span', { className: 'dsm-menu-check', 'aria-hidden': true }, h(CheckGlyph)),
        )),
      ) : null,
      )
    }

    function ConfirmDialog(props) {
      const { title, body, warning, items, confirmLabel, busy, onCancel, onConfirm, t } = props
      const dialogRef = React.useRef(null)
      const cancelRef = React.useRef(null)

      React.useEffect(() => {
        const dialog = dialogRef.current
        if (dialog !== null && dialog.open !== true) dialog.showModal()
        cancelRef.current?.focus()
        return () => {
          if (dialogRef.current?.open === true) dialogRef.current.close()
        }
      }, [])

      return h('dialog', {
        ref: dialogRef,
        className: 'dsm-dialog',
        'aria-labelledby': 'dsm-dialog-title',
        onCancel(event) {
          event.preventDefault()
          if (busy !== true) onCancel()
        },
        onClick(event) {
          if (event.target === event.currentTarget && busy !== true) onCancel()
        },
      }, h('div', { className: 'dsm-dialog-body' },
        h('div', { className: 'dsm-dialog-icon', 'aria-hidden': true }, h(IconWarning)),
        h('h2', { id: 'dsm-dialog-title', className: 'dsm-dialog-title' }, title),
        h('p', { className: 'dsm-dialog-text' }, body),
        items !== undefined && items.length > 0
          ? h('ul', { className: 'dsm-dialog-list' },
            items.slice(0, 6).map((item, index) => h('li', { key: index }, item)),
            items.length > 6 ? h('li', { key: 'more' }, t('delete.more', { count: items.length - 6 })) : null)
          : null,
        h('p', { className: 'dsm-dialog-warning' }, warning),
        h('div', { className: 'dsm-dialog-actions' },
          h('button', { ref: cancelRef, type: 'button', className: 'dsm-btn dsm-btn-secondary', onClick: onCancel, disabled: busy }, t('action.cancel')),
          h('button', { type: 'button', className: 'dsm-btn dsm-btn-danger', onClick: onConfirm, disabled: busy }, busy ? t('action.deleting') : confirmLabel),
        ),
      ))
    }

    function RenameDialog({ t, initial, busy, error, onCancel, onSave }) {
      const [value, setValue] = React.useState(initial)
      const [localError, setLocalError] = React.useState(null)
      const dialogRef = React.useRef(null)
      const inputRef = React.useRef(null)

      React.useEffect(() => {
        const dialog = dialogRef.current
        if (dialog !== null && dialog.open !== true) dialog.showModal()
        inputRef.current?.focus()
        inputRef.current?.select()
        return () => {
          if (dialogRef.current?.open === true) dialogRef.current.close()
        }
      }, [])

      const submit = (event) => {
        event.preventDefault()
        const next = value.trim()
        if (next.length === 0) {
          setLocalError(t('rename.empty'))
          return
        }
        if (next.length > 200) {
          setLocalError(t('rename.tooLong'))
          return
        }
        setLocalError(null)
        onSave(next)
      }

      return h('dialog', {
        ref: dialogRef,
        className: 'dsm-dialog',
        'aria-labelledby': 'dsm-rename-title',
        onCancel(event) {
          event.preventDefault()
          if (busy !== true) onCancel()
        },
        onClick(event) {
          if (event.target === event.currentTarget && busy !== true) onCancel()
        },
      }, h('form', { className: 'dsm-dialog-body', onSubmit: submit },
        h('h2', { id: 'dsm-rename-title', className: 'dsm-dialog-title' }, t('rename.title')),
        h('div', { className: 'dsm-field' },
          h('label', { className: 'dsm-field-label', htmlFor: 'dsm-rename-input' }, t('rename.label')),
          h('input', {
            ref: inputRef,
            id: 'dsm-rename-input',
            className: 'dsm-input',
            value,
            maxLength: 200,
            placeholder: t('rename.placeholder'),
            onChange(event) { setValue(event.target.value); if (localError !== null) setLocalError(null) },
          }),
          localError !== null ? h('p', { className: 'dsm-field-error', role: 'alert' }, localError) : null,
          localError === null && error !== null && error !== undefined ? h('p', { className: 'dsm-field-error', role: 'alert' }, t('rename.failed', { reason: error })) : null,
        ),
        h('div', { className: 'dsm-dialog-actions' },
          h('button', { type: 'button', className: 'dsm-btn dsm-btn-secondary', onClick: onCancel, disabled: busy }, t('action.cancel')),
          h('button', { type: 'submit', className: 'dsm-btn dsm-btn-primary', disabled: busy }, busy ? t('rename.saving') : t('rename.save')),
        ),
      ))
    }

    // ---------------------------------------------------------------------
    // Page
    // ---------------------------------------------------------------------

    function SessionManagerPage(props) {
      const { translate: t, api, openSession, localeSubscribe } = props
      const locale = props.locale !== undefined && typeof props.locale.getLocale === 'function'
        ? props.locale.getLocale().active
        : 'en'
      const [, setLocaleRevision] = React.useState(0)

      React.useEffect(() => {
        if (typeof localeSubscribe !== 'function') return undefined
        return localeSubscribe(() => setLocaleRevision(revision => revision + 1))
      }, [localeSubscribe])

      const [state, setState] = React.useState({ status: 'loading', data: null, error: null })
      const [query, setQuery] = React.useState('')
      const [filter, setFilter] = React.useState('all')
      const [workspaceFilter, setWorkspaceFilter] = React.useState('all')
      const [sort, setSort] = React.useState('updated')
      const [selected, setSelected] = React.useState(() => new Set())
      const [deleteTargets, setDeleteTargets] = React.useState(null)
      const [pruneTargets, setPruneTargets] = React.useState(null)
      const [renameTarget, setRenameTarget] = React.useState(null)
      const [renameBusy, setRenameBusy] = React.useState(false)
      const [renameError, setRenameError] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [notice, setNotice] = React.useState(null)
      const busyRef = React.useRef(false)
      busyRef.current = busy

      const load = React.useCallback(async (signal) => {
        setState(previous => ({
          status: previous.data === null ? 'loading' : 'refreshing',
          data: previous.data,
          error: null,
        }))
        try {
          const data = await api.overview(signal)
          setState({ status: 'ready', data, error: null })
        } catch (error) {
          if (error !== null && error !== undefined && error.name === 'AbortError') return
          setState(previous => ({
            status: previous.data === null ? 'error' : 'ready',
            data: previous.data,
            error,
          }))
        }
      }, [api])

      React.useEffect(() => {
        const controller = new AbortController()
        load(controller.signal)
        return () => controller.abort()
      }, [load])

      React.useEffect(() => {
        const onVisible = () => {
          if (document.visibilityState === 'visible' && busyRef.current !== true) load()
        }
        document.addEventListener('visibilitychange', onVisible)
        return () => document.removeEventListener('visibilitychange', onVisible)
      }, [load])

      const data = state.data
      const rows = data === null ? [] : data.sessions
      const stats = data === null ? null : data.stats
      const orphanCaches = data === null ? [] : data.orphanCaches

      React.useEffect(() => {
        setSelected(previous => {
          if (previous.size === 0) return previous
          const known = new Set(rows.map(row => row.id))
          const next = new Set()
          let changed = false
          for (const id of previous) {
            if (known.has(id)) next.add(id)
            else changed = true
          }
          return changed ? next : previous
        })
      }, [rows])

      const workspaceOptions = React.useMemo(() => {
        const counts = new Map()
        // Keep every registered workspace in the menu, including one that has
        // no sessions yet: a zero count is useful information for a filter.
        for (const workspace of data?.workspaces ?? []) {
          const value = String(workspace.id)
          counts.set(value, {
            value,
            label: workspace.title ?? workspace.path ?? value,
            count: 0,
          })
        }
        for (const row of rows) {
          const value = row.workspaceId !== null && row.workspaceId !== undefined ? String(row.workspaceId) : 'none'
          let current = counts.get(value)
          if (current === undefined) {
            current = {
              value,
              label: row.workspaceId !== null && row.workspaceId !== undefined
                ? (row.workspaceTitle ?? row.workspacePath ?? String(row.workspaceId))
                : t('workspace.none'),
              count: 0,
            }
            counts.set(value, current)
          }
          current.count += 1
        }
        return [
          { value: 'all', label: t('workspace.all'), meta: String(rows.length) },
          ...[...counts.values()].map(option => ({ ...option, meta: String(option.count) })),
        ]
      }, [rows, data, t])

      React.useEffect(() => {
        if (workspaceFilter !== 'all' && workspaceOptions.every(option => option.value !== workspaceFilter)) {
          setWorkspaceFilter('all')
        }
      }, [workspaceFilter, workspaceOptions])

      const visibleRows = React.useMemo(() => {
        let result = rows
        if (filter === 'archived') result = result.filter(row => row.archived)
        else if (filter === 'active') result = result.filter(row => !row.archived)
        if (workspaceFilter !== 'all') {
          result = result.filter(row => workspaceFilter === 'none'
            ? row.workspaceId === null || row.workspaceId === undefined
            : row.workspaceId === workspaceFilter)
        }
        const needle = query.trim().toLocaleLowerCase(locale)
        if (needle.length > 0) {
          result = result.filter(row => {
            const haystack = [
              row.title,
              row.id,
              row.cwd,
              row.workspaceTitle,
            ].filter(value => typeof value === 'string').join('\n').toLocaleLowerCase(locale)
            return haystack.includes(needle)
          })
        }
        const copy = [...result]
        if (sort === 'created') copy.sort((left, right) => right.createdAt - left.createdAt)
        else if (sort === 'size') copy.sort((left, right) => (right.logBytes + right.cacheBytes) - (left.logBytes + left.cacheBytes))
        else copy.sort((left, right) => right.updatedAt - left.updatedAt)
        return copy
      }, [rows, filter, workspaceFilter, query, sort, locale])

      const selectedRows = React.useMemo(() => rows.filter(row => selected.has(row.id)), [rows, selected])
      const visibleIds = visibleRows.map(row => row.id)
      const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selected.has(id))
      const selectedArchived = selectedRows.filter(row => row.archived)
      const selectedActive = selectedRows.filter(row => !row.archived)

      const errorText = React.useCallback((code) => {
        if (typeof code === 'string' && /^http-\d+$/.test(code)) return t('error.http', { status: code.slice(5) })
        const key = `error.${typeof code === 'string' && code.length > 0 ? code : 'error'}`
        const message = t(key)
        return message === key ? t('error.error') : message
      }, [t])

      const showNotice = (tone, text) => setNotice({ tone, text })

      const runAction = async (action, ids) => {
        if (busyRef.current) return
        setBusy(true)
        setNotice(null)
        try {
          const value = await api.action({ action, ids })
          const results = value !== null && Array.isArray(value.results) ? value.results : []
          const ok = results.filter(result => result.ok === true)
          const failed = results.filter(result => result.ok !== true)
          const freed = ok.reduce((total, result) => total + Number(result.value?.freedBytes ?? 0), 0)
          setDeleteTargets(null)
          setPruneTargets(null)
          setSelected(new Set())
          await load()
          const firstFailure = failed[0]
          const suffix = failed.length === 0
            ? ''
            : t('notice.partial', {
              count: failed.length,
              reason: errorText(firstFailure?.code),
            })
          if (action === 'delete') showNotice(failed.length === 0 ? 'success' : 'warning', t('notice.deleted', { count: ok.length, size: formatBytes(freed) }) + suffix)
          else if (action === 'archive') showNotice(failed.length === 0 ? 'success' : 'warning', t('notice.archived', { count: ok.length }) + suffix)
          else if (action === 'unarchive') showNotice(failed.length === 0 ? 'success' : 'warning', t('notice.unarchived', { count: ok.length }) + suffix)
          else if (action === 'prune-cache') showNotice(failed.length === 0 ? 'success' : 'warning', t('notice.pruned', { count: ok.length, size: formatBytes(freed) }) + suffix)
        } catch (error) {
          showNotice('error', t('notice.failed', { reason: errorText(error?.code) }))
        } finally {
          setBusy(false)
        }
      }

      const runRename = async (title) => {
        if (renameTarget === null || renameBusy) return
        setRenameBusy(true)
        setRenameError(null)
        try {
          await api.action({ action: 'rename', id: renameTarget.id, title })
          setRenameTarget(null)
          await load()
          showNotice('success', t('notice.renamed'))
        } catch (error) {
          setRenameError(errorText(error?.code))
        } finally {
          setRenameBusy(false)
        }
      }

      const toggleRow = (id) => {
        setSelected(previous => {
          const next = new Set(previous)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          return next
        })
      }

      const toggleAll = () => {
        setSelected(previous => {
          if (allVisibleSelected) {
            const next = new Set(previous)
            for (const id of visibleIds) next.delete(id)
            return next
          }
          const next = new Set(previous)
          for (const id of visibleIds) next.add(id)
          return next
        })
      }

      const clearFilters = () => {
        setQuery('')
        setFilter('all')
        setWorkspaceFilter('all')
      }

      const header = h('header', { className: 'dsm-head' },
        h('div', { style: { minWidth: 0 } },
          h('h1', null, t('page.title')),
          h('p', { className: 'dsm-subtitle' },
            t('page.subtitle', { count: stats?.sessions ?? 0 }),
            stats !== null && stats.running > 0 ? t('page.running', { count: stats.running }) : ''),
        ),
        h('div', { className: 'dsm-head-actions' },
          h(IconButton, {
            label: state.status === 'refreshing' ? t('refresh.busy') : t('refresh'),
            disabled: state.status === 'loading' || state.status === 'refreshing',
            onClick: () => load(),
          }, h(IconRefresh)),
        ),
      )

      const archivedPercent = stats === null || stats.sessions === 0 ? 0 : Math.round((stats.archived / stats.sessions) * 100)
      const statsRow = stats === null ? null : h('div', { className: 'dsm-stats' },
        h('div', { className: 'dsm-stat' },
          h('span', { className: 'dsm-stat-label' }, t('stat.sessions')),
          h('span', { className: 'dsm-stat-value' }, String(stats.sessions)),
          h('span', { className: 'dsm-stat-note' }, t('stat.noteRunning', { count: stats.running })),
        ),
        h('div', { className: 'dsm-stat' },
          h('span', { className: 'dsm-stat-label' }, t('stat.archived')),
          h('span', { className: 'dsm-stat-value' }, String(stats.archived)),
          h('span', { className: 'dsm-stat-note' }, t('stat.noteArchived', { percent: archivedPercent })),
        ),
        h('div', { className: 'dsm-stat' },
          h('span', { className: 'dsm-stat-label' }, t('stat.footprint')),
          h('span', { className: 'dsm-stat-value' }, formatBytes(stats.logBytes + stats.cacheBytes)),
          h('span', { className: 'dsm-stat-note' }, t('stat.noteFootprint', { log: formatBytes(stats.logBytes), cache: formatBytes(stats.cacheBytes) })),
        ),
        h('div', { className: 'dsm-stat' },
          h('span', { className: 'dsm-stat-label' }, t('stat.attachments')),
          h('span', { className: 'dsm-stat-value' }, formatBytes(stats.attachmentBytes)),
          h('span', { className: 'dsm-stat-note' }, t('stat.files', { count: stats.attachmentFiles })),
        ),
      )

      const orphanBanner = orphanCaches.length === 0 ? null : h('div', { className: 'dsm-orphans' },
        h('div', { className: 'dsm-orphans-text' },
          h('span', { className: 'dsm-orphans-title' }, t('orphan.title', { count: orphanCaches.length })),
          h('span', { className: 'dsm-orphans-desc' }, t('orphan.body', { size: formatBytes(stats?.orphanCacheBytes ?? 0) })),
        ),
        h('button', {
          type: 'button',
          className: 'dsm-btn dsm-btn-secondary',
          disabled: busy,
          onClick: () => setPruneTargets(orphanCaches),
        }, t('orphan.action')),
      )

      const toolbar = h('div', { className: 'dsm-toolbar' },
        h('div', { className: 'dsm-search' },
          h('span', { className: 'dsm-search-icon', 'aria-hidden': true }, h(IconSearch)),
          h('label', { className: 'dsm-sr', htmlFor: 'dsm-search-input' }, t('search.label')),
          h('input', {
            id: 'dsm-search-input',
            type: 'search',
            value: query,
            placeholder: t('search.placeholder'),
            autoComplete: 'off',
            spellCheck: false,
            onChange(event) { setQuery(event.target.value) },
          }),
          query.length > 0
            ? h('button', {
              type: 'button',
              className: 'dsm-search-clear',
              'aria-label': t('search.clear'),
              title: t('search.clear'),
              onClick: () => setQuery(''),
            }, h(IconClose, { size: 14 }))
            : null,
        ),
        h('div', { className: 'dsm-filters', role: 'group', 'aria-label': t('filter.label') },
          filterButton('all', t('filter.all'), rows.length),
          filterButton('archived', t('filter.archived'), rows.filter(row => row.archived).length),
          filterButton('active', t('filter.active'), rows.filter(row => !row.archived).length),
        ),
        h(Menu, {
          label: t('workspace.label'),
          value: workspaceFilter,
          options: workspaceOptions.map(option => ({ value: option.value, label: option.label, meta: option.meta })),
          onChange: setWorkspaceFilter,
          icon: h(IconFolder),
        }),
        h(Menu, {
          label: t('sort.label'),
          value: sort,
          align: 'end',
          options: [
            { value: 'updated', label: t('sort.updated') },
            { value: 'created', label: t('sort.created') },
            { value: 'size', label: t('sort.size') },
          ],
          onChange: setSort,
        }),
      )

      function filterButton(value, label, count) {
        return h('button', {
          type: 'button',
          className: 'dsm-filter',
          'aria-pressed': filter === value,
          onClick: () => setFilter(value),
        }, `${label} ${count}`)
      }

      const tableHead = h('thead', null, h('tr', null,
        h('th', { className: 'dsm-col-check' },
          h('label', { className: 'dsm-check' },
            h('input', {
              ref: (node) => { if (node !== null) node.indeterminate = selectedRows.length > 0 && allVisibleSelected === false },
              type: 'checkbox',
              checked: allVisibleSelected,
              onChange: toggleAll,
              'aria-label': t('select.all'),
            }),
            h('span', { className: 'dsm-check-box', 'aria-hidden': true }, h(CheckGlyph)),
          ),
        ),
        h('th', { className: 'dsm-col-title' }, t('col.session')),
        h('th', { className: 'dsm-col-state' }, t('col.state')),
        h('th', { className: 'dsm-col-time' }, t('col.updated')),
        h('th', { className: 'dsm-col-size' }, t('col.size')),
        h('th', { className: 'dsm-col-actions' }, h('span', { className: 'dsm-sr' }, t('col.actions'))),
      ))

      const tableBody = h('tbody', null, visibleRows.map(row => {
        const title = row.title ?? t('untitled')
        const stateTone = row.running ? 'running' : row.archived ? 'archived' : row.blank ? 'blank' : 'idle'
        const stateLabel = row.running ? t('state.running') : row.archived ? t('state.archived') : row.blank ? t('state.blank') : t('state.saved')
        const selectedRow = selected.has(row.id)
        return h('tr', {
          key: row.id,
          className: row.archived ? 'dsm-row dsm-row-archived' : 'dsm-row',
          'data-selected': selectedRow ? 'true' : 'false',
          onClick(event) {
            const target = event.target
            if (target instanceof Element && target.closest('button, input, label, a') !== null) return
            if (!row.archived) openSession(row.id)
          },
        },
          h('td', { className: 'dsm-col-check' },
            h('label', { className: 'dsm-check' },
              h('input', {
                type: 'checkbox',
                checked: selectedRow,
                onChange: () => toggleRow(row.id),
                'aria-label': t('select.row', { title }),
              }),
              h('span', { className: 'dsm-check-box', 'aria-hidden': true }, h(CheckGlyph)),
            ),
          ),
          h('td', { className: 'dsm-col-title' },
            h('div', { className: 'dsm-title-line' },
              h('button', {
                type: 'button',
                className: 'dsm-title',
                disabled: row.archived,
                title: row.archived ? t('open.archived') : `${title}\n${row.cwd ?? ''}`,
                'aria-label': t('open.label', { title }),
                onClick: () => { if (!row.archived) openSession(row.id) },
              }, title),
              row.workspaceTitle !== null && row.workspaceTitle !== undefined
                ? h('span', {
                  className: 'dsm-workspace-chip',
                  title: row.workspacePath ?? row.workspaceTitle,
                }, row.workspaceTitle)
                : null,
            ),
            h('span', { className: 'dsm-sub' },
              [row.cwd, shortId(row.id)].filter(value => typeof value === 'string' && value.length > 0).join(' · '),
            ),
          ),
          h('td', { className: 'dsm-col-state' },
            h('span', { className: 'dsm-state' },
              h('span', { className: 'dsm-dot', 'data-tone': stateTone, 'aria-hidden': true }),
              stateLabel,
            ),
          ),
          h('td', { className: 'dsm-col-time' },
            h('time', {
              className: 'dsm-time',
              dateTime: new Date(row.updatedAt).toISOString(),
              title: fullTime(row.updatedAt, locale),
            }, relativeTime(row.updatedAt, locale, t)),
          ),
          h('td', { className: 'dsm-col-size' },
            h('span', { className: 'dsm-size' }, formatBytes(row.logBytes + row.cacheBytes)),
          ),
          h('td', { className: 'dsm-col-actions' },
            h('div', { className: 'dsm-row-actions' },
              h(IconButton, {
                label: t('action.rename'),
                disabled: busy,
                onClick: () => { setRenameTarget({ id: row.id, title: row.title ?? '' }); setRenameError(null) },
              }, h(IconPencil)),
              h(IconButton, {
                label: row.archived ? t('action.unarchive') : t('action.archive'),
                disabled: busy,
                onClick: () => runAction(row.archived ? 'unarchive' : 'archive', [row.id]),
              }, row.archived ? h(IconUnarchive) : h(IconArchive)),
              h(IconButton, {
                label: t('action.delete'),
                disabled: busy,
                danger: true,
                onClick: () => setDeleteTargets({ ids: [row.id], titles: [title] }),
              }, h(IconTrash)),
            ),
          ),
        )
      }))

      let mainContent
      if (state.status === 'loading') {
        mainContent = h('div', { className: 'dsm-skeleton', 'aria-hidden': true },
          [0, 1, 2, 3, 4].map(index => h('div', { key: index, className: 'dsm-skeleton-row' },
            h('span', { className: 'dsm-skeleton-bar' }),
            h('span', { className: 'dsm-skeleton-bar' }),
            h('span', { className: 'dsm-skeleton-bar short' }),
            h('span', { className: 'dsm-skeleton-bar short' }),
            h('span', { className: 'dsm-skeleton-bar' }),
            h('span', { className: 'dsm-skeleton-bar short' }),
          )),
        )
      } else if (state.data === null && state.error !== null) {
        mainContent = h('div', { className: 'dsm-error', role: 'alert' },
          h('div', { className: 'dsm-error-text' },
            h('span', { className: 'dsm-error-title' }, t('error.title')),
            h('span', { className: 'dsm-error-detail' }, state.error.message || errorText(state.error.code)),
          ),
          h('button', { type: 'button', className: 'dsm-btn dsm-btn-secondary', onClick: () => load() }, t('error.retry')),
        )
      } else if (visibleRows.length === 0) {
        const filtered = rows.length > 0
        mainContent = h('div', { className: 'dsm-empty' },
          h('span', { className: 'dsm-empty-icon', 'aria-hidden': true }, h(IconLedger, { size: 30 })),
          h('p', { className: 'dsm-empty-title' }, filtered ? t('empty.filtered.title') : t('empty.none.title')),
          h('p', { className: 'dsm-empty-body' }, filtered ? t('empty.filtered.body') : t('empty.none.body')),
          filtered ? h('button', { type: 'button', className: 'dsm-btn dsm-btn-secondary', onClick: clearFilters }, t('empty.filtered.action')) : null,
        )
      } else {
        mainContent = h('table', { className: 'dsm-table', 'aria-label': t('table.label') },
          tableHead,
          tableBody,
        )
      }

      const effectiveNotice = notice ?? (state.error !== null && data !== null
        ? { tone: 'error', text: t('notice.failed', { reason: errorText(state.error.code) }) }
        : null)
      const noticeRow = effectiveNotice === null ? null : h('div', { className: 'dsm-notice', 'data-tone': effectiveNotice.tone, role: 'status' },
        h('span', { className: 'dsm-notice-text' }, busy ? t('notice.working') : effectiveNotice.text),
        h('button', {
          type: 'button',
          className: 'dsm-notice-close',
          'aria-label': t('notice.close'),
          title: t('notice.close'),
          onClick: () => setNotice(null),
        }, h(IconClose, { size: 14 })),
      )

      const storageTotal = stats === null ? 0 : stats.logBytes + stats.cacheBytes + stats.attachmentBytes
      const storageWidth = (bytes) => storageTotal > 0 ? `${Math.max(0, Math.round((bytes / storageTotal) * 100))}%` : '0%'
      const insights = stats === null ? null : h('div', { className: 'dsm-insights' },
        h('section', { className: 'dsm-insight' },
          h('h2', { className: 'dsm-insight-title' }, t('insight.workspaces')),
          h('div', { className: 'dsm-workspace-list' },
            workspaceOptions.map(option => h('button', {
              key: option.value,
              type: 'button',
              className: 'dsm-workspace-filter',
              'aria-pressed': workspaceFilter === option.value,
              onClick: () => setWorkspaceFilter(option.value),
            }, `${option.label} ${option.meta}`)),
          ),
        ),
        h('section', { className: 'dsm-insight' },
          h('h2', { className: 'dsm-insight-title' }, t('insight.storage')),
          h('div', { className: 'dsm-storage-bar', 'aria-hidden': true },
            h('span', { className: 'dsm-storage-seg dsm-storage-log', style: { width: storageWidth(stats.logBytes) } }),
            h('span', { className: 'dsm-storage-seg dsm-storage-cache', style: { width: storageWidth(stats.cacheBytes) } }),
            h('span', { className: 'dsm-storage-seg dsm-storage-attachments', style: { width: storageWidth(stats.attachmentBytes) } }),
          ),
          h('div', { className: 'dsm-storage-legend' },
            h('span', null, h('i', { className: 'dsm-legend-dot dsm-legend-log', 'aria-hidden': true }), `${t('insight.log')} ${formatBytes(stats.logBytes)}`),
            h('span', null, h('i', { className: 'dsm-legend-dot dsm-legend-cache', 'aria-hidden': true }), `${t('insight.cache')} ${formatBytes(stats.cacheBytes)}`),
            h('span', null, h('i', { className: 'dsm-legend-dot dsm-legend-attachments', 'aria-hidden': true }), `${t('insight.attachments')} ${formatBytes(stats.attachmentBytes)}`),
          ),
        ),
      )

      const bulk = selectedRows.length === 0 ? null : h('div', { className: 'dsm-bulk', role: 'region', 'aria-label': t('bulk.aria') },
        h('div', { className: 'dsm-bulk-inner' },
          h('span', { className: 'dsm-bulk-count' }, t('selected.count', { count: selectedRows.length })),
          h('button', {
            type: 'button',
            className: 'dsm-btn dsm-btn-secondary',
            disabled: busy || selectedActive.length === 0,
            onClick: () => runAction('archive', selectedActive.map(row => row.id)),
          }, t('selected.archive')),
          h('button', {
            type: 'button',
            className: 'dsm-btn dsm-btn-secondary',
            disabled: busy || selectedArchived.length === 0,
            onClick: () => runAction('unarchive', selectedArchived.map(row => row.id)),
          }, t('selected.unarchive')),
          h('button', {
            type: 'button',
            className: 'dsm-btn dsm-btn-danger',
            disabled: busy,
            onClick: () => setDeleteTargets({ ids: selectedRows.map(row => row.id), titles: selectedRows.map(row => row.title ?? t('untitled')) }),
          }, t('selected.delete')),
          h(IconButton, {
            label: t('select.clear'),
            disabled: busy,
            onClick: () => setSelected(new Set()),
          }, h(IconClose, { size: 14 })),
        ),
      )

      const dialogs = []
      if (deleteTargets !== null) {
        dialogs.push(h(ConfirmDialog, {
          key: 'delete',
          t,
          title: deleteTargets.ids.length === 1 ? t('delete.titleOne') : t('delete.title', { count: deleteTargets.ids.length }),
          body: t('delete.body'),
          warning: t('delete.warning'),
          items: deleteTargets.titles,
          confirmLabel: t('action.deleteForever'),
          busy,
          onCancel: () => setDeleteTargets(null),
          onConfirm: () => runAction('delete', deleteTargets.ids),
        }))
      }
      if (pruneTargets !== null) {
        dialogs.push(h(ConfirmDialog, {
          key: 'prune',
          t,
          title: t('prune.title', { count: pruneTargets.length }),
          body: t('prune.body'),
          warning: t('prune.warning'),
          items: pruneTargets.slice(0, 6).map(row => row.title ?? row.id),
          confirmLabel: t('action.prune'),
          busy,
          onCancel: () => setPruneTargets(null),
          onConfirm: () => runAction('prune-cache', pruneTargets.map(row => row.id)),
        }))
      }
      if (renameTarget !== null) {
        dialogs.push(h(RenameDialog, {
          key: 'rename',
          t,
          initial: renameTarget.title,
          busy: renameBusy,
          error: renameError,
          onCancel: () => { if (!renameBusy) { setRenameTarget(null); setRenameError(null) } },
          onSave: runRename,
        }))
      }

      return h('div', { className: 'dsm-root', 'aria-busy': busy ? 'true' : 'false' },
        h(Stylesheet),
        h('div', { className: 'dsm-scroll' },
          h('div', { className: 'dsm-content' },
            header,
            statsRow,
            orphanBanner,
            toolbar,
            noticeRow,
            h('div', { className: 'dsm-body' },
              h('div', { className: 'dsm-main' }, mainContent),
              insights,
            ),
            h('p', { className: 'dsm-footnote' }, t('footnote')),
          ),
        ),
        bulk,
        dialogs,
      )
    }

    function PanelIcon({ size }) {
      return h(PanelGlyph, { size: typeof size === 'number' ? size : 20 })
    }

    // ---------------------------------------------------------------------
    // Activation
    // ---------------------------------------------------------------------

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-manager: dictionaries')
        const translate = ctx.locale.bind(NS)
        const api = createApi()
        const localeSubscribe = listener => ctx.locale.subscribe(listener)

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({
            translate,
            api,
            locale: ctx.locale,
            localeSubscribe,
            openSession: (id) => { ctx.uiWorkspace.openSession(id) },
          }),
        }, SessionManagerPage))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          locale: NS,
          label: () => translate('panel.label'),
        }, PanelIcon))
      },
    }
  },
})
