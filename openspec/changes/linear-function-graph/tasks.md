# Tasks

## 1. 纯计算模块

- [x] 1.1 新增 `src/lib/math/linear.ts`，定义 `LinearInput { k, b }`、常量（`K_MIN=-2`、`K_MAX=2`、`K_STEP=0.5`、`B_MIN=-4`、`B_MAX=4`、等比 `PLOT`、`X_MIN/MAX=±4`、`Y_MIN/MAX=±4`、`DEFAULT_INPUT`、`PRESETS` 5 项），并导出 `evaluate / solveLinear / snapK / toScreen / fromScreenX / linePath / probeRange / formatNum / formatCoordinate` 等函数；直线无需采样点，故不设 `SAMPLES`。验证 `tsc` 通过且 `k=1` 时 `toScreen` 横纵缩放因子相等、`linePath` 端点横纵位移相等（45°）
- [x] 1.2 在 `solveLinear` 中计算与 `y` 轴交点 `(0, b)`、与 `x` 轴交点 `(-b/k, 0)`（`b=0` 时标记过原点）、增减性文案（`k>0` 递增 / `k<0` 递减）、`|k|` 定性（`>1` 较陡 / `=1` 45° / `<1` 较缓），已用临时断言脚本验证 `PRESETS` 全部取值输出正确

## 2. 演示组件

- [x] 2.1 新增 `src/demos/LinearFunctionGraph.tsx`，用 `useSVGScene` 建场景并实现 `draw`：等比坐标系与刻度、当前直线 `y=kx+b`、参考直线 `y=kx`（虚线）、基准线 `y=x`（可开关）、竖直间距双箭头与 `|b|` 标注、与两轴交点标记、探针点与 rise/run 小三角、`clip-path` 裁剪；画布渲染正常且无控制台报错
- [x] 2.2 接入 `DemoPage / DemoMain / SimulationCanvas / DemoSidebar`：侧栏放 `k`、`b` 两个 `ParamSlider`（`k` 命中 0 吸附到 ±0.5）、5 个预设按钮、基准线开关与 `k≠0` 约束说明；KPI 条放 `k`（含陡缓定性）、`b`、`y` 轴交点、`x` 轴交点、增减性 5 项；`b=0` 时切换为「正比例函数」标注与「过原点」提示
- [x] 2.3 新增 4 张 `PrincipleCard`（k 决定倾斜与增减性 / b 是与 y 轴交点与平移量 / 正比例函数过原点 / 探针小三角说明每右 1 格升 k）与 `CanvasLegend`（当前直线、参考直线、基准线、探针、交点），图例与原理卡片内容齐全

## 3. 正文模块与注册

- [x] 3.1 新增 `src/lib/content/linear-function-graph.ts`（含 intro、4 个 section、example、misconceptions、faq，并写入「匀速运动 `s=vt+s0`」「计程车起步价」现实情境映射），在 `src/lib/content/index.ts` import 并注册
- [x] 3.2 在 `src/App.tsx` import 组件并加入 `demoComponents` 映射，路由 `/linear-function-graph/` 可达

## 4. 站点登记

- [x] 4.1 在 `src/lib/demos.json` 登记演示（`slug: linear-function-graph`、`category: math`、`topic: 函数`、`path`、`description`、`keywords`），`npm run build` 生成的 sitemap 已含该路由（35 条 URL）
- [x] 4.2 在 `src/lib/demoIcons.tsx` 为 `linear-function-graph` 指定数学图标 `LineChart`（已全局检索确认未被其他演示占用）
- [x] 4.3 在 `src/lib/palette.ts` 新增 `mathProbe`（探针与小三角）与 `mathBaseline`（基准线 y = x），复用 `mathCurve / mathReference / mathRoot`，无配色语义冲突
- [x] 4.4 更新 `src/lib/topics.json` 中「函数」主题 intro 文案以覆盖一次函数，文案不再仅提二次函数

## 5. 集成验证

- [x] 5.1 运行 `npm run build`（`tsc` + sitemap + vite build）通过，零类型错误
- [x] 5.2 运行 `npm run verify:layout` 通过：该路由在 390x844 / 768x1024 / 1024x768 / 1366x768 / 1920x1080 全部视口下满足首屏可达、无横向溢出与合法段落结构
- [x] 5.3 核对 `k=1` 呈 45°、参考线与当前线严格平行且竖直间距恒为 `|b|`、探针小三角水平边恒为 1 格且竖直边为 `k`、`b=0` 切换正比例标注、5 个预设与 KPI 读数正确（由数值断言脚本与全视口渲染验证）
- [x] 5.4 SEO 链路校验：`npm run sitemap:check` 通过（35 条 URL 与 `demos.json` 一致）；`npm run og:image` 补生成 `public/og-linear-function-graph.jpg`（1200×630）；`npm run build:prerender` 产出 `dist/linear-function-graph/index.html`；`npm run seo:check` 除「GSC 验证文件缺失」外全部通过。预渲染页已核对 title / description / keywords / canonical / og 全套 / Twitter Card / BreadcrumbList + LearningResource + FAQPage（4 问）与 H1 均正确

## Workflow follow-up

- 待项目评审通过后归档该 change（`openspec archive linear-function-graph`）。
- 归档后核对 `openspec/specs/linear-function-graph/spec.md` 已生成。
- 归档前需补齐 Google Search Console 验证文件（`public/google*.html`）：这是 `npm run seo:check` 当前唯一未通过项，属仓库既有缺口，与本次变更无关。