# dsh-plugins

A small monorepo of [DeepSeek Harness](https://github.com/deepseek-ai) plugins, maintained by [Plasticine Yang](https://github.com/Plasticine-Yang).

[中文说明](README.zh.md)

## Plugins

| Plugin | What it does |
| --- | --- |
| [Session manager](packages/session-manager) | A management page for every session on the Host: search, filter by workspace, archive, rename, permanently delete, and clean orphaned projection caches. |

## Layout

```text
dsh-plugins/
├── packages/
│   └── session-manager/       # one installable DSH bundle
│       ├── index.js           # Host half: private HTTP API
│       ├── client.js          # Web GUI half: main panel + sidebar entry
│       ├── cordis.patch.yml   # Host/Client insertion row
│       ├── locale/            # Plugin Manager display metadata
│       ├── icon.svg           # Sidebar / Plugin Manager artwork
│       ├── DESIGN.md          # visual contract (Kids Crayon skin)
│       └── README.md
├── pnpm-workspace.yaml
└── .github/workflows/check.yml
```

Each directory under `packages/` is a self-contained DSH bundle. There is no build step: the Host half is an ESM module, the Client half is a pre-built `window.__ModuleLoader__` module, and DSH links the package directory directly.

## Install a plugin

From the DSH Web GUI, open **Plugins → Add plugin** and select the package directory, for example `packages/session-manager`.

Or install it from a shell with the Plugin Manager tool and the absolute package path:

```text
plugin_manager install_bundle
target: /absolute/path/to/dsh-plugins/packages/session-manager
```

The installed row is linked to this checkout, so edits are picked up after toggling the plugin row or reloading the DSH page. A full restart is only needed when the Host half changes or the Client bundle does not hot-reload.

## Add a plugin

1. Create `packages/<plugin-name>/` with a `package.json` whose `name` is scoped to the maintainer (for example `@plasticine-yang/dsh-<plugin-name>`), plus `dsh.bundle.patch` and `dsh.client`.
2. Add a `cordis.patch.yml` that inserts the Host row.
3. Implement `index.js` (Host) and `client.js` (Client). Keep the Client module id equal to the package name.
4. Export `locale/*.json` with `meta.title` / `meta.description`, and an `icon.svg`.
5. Install the package directory and verify the row in **Plugins**, then exercise the capability in a new session.

Use `packages/session-manager` as the reference for structure, Host route, Client slot registration, locale, and plugin details.

## Check

```bash
node --check packages/session-manager/index.js
node --check packages/session-manager/client.js
pnpm -r --if-present run check
```

The GitHub workflow runs the same syntax check on every push and pull request.

## License

[MIT](LICENSE) © 2026 Plasticine Yang
