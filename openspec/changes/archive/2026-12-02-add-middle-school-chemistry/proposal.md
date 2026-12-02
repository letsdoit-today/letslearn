# Proposal

## Why

站点的化学分组只有 1 个演示（`solubility-curve` 溶解度曲线与饱和溶液），初中化学的核心考点仍缺四条主线：化学方程式配平与质量守恒、酸碱中和与 pH 曲线、分子原子模型与化学变化的微观本质、金属活动性顺序。`solubility-curve` 只覆盖「溶液」这一主题，接不住「化学式与方程式」「酸碱盐」「物质的微粒构成」「金属与置换反应」这四块初中化学的主干内容。按 ROADMAP 第 0 节，2026-12-09 是「初中化学闭合」里程碑，四条由 change `add-middle-school-chemistry` 一次性补齐。

初中化学的教学难点在于「宏观现象与微观粒子、化学式与方程式之间的双向翻译」：学生能背「质量守恒」却说不清「为什么配平后原子个数不变」，能背「pH < 7 显酸性」却说不清「中和反应中 pH 为什么会先缓后陡地跃变」，能背「金属活动性顺序」却说不清「为什么铜不能置换出锌」。静态示意图无法呈现「改一个条件，天平、曲线、粒子、现象一起变」的联动，只有参数驱动 + 实时读数 + 图像同步才能让因果关系可见。

站点已具备参数驱动型演示的完整骨架（`useSVGScene` + `ParamSlider` + `KpiBar` + `CanvasLegend` + `PrincipleCard`），且 `solubility-curve` 已验证「坐标曲线 + 状态点 + 容器内视图」的曲线式骨架可用于化学。四条内容中，`acid-base-ph` 可直接复用该曲线式骨架，其余三条各需一套轻量新骨架，边际成本可控。

## What Changes

- 新增 4 个演示，`category` 全部为 `chemistry`：
  - `/balancing-equations/`：化学方程式配平与质量守恒（`topic`: 化学式与方程式）
  - `/acid-base-ph/`：酸碱中和与 pH 曲线（`topic`: 酸碱盐）
  - `/particle-model/`：分子原子模型与化学变化的微观本质（`topic`: 微粒构成）
  - `/metal-activity/`：金属活动性顺序（`topic`: 金属与置换）
- 四条统一采用参数驱动型骨架：`DemoPage` + `DemoMain` + `DemoSidebar` + `SimulationCanvas` + `KpiBar` + `CanvasLegend` + `ParamSlider` + `PrincipleCard`，不引入 `useSimulation` 与 `DemoControls`，保证「参数是唯一状态源」，截图与预渲染稳定。
- `acid-base-ph` 复用 `solubility-curve` 的曲线式骨架（坐标图 + 状态点 + 容器内视图），`balancing-equations` 采用「天平 + 元素原子计数」骨架，`particle-model` 采用「粒子重组动画」骨架（由参数直接给出初末粒子布局，不依赖连续时间轴），`metal-activity` 采用「活动性顺序表 + 金属入盐溶液」判定骨架。
- 新增化学语义色扩展：元素/原子、分子、反应物与生成物、pH 酸碱色带、金属活动性等级，供四个演示共用；溶液、晶体、曲线沿用 `palette` 既有化学键。
- 在 `demos.json` / `App.tsx` / `demoIcons.tsx` 登记 4 个演示，并各配一个非兜底图标。
- 更新 `ROADMAP.md`：勾选 3.2 节四条化学条目、化学覆盖计数 1 → 5、覆盖总览与进行中 change 表同步。
- 不改变任何既有演示与共享组件的行为；不引入新依赖。

不在本次范围内：氧化还原反应的电子转移定量、离子方程式书写、盐类水解与缓冲溶液、化学平衡移动（勒夏特列原理）、电化学（原电池/电解）、有机物结构与同分异构、元素周期律。这些属于高中范畴，留待后续条目。

## Capabilities

### New Capabilities

- `balancing-equations`: 化学方程式配平与质量守恒定律，含配平前后各元素原子个数守恒、系数调整、天平读数与「配平不等于随便加系数」的约束。
- `acid-base-ph`: 酸碱中和反应与 pH，含 pH 随加入碱/酸体积变化的滴定曲线、恰好中和点、pH 试纸比色与溶液酸碱性强弱判定。
- `particle-model`: 分子、原子模型与化学变化的微观本质，含物理变化与化学变化的粒子层面差异、化学反应中原子重新组合而种类与数目不变。
- `metal-activity`: 金属活动性顺序与置换反应，含顺序表、金属与盐溶液/稀酸能否反应、反应现象与化学方程式判定。

### Modified Capabilities

无。四个能力均为新增；`app-shell-layout`、`demo-workspace-layout`、`demo-canvas-legend` 只被复用，本条不改变任何既有 requirement。

## Impact

- 新增 `src/lib/chem/balancing.ts`、`acidBase.ts`、`particle.ts`、`metalActivity.ts`（求解与读数纯函数内核）
- 新增 `src/demos/BalancingEquations.tsx`、`AcidBasePh.tsx`、`ParticleModel.tsx`、`MetalActivity.tsx`
- 修改 `src/lib/palette.ts`：新增化学语义色（原子/分子/酸碱色带/活动性等级）
- 修改 `src/lib/demos.json`、`src/App.tsx`、`src/lib/demoIcons.tsx`：登记 4 个演示
- 修改 `ROADMAP.md`：勾选条目、更新化学覆盖计数与进行中 change 表
- 复用既有组件与 hook：`DemoPage` / `DemoMain` / `DemoSidebar` / `SimulationCanvas` / `KpiBar` / `CanvasLegend` / `ParamSlider` / `PrincipleCard` / `useSVGScene`
- 复用派生资源脚本：`gen-sitemap.js`、`gen-og-image.js`、`verify-layout.mjs` 自动纳入新路由
- 不引入新依赖；不改动既有 26 个演示与共享组件的行为