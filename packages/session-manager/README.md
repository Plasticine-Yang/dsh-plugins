# Session manager

Part of the [dsh-plugins](https://github.com/Plasticine-Yang/dsh-plugins) monorepo.

A DSH Web GUI plugin that adds one management page for every session on this Host, including sessions the built-in sidebar only lets you archive.

The built-in sidebar can archive and unarchive, but DSH 0.3 has no delete operation: an archived session stays on disk forever, and a deleted session log can leave a projection-cache record behind. This plugin owns both gaps.

## What it does

- **One ledger of every session.** Title, workspace, working directory, short id, state, last update, and the combined log + cache footprint. Sort by last update, creation time, or size; filter to all / archived / active and by workspace; search across title, path, and id.
- **Permanent delete.** The page removes the session's log directory, its projection-cache record, its workspace accounting slot, and its archive/pin membership in one action. A running session, a session open in a tab, a session locked by another process, and a log that needs a format migration are refused with a named reason instead of partially deleted.
- **Archive and unarchive** any idle session without leaving the page.
- **Rename** any session from its row.
- **Orphan-cache cleanup.** Projection-cache records whose session log is already gone are listed in a maintenance strip and can be removed in one action, so the old "archived ghost" list no longer comes back.
- **Attachment totals** in the storage summary, so you can see the size of the attachment store separately from session logs.

## Where it lives

After installation, open **Sessions** in the sidebar (the ledger glyph, below Plugins and Schedules) or go to the sidebar's panel list. The page is a normal main panel; the sidebar row and the panel share the same id, so selecting either works.

## Safety model

- The page and its Host route are user-facing only. The bundle registers **no agent tool**: a model cannot delete a session.
- Deletion requires an explicit confirmation dialog listing the targets. There is no undo and no built-in backup; the dialog says so.
- The Host refuses any session that is live in this process (`ctx.sessions` / `ctx.agents`), and opens the session's write lock before removing its directory. A session held by another process is refused rather than deleted underneath it.
- Every filesystem target comes from the persistence snapshot's `location.path`, never from a client-supplied path; the directory must be a two-level session directory under `$DSH_HOME/sessions`, or the action is refused.
- Attachment objects are **not** deleted when a session is deleted. A content-addressed object can be shared by several sessions, so removing it safely needs a reference scan; the page reports the store size instead of guessing.

## Limitations

- The page works in the Web GUI. It relies on the desktop shell's authenticated Fetch bridge for `dsh-app://app` and on same-origin Fetch in a browser; it is not a native window.
- A session that is currently open or running in this DSH process cannot be deleted, because its agent still owns the log's write lock. The page reports the skip; restart DSH, then delete it from the same page. Archived sessions cannot be opened, so they are normally deletable already.
- The overview reads titles from the persisted projection cache first and folds remaining logs only when needed. A very large history can make the first load take a moment; the page stays responsive.
- Session deletion is physical. The plugin does not keep a trash bin, a backup archive, or a restore action.
- The delete order is log first, then metadata. If metadata cleanup fails after the log is removed, the session is already gone; the page reports the failure, and a retry repeats the metadata cleanup safely.

## Development

The bundle is one Host ESM module (`index.js`), one browser module (`client.js`), one patch row (`cordis.patch.yml`), and locale/icon resources. Install it with the monorepo URL:

```text
https://github.com/Plasticine-Yang/dsh-plugins#path:/packages/session-manager
```

A Git URL install is a pinned snapshot of the default branch HEAD. To ship a change, commit and push, then update/reinstall the plugin; a tag URL pins a release.

The visual contract is in [DESIGN.md](DESIGN.md): the Kids Crayon paper-card skin, rebalanced to `operate` at variance 4 / motion 3 / density 6. The panel carries its own `--dsm-*` preset tokens (pale-blue desk, white card, wax-yellow accent, Fredoka + IBM Plex Mono) and switches to the Kids Crayon dark palette under `[data-ds-dark-theme]`; the rest of the DSH chrome keeps its own theme.
