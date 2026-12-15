---
schema: plasticine-design/v1
name: "DSH Session Manager · Kids Crayon"
mode: operate
dials:
  variance: 4
  motion: 3
  density: 6
colors:
  bg: "oklch(0.961 0.019 256)"
  surface: "oklch(1 0 0)"
  surface-raised: "oklch(1 0 0)"
  surface-recessed: "oklch(0.925 0.028 256)"
  border: "oklch(0.84 0.045 266)"
  ink: "oklch(0.316 0.115 269)"
  ink-muted: "oklch(0.49 0.09 274)"
  accent: "oklch(0.82 0.171 78)"
  accent-ink: "oklch(0.24 0.095 269)"
  danger: "oklch(0.57 0.21 25)"
  success: "oklch(0.55 0.15 150)"
dark:
  bg: "oklch(0.18 0.05 269)"
  surface: "oklch(0.23 0.06 269)"
  surface-raised: "oklch(0.28 0.065 269)"
  surface-recessed: "oklch(0.145 0.045 269)"
  border: "oklch(0.38 0.07 272)"
  ink: "oklch(0.96 0.015 256)"
  ink-muted: "oklch(0.76 0.045 266)"
  accent: "oklch(0.84 0.17 78)"
  accent-ink: "oklch(0.20 0.08 269)"
  danger: "oklch(0.60 0.20 25)"
  success: "oklch(0.70 0.14 150)"
typography:
  display: "'Fredoka', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif"
  body: "'Fredoka', 'PingFang SC', 'Hiragino Sans GB', 'Noto Sans SC', sans-serif"
  mono: "'IBM Plex Mono', 'JetBrains Mono', ui-monospace, monospace"
  base-size: "17px"
  line-height: 1.55
radius:
  sm: "10px"
  md: "20px"
  lg: "32px"
motion:
  fast: "160ms"
  base: "240ms"
  ease: "cubic-bezier(0.22, 1, 0.36, 1)"
---

# Visual North Star

**产品定位与受众**：DSH 桌面应用里每天要清理会话的开发者。选区来自 Kids Crayon（蜡笔原色童趣），但落点是一个 **operate** 管理页：先把“看清并处理会话”做顺手，再让纸张、圆角和蜡笔黄提供温度，不靠装饰抢注意力。

**材质隐喻与母题**：一张放在浅蓝桌面上的白色纸卡。卡片有 3px 深墨蓝描边、32px 圆角和偏移的硬阴影；统计区是一圈 2px 虚线框，表格用虚线分隔行。母题是“圆角纸卡 + 虚线账本”，不是玻璃、渐变或霓虹。

**单一视觉锚点**：会话主表。标题、统计、工具带都退到卡片顶部，黄色只出现在当前筛选、主动作、选中行和选中复选框；每屏只允许这一个强调色。

**色彩与层次分工**：浅蓝底、白卡、深墨蓝文字；蜡笔黄是唯一强调色。层次靠描边粗细（3px 卡片 / 2px 控件 / 2px 虚线分隔）、字号和留白建立，不靠阴影叠层。危险红只用于删除 / 错误。

## Contract notes

- **预设皮肤，不是宿主 token 桥**：这一版刻意采用 Kids Crayon 的色板与 Fredoka 字体，通过 `.dsm-root` 上的语义变量（`--dsm-bg` / `--dsm-surface` / `--dsm-accent` 等）消费；暗色由 `[data-ds-dark-theme] .dsm-root` 提供对应的 Kids Crayon 深色 token。宿主侧栏与其余 chrome 仍由 DSH 自己控制。
- **Preset 与页面模式的再平衡**：Kids Crayon 原预设是 `persuade / 7-5-3`；这里作为管理页改为 `operate / 4-3-6`，保留其纸张、虚线、蜡笔黄和圆角语言，不引入营销页的入场编排。
- **字体**：Fredoka（拉丁）+ PingFang SC / Noto Sans SC（中文），等宽用 IBM Plex Mono。字体从 Google Fonts 加载；网络不可用时回退到系统 CJK 无衬线，布局与色板不受影响。

## Component & Layout Rules

- **一张纸卡**：页面只有一层卡片（`.dsm-content`），卡片内不再套卡片；统计、表格、控件样本共用这张卡。
- **控件解剖**：主/次按钮 42px 高、999px 胶囊圆角、2px 描边；主按钮实心蜡笔黄 + 深墨蓝字，次按钮白底深墨蓝描边。输入框是 44px 胶囊，焦点环只画在外层胶囊上，内部 `<input>` 不再叠方形框。
- **自定义菜单**：排序与工作区筛选用按钮 + 弹出菜单，不使用原生 `<select>` 的控件 chrome。鼠标选择/关闭后触发器失焦；键盘保留 Enter / Space / 方向键 / Esc 操作。
- **复选框**：20px 方框 + 2px 描边 + 6px 圆角，对勾是内联 SVG 居中绘制；半选显示横杠。
- **分隔**：表头、行、统计框用 2px 虚线；卡片本身用 3px 实线。
- **加载/空态**：骨架行用蜡笔黄淡色块，无旋转圈；空态给下一步动作，不写营销话术。
- **动效**：只做 160–240ms 的交互反馈；无页面入场编排；尊重 `prefers-reduced-motion`。

## Anti-Slop Redlines

- 禁止紫粉渐变、渐变文字、发光光晕、毛玻璃。
- 禁止 Emoji 充当图标；全页只用一套 1.6–1.8px 线性 SVG 图标。
- 禁止卡片套卡片；卡片内不再嵌套带边框的卡片。
- 禁止状态徽章汤：一行最多一个状态点 + 文本。
- 禁止原生 `<select>` 的方形焦点框和浏览器默认外观。
- 禁止为静态内容叠加多层阴影；只有卡片本身、批量条和弹窗允许一层明确阴影。

## Page Overrides

- 唯一页面：会话管理主面板。移动端（≤ 720px）把表格折叠为两列堆叠行，隐藏“更新/大小”列，批量条贴底，控件保持 44px 触控高度。
