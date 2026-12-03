# Design

## Context

项目内 30 个演示存在三种重绘范式：24 个页面用 `useCallback` + `useEffect` 响应式重绘，5 个页面用 ref 快照 + 显式传值的命令式重绘，只有 `AirWaterRefraction` 用「`useCallback` 依赖 state + 调用处传旧值」的混合写法。`useSVGScene` 仅在挂载时执行一次 setup，参数变化必须由各 demo 自行触发重绘，因此第三种写法会导致画布停在上一次渲染。

物理层 `src/lib/physics/refraction.ts` 的 `snellFresnel` 用 `Math.min(1, ...)` 截断折射角正弦，超过临界角时返回 `thetaT = 90°` 且菲涅尔公式在掠射条件下给出小于 1 的反射比，无法区分「部分反射」与「全反射」。该函数当前只被 `AirWaterRefraction` 调用。

`FrictionInclinedPlane` 的 `CONFIG.muDefault = 0.5`（临界角约 26.6°），初始倾角与重置倾角均为 0°。

`scripts/verify-layout.mjs` 的视口矩阵为三档桌面（1024/1366/1920 宽），且在 `checkRoute` 内先 `scrollToWorkspace` 再测量，因此从未测量过未滚动状态。

## Goals / Non-Goals

**Goals:**

- 让 `AirWaterRefraction` 的重绘范式与项目内已有的 5 个命令式页面一致，参数变化与画布更新在一次交互内完成。
- 在物理层表达全反射，使 UI 能区分「折射减弱」与「全反射」两种状态。
- 让 `FrictionInclinedPlane` 首屏具备非零信息密度，同时不限制用户把倾角拖到 0°。
- 让布局验证覆盖移动端与平板，并把首屏可达性变成可观测数据。

**Non-Goals:**

- 不调整原理讲解区与工作台的先后顺序（`demo-workspace-layout` 明确要求讲解区位于工作台之前，改动属于后续路线图）。
- 不为两页新增画布拖拽交互。
- 不新增 GA 自定义事件埋点。
- 不改动其余 27 个演示的重绘实现。

## Decisions

### 决策 1：用 ref 快照承载 n₁/n₂，而非把 `updateScene` 的依赖改为 state

把 `n1`/`n2` 同步写入 `paramsRef`，`updateScene` 的依赖数组置空，函数体内从 `paramsRef.current` 读取折射率。滑块回调只写 ref 与 state，再调用 `updateScene(angleDeg)`。

- 备选 A：保留 `[n1, n2]` 依赖，改为 `useEffect(() => { updateScene(angleDeg) }, [n1, n2])`。可行，但该页同时存在 `requestAnimationFrame` 动画循环，动画回调捕获的 `updateScene` 会随依赖重建而替换，与现有 `animate` 依赖链产生额外重排；且与项目内 5 个同类页面写法不一致。
- 备选 B：把折射率作为 `updateScene` 的入参显式传入。可行，但调用点分散在滑块、自动演示、重置与挂载初始化四处，容易漏传。
- 选择 ref 快照的理由：与 `ConcaveLensSim`、`FrictionInclinedPlane` 的既有写法一致，且动画循环与手动交互共享同一份参数来源，不会出现两套真值。

### 决策 2：在 `snellFresnel` 上扩展全反射字段，而非新建独立函数

`SnellResult` 增加 `criticalAngle: number | null` 与 `isTIR: boolean`。计算规则：当 `n1 > n2` 时 `criticalAngle = asin(n2/n1)`，`isTIR = thetaI >= criticalAngle`；当 `n1 <= n2` 时 `criticalAngle = null`、`isTIR = false`。`isTIR` 为真时返回 `R = 1, T = 0`。

- 备选：新增 `totalInternalReflection(n1, n2, thetaI)` 独立函数。会导致调用方需要同时调两个函数并自行合并结果，容易产生不一致。
- 选择扩展的理由：临界角与折射角由同一组输入决定，放在一次计算里天然一致；`fresnel` 保持纯函数不动，便于后续独立测试。

### 决策 3：全反射时以「隐藏 + 文字标注」表达，而非画一条 90° 的折射光

折射光线、折射角圆弧与折射角标注三者同时隐藏，画布上增加「全反射」文字标注，KPI 中折射角显示为「—」。

- 备选：把折射光画成沿界面方向。这会与「折射角 90°」的读数一起构成误导，用户难以判断是物理现象还是渲染错误。
- 选择隐藏的理由：全反射的物理含义就是没有透射光，隐藏是唯一与物理一致的可视化。

### 决策 4：入射光线宽度恒定为常量

移除 `2 + 8 * (R + T)` 表达式，改为固定宽度；反射光与折射光的视觉强度分别由 `R` 与 `T` 决定。

- 理由：菲涅尔公式满足 `R + T = 1`，该表达式恒为 10，是不产生任何视觉变化的死代码，保留会误导后续维护者以为入射光强在变化。

### 决策 5：KPI 增加临界角项，总数保持 5 项

KPI 变为入射角、折射角、临界角、反射比、透射比五项，落在 `demo-workspace-layout` 规定的 4–6 项区间内。

- 备选：把临界角放进侧栏。但临界角是判断「是否全反射」的直接依据，属于结论性读数，按既有分层规则应进 KPI。

### 决策 6：`FrictionInclinedPlane` 默认倾角取 32°

`muDefault = 0.5` 对应临界角 26.6°，取 32° 可让临界虚线与当前斜面明显分离，且下滑分力与摩擦力均为非零。

- 备选：取 26.6°（临界角本身）。此时两斜面重合，恰恰复现了原问题。
- 备选：取 45°。画面角度过大，方块与力矢量容易贴近画布边缘。

### 决策 7：验证脚本按视口类型区分导航状态

桌面视口沿用「默认 + 折叠导航」两种状态；平板与移动端视口只跑默认状态，因为折叠侧边栏是桌面专属控件。首屏可达性在 `scrollToWorkspace` 之前单独测量，只输出不参与失败判定。

- 备选：所有视口 × 两种状态全跑。30 路由 × 5 视口 × 2 状态 = 300 次页面加载，验证耗时约翻倍，而移动端折叠导航并无实际意义。

## Risks / Trade-offs

- [移动端视口下现有同屏断言可能首次暴露真实溢出] → 断言逻辑不做放宽，若出现失败则按失败处理并修布局，不在本 change 内降低标准；若确认为断言本身不适配移动端，再单独提出 change。
- [验证脚本运行时间随视口增加而上升] → 通过决策 7 把增量控制在 30 路由 × 2 个新增视口 × 1 种状态。
- [`snellFresnel` 返回值结构变化] → 仅新增字段，不修改既有字段名与语义，唯一调用方同步更新，无外部影响。
- [默认倾角变化改变用户对页面的第一印象] → 默认值只影响初始与重置状态，滑块范围与用户取值不受限制。
- [全反射状态下若用户快速拖动滑块穿越临界角] → 状态由单次计算决定，不存在跨帧残留；但需确认圆弧与文字在每次重绘时都被显式隐藏或显示，避免上一次状态的图形残留。

## Migration Plan

1. 先改物理层与 `AirWaterRefraction`，运行 `npm run build` 与 `npm run verify:layout` 确认无回归。
2. 再改 `FrictionInclinedPlane` 默认倾角与两页元数据，运行 `npm run seo:check`。
3. 最后扩展验证脚本视口矩阵，单独运行 `npm run verify:layout` 观察移动端首次结果。
4. 回滚策略：各步骤相互独立，可按文件粒度单独回滚；物理层字段为新增，回滚 UI 改动不影响其他页面。