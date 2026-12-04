# Proposal

## Why

站点「函数」主题目前只有二次函数一个演示，而初中数学里一次函数 `y = kx + b` 是二次函数之前更基础的一站：学生最常混淆的正是「`k` 管倾斜、`b` 管平移」这件事。现有二次函数演示用「当前曲线 vs 参考曲线」的全等比对把「谁改形状、谁只改位置」讲成了视觉事实，同一套范式可以直接迁移到一次函数，补上这块最基础的空缺。

## What Changes

- 新增一个交互式演示 `linear-function-graph`（一次函数图像与参数），参数为 `k`、`b`，无时间维度。
- 采用**等比方格纸坐标系**（横纵同比例），使 `k = 1` 在屏幕上恰好呈 45°，让「陡缓 = 斜率」在视觉上成立。
- 在同一坐标系中同时绘制当前直线 `y = kx + b` 与参考直线 `y = kx`（同 `k`、`b = 0`，虚线，与当前线严格平行），并用竖直双箭头标注两者间距恒等于 `|b|`。
- 提供可开关的基准线 `y = x`（45° 淡线），用于对照 `k` 比 1 更陡还是更缓、正负斜率是否对称。
- 提供可拖动的探针点 `P`，并绘制「向右 1 格、向上 k」的 rise/run 小三角，把 `k` 的数值意义显性化。
- 当 `b = 0` 时，把该直线标注为「正比例函数 `y = kx`」并提示「过原点」。
- 约束 `k ≠ 0`，滑块命中 `k = 0` 时吸附跳过；侧栏给出约束说明。
- 计算并呈现与 `y` 轴交点 `(0, b)`、与 `x` 轴交点 `(-b/k, 0)`、增减性（`k > 0` 单调递增 / `k < 0` 单调递减）。
- 提供 5 个预设：正比例 `y = 2x`、下降 `y = -x + 3`、缓坡 `y = 0.5x - 2`、陡坡 `y = 2x - 1`、过原点负斜率 `y = -1.5x`。
- 在 `demos.json` 登记，`category` 取 `math`、`topic` 取 `函数`，提供专属图标与数学语义色。
- 新增正文模块 `src/lib/content/linear-function-graph.ts`，含「匀速运动的 `s = vt + s0`」「计程车起步价」等现实情境映射。

## Capabilities

### New Capabilities

- `linear-function-graph`: 一次函数 `y = kx + b` 的交互式图像演示，以等比方格纸坐标系与同 `k` 参考直线为载体，呈现 `k` 决定倾斜与增减性、`b` 决定与 `y` 轴交点及整体上下平移，并通过探针小三角给出 `k` 的数值意义。

### Modified Capabilities

- `function` 主题无独立 spec（章节页由 `topics.json` + `demos.json` 派生），仅调整 `topics.json` 中「函数」的 intro 文案以覆盖一次函数，不构成 spec 级行为变更，故不列入。

## Impact

- 新增：`src/lib/math/linear.ts`（纯计算与坐标映射）、`src/demos/LinearFunctionGraph.tsx`、`src/lib/content/linear-function-graph.ts`。
- 修改：`src/App.tsx`（import 与路由映射）、`src/lib/content/index.ts`（注册正文模块）、`src/lib/demos.json`（登记演示）、`src/lib/demoIcons.tsx`（新增未占用的数学图标）、`src/lib/palette.ts`（新增探针色与基准线色）、`src/lib/topics.json`（「函数」intro 补充一次函数）。
- 复用：`useSVGScene`、`DemoPage / SimulationCanvas / DemoSidebar / DemoMain`、`KpiBar`、`ParamSlider`、`PrincipleCard`、`CanvasLegend` 等既有组件与布局范式。
- 无破坏性变更；路由、侧栏分组、sitemap、布局验证路由由 `demos.json` 自动派生。
- 注意：`MIN_HUB_MEMBERS = 3`，「函数」主题加完该演示后为 2 个成员，仍不会生成章节页，属预期行为。