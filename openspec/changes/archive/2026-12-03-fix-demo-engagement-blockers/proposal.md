# Proposal

## Why

GA4 数据显示 `/air-water-refraction` 与 `/friction-inclined-plane` 的 engagement 明显低于 `/convex-lens`（156 用户、84.7s）。逐页比对代码后，低 engagement 不是"内容不够好"，而是三个可以定位的确定性缺陷：`/air-water-refraction` 的 n₁/n₂ 滑块修改后画布不重绘（全站唯一一处闭包陈旧问题），该页在超过临界角时既不显示全反射也不给出临界角、界面上只留下"折射角 90.0°"，`/friction-inclined-plane` 的默认倾角为 0° 使首屏所有力矢量为零长度、临界虚线与斜面重合。同时，现有布局验证脚本只覆盖三档桌面视口，且测量前先滚动到工作台，因此既没有覆盖移动端，也从未验证过"不滚动时能否看到画布"。

## What Changes

- 修复 `/air-water-refraction` 的 n₁/n₂ 参数与画布不同步问题：改为由 ref 快照驱动重绘，参数变化后画布、KPI 与角度标注在同一次交互内一致更新。
- 为 `/air-water-refraction` 增加全反射的显式呈现：超过临界角时判定为全反射、隐藏折射光线、不再把折射角画在 90° 位置，并在 KPI 中给出临界角 `θc = arcsin(n₂/n₁)`。
- 修正 `/air-water-refraction` 原理卡中关于全反射的错误表述，并移除入射光线宽度上的恒等死表达式。
- 为 `/air-water-refraction` 与 `/friction-inclined-plane` 补齐演示元数据：`title` 字段与更完整的关键词。
- 将 `/friction-inclined-plane` 的默认倾角从 0° 改为跨过临界角的非零角度，使首屏即呈现分离的临界虚线与非零力矢量。
- 扩展布局验证脚本：增加移动端与平板视口，并把"不滚动时画布是否进入首屏"作为报告项而非失败项输出。

## Capabilities

### New Capabilities

- `air-water-refraction`: 空气-水界面的折射与全反射演示，覆盖参数一致性、全反射判定与临界角读数、反射透射比呈现与原理说明的正确性。

### Modified Capabilities

- `friction-inclined-plane`: 默认初始倾角要求，从"初始为 0°"改为"初始倾角须跨过临界角，使首屏呈现分离的临界虚线与非零力矢量"。
- `demo-workspace-layout`: 布局验证的视口覆盖要求，从"至少两种桌面视口"扩展为"须覆盖桌面、平板与移动端视口"，并新增首屏可达性报告项。

## Impact

- 代码：`src/demos/AirWaterRefraction.tsx`、`src/lib/physics/refraction.ts`、`src/demos/FrictionInclinedPlane.tsx`、`src/lib/demos.json`、`scripts/verify-layout.mjs`。
- 测试与校验：`npm run verify:layout` 的视口矩阵与输出项变化，`npm run build`（含 `tsc`）与 `npm run seo:check` 需通过。
- 无新增依赖，无对外 API 变更。
- 不涉及首屏元素顺序调整、首页改版、交互闭环扩展与 GA 自定义事件埋点，这些属于后续路线图范围。