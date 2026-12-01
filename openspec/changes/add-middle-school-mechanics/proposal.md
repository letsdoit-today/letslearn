# Proposal

## Why

站点的物理分组已有 17 个演示，但初中力学仍缺五条主线：压强（固体 / 液体）、浮力与阿基米德原理、功和机械能、滑轮组与机械效率、机械运动与速度图像。现有力学演示只有 `falling-ball`（沾到浮力一角）、`friction-inclined-plane`（斜面摩擦）与 `lever-balance`（杠杆），接不住初中力学的计算与图像部分。按 ROADMAP 第 0 节，2026-12-04 是「初中力学闭合」里程碑，这是电学闭合之后的第二个初中大段。

力学的教学难点在于「公式与图像的双向翻译」：学生能背 `p = F/S`、`F浮 = ρ液 g V排`、`W = Fs`、`η = W有/W总`、`v = s/t`，却说不清「增大受力面积为什么减小压强」「漂浮时浮力为什么等于重力」「滑轮组为什么要数绳子段数」「s-t 图像斜率代表什么」。静态示意图无法呈现「改一个参数，受力、读数、图像一起变」的联动，只有参数驱动 + 实时读数 + 图像同步才能让因果关系可见。

站点已具备参数驱动型演示的完整骨架（`useSVGScene` + `ParamSlider` + `KpiBar` + `CanvasLegend` + `PrincipleCard`），五条力学内容可复用同一套骨架与语义色，边际成本低。

## What Changes

- 新增 5 个演示，`category` 全部为 `physics`、`topic` 全部为 `力学`：
  - `/pressure/`：压强（固体 / 液体）
  - `/buoyancy/`：浮力与阿基米德原理
  - `/work-energy/`：功和机械能
  - `/pulley/`：滑轮组与机械效率
  - `/motion-graph/`：机械运动与速度图像
- 五条统一采用参数驱动型骨架：`DemoPage` + `DemoMain` + `DemoSidebar` + `SimulationCanvas` + `KpiBar` + `CanvasLegend` + `ParamSlider` + `PrincipleCard`，不引入 `useSimulation` 与 `DemoControls`。`motion-graph` 的时间由滑块给出而不是自动播放，保证「参数是唯一状态源」，截图与预渲染稳定。
- 新增力学语义色区：推力/拉力、动能、重力势能、内能、绳与滑轮、液体填充，供五个演示共用；重力、支持力、摩擦力、浮力、绳张力沿用 `palette` 既有键。
- 在 `demos.json` / `App.tsx` / `demoIcons.tsx` 登记 5 个演示，并各配一个非兜底图标。
- 更新 `ROADMAP.md`：勾选 2.1 节五条力学条目、力学覆盖计数 4 → 9、覆盖总览与进行中 change 表同步。
- 不改变任何既有演示与共享组件的行为；不引入新依赖。

不在本次范围内：流体压强与伯努利方程、表面张力、浮力稳定性与浮心、功的微分定义与变力做功、机械振动与简谐运动、复杂滑轮组的摩擦建模、相对运动与伽利略变换、匀变速运动的微积分推导。这些属于高中或竞赛范畴，留待后续条目。

## Capabilities

### New Capabilities

- `pressure`: 固体压强 `p = F/S` 与液体压强 `p = ρgh`，含受力面积对压强的影响、同一深度各方向压强相等、液体压强随深度线性增大与容器形状无关。
- `buoyancy`: 浮力与阿基米德原理 `F浮 = ρ液 g V排`，含排开液体重、称重法测浮力、漂浮/悬浮/下沉三种状态与浮沉条件。
- `work-energy`: 做功两要素与 `W = Fs`、功率 `P = W/t`、动能与重力势能的影响因素、机械能守恒与摩擦生热导致的机械能损失。
- `pulley`: 定滑轮、动滑轮与滑轮组的省力规律，含绳段数 n、`F = (G + G动)/n`、`s = nh`、有用功/总功/机械效率 `η`。
- `motion-graph`: 匀速与变速直线运动，含 `v = s/t`、s-t 图像与 v-t 图像的斜率与面积含义、`s = v0 t + ½ a t²` 与 `v = v0 + a t`。

### Modified Capabilities

无。五个能力均为新增；`demo-workspace-layout`、`demo-canvas-legend`、`app-shell-layout` 只被复用，本条不改变任何既有 requirement。

## Impact

- 新增 `src/lib/physics/pressure.ts`、`buoyancy.ts`、`workEnergy.ts`、`pulley.ts`、`motionGraph.ts`（求解与读数纯函数内核）
- 新增 `src/demos/Pressure.tsx`、`Buoyancy.tsx`、`WorkEnergy.tsx`、`Pulley.tsx`、`MotionGraph.tsx`
- 修改 `src/lib/palette.ts`：新增力学语义色
- 修改 `src/lib/demos.json`、`src/App.tsx`、`src/lib/demoIcons.tsx`：登记 5 个演示
- 修改 `ROADMAP.md`：勾选条目、更新力学覆盖计数与进行中 change 表
- 复用既有组件与 hook：`DemoPage` / `DemoMain` / `DemoSidebar` / `SimulationCanvas` / `KpiBar` / `CanvasLegend` / `ParamSlider` / `PrincipleCard` / `useSVGScene`
- 不引入新依赖；不改动既有 17 个演示与共享组件的行为