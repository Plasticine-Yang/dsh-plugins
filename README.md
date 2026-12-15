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

Each directory under `packages/` is a self-contained DSH bundle. There is no build step: the Host half is an ESM module and the Client half is a pre-built `window.__ModuleLoader__` module.

## Install a plugin

Open **Plugins → Add plugin** in the DSH Web GUI and paste the GitHub URL for the package:

```text
https://github.com/Plasticine-Yang/dsh-plugins#path:/packages/session-manager
```

The `#path:` fragment selects a package inside the monorepo. For another package, replace the final segment with its directory under `packages/`.

A Git URL install resolves the default branch HEAD when it is installed and pins that snapshot. It does not track `main` afterwards: to pick up later commits, run the plugin update/reinstall action; a tag URL pins a release instead of a moving branch.

## Add a plugin

1. Create `packages/<plugin-name>/` with a `package.json` whose `name` is scoped to the maintainer (for example `@plasticine-yang/dsh-<plugin-name>`), plus `dsh.bundle.patch` and `dsh.client`.
2. Add a `cordis.patch.yml` that inserts the Host row.
3. Implement `index.js` (Host) and `client.js` (Client). Keep the Client module id equal to the package name.
4. Export `locale/*.json` with `meta.title` / `meta.description`, and an `icon.svg`.
5. Install `https://github.com/Plasticine-Yang/dsh-plugins#path:/packages/<plugin-name>` and verify the row in **Plugins**, then exercise the capability in a new session.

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
