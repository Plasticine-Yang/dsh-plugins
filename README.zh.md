# dsh-plugins

[DeepSeek Harness](https://github.com/deepseek-ai) 插件的小型 monorepo，由 [Plasticine Yang](https://github.com/Plasticine-Yang) 维护。

[English](README.md)

## 插件

| 插件 | 说明 |
| --- | --- |
| [会话管理](packages/session-manager) | 管理本机全部会话：搜索、按工作区筛选、归档、重命名、永久删除，并清理无主投影缓存。 |

## 目录结构

```text
dsh-plugins/
├── packages/
│   └── session-manager/       # 一个可安装的 DSH bundle
│       ├── index.js           # Host：私有 HTTP API
│       ├── client.js          # Web GUI：主面板 + 侧栏入口
│       ├── cordis.patch.yml   # Host/Client 插入行
│       ├── locale/            # Plugin Manager 展示元数据
│       ├── icon.svg           # 侧栏 / Plugin Manager 图标
│       ├── DESIGN.md          # 视觉契约（Kids Crayon）
│       └── README.md
├── pnpm-workspace.yaml
└── .github/workflows/check.yml
```

`packages/` 下的每个目录都是独立的 DSH bundle。没有构建步骤：Host 是 ESM 模块，Client 是预构建的 `window.__ModuleLoader__` 模块。

## 安装

在 DSH Web GUI 打开 **插件 → 添加插件**，粘贴对应包的 GitHub URL：

```text
https://github.com/Plasticine-Yang/dsh-plugins#path:/packages/session-manager
```

`#path:` 片段用来选择 monorepo 里的包；装别的插件时把最后一段换成 `packages/` 下的目录名。

Git URL 安装会在安装时解析默认分支 HEAD，并固定到那个快照；它之后不会自动跟随 `main`。要获取后续提交，执行插件的更新/重装；用 tag URL 则固定到发布版本，而不是移动的分支。

## 新增插件

1. 在 `packages/<plugin-name>/` 下建包，`name` 使用维护者 scope（如 `@plasticine-yang/dsh-<plugin-name>`），声明 `dsh.bundle.patch` 与 `dsh.client`。
2. 写 `cordis.patch.yml` 插入 Host 行。
3. 实现 `index.js`（Host）与 `client.js`（Client），Client 模块 id 与包名保持一致。
4. 导出 `locale/*.json` 的 `meta.title` / `meta.description`，并提供 `icon.svg`。
5. 安装 `https://github.com/Plasticine-Yang/dsh-plugins#path:/packages/<plugin-name>`，在 **插件** 页确认行，再在新会话里验证能力。

结构、Host 路由、Client slot、locale 和插件详情都可以参考 `packages/session-manager`。

## 检查

```bash
node --check packages/session-manager/index.js
node --check packages/session-manager/client.js
pnpm -r --if-present run check
```

GitHub workflow 会在每次 push / PR 跑同样的语法检查。

## License

[MIT](LICENSE) © 2026 Plasticine Yang
