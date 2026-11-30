# Proposal

## Why

站点的物理分组已有 12 个演示，但初中电学整段为 0：串并联电路、欧姆定律、电功率、家庭电路、电生磁五条初中必考内容全部缺失，现有 2 个电磁学演示（`electromagnetic-induction`、`magnet-coil-induction`）都是高中或跨段内容，接不住初中电学入门。按 ROADMAP 第 0 节，这是初中段最大的覆盖空洞，2026-12-02 是「初中电学闭合」里程碑。

电学的教学难点在于「同一张电路图里，电流、电压、电阻、功率四个量互相牵制」：学生常把串联分流、并联分压记反，把额定功率当成实际功率，把家庭电路的火线与零线接反，把电磁铁磁性强弱只归因于电流而忽略匝数与铁芯。静态电路图无法呈现「改一个电阻，四个读数一起变」的联动，只有参数驱动 + 实时读数才能让因果关系可见。

站点已具备参数驱动型演示的完整骨架（`useSVGScene` + `ParamSlider` + `KpiBar` + `CanvasLegend` + `PrincipleCard`），五条电学内容可复用同一套骨架与语义色，边际成本低。

## What Changes

- 新增 5 个演示，`category` 全部为 `physics`：
  - `/series-parallel-circuits/`：串并联电路与电流规律
  - `/ohm-law/`：欧姆定律与伏安法测电阻
  - `/electric-power/`：电功率与焦耳定律
  - `/household-circuit/`：家庭电路与安全用电
  - `/electromagnet/`：电流的磁效应与电磁铁
- 五条统一采用参数驱动型骨架：`DemoPage` + `DemoMain` + `DemoSidebar` + `SimulationCanvas` + `KpiBar` + `CanvasLegend` + `ParamSlider` + `PrincipleCard`，不引入 `useSimulation` 与 `DemoControls`。`electric-power` 的通电时间用滑块表示累计时长，`household-circuit` 的过载/短路/漏电用场景按钮切换，都不需要连续时间轴。
- 新增电学语义色区：导线、电源、电阻/用电器、电流、电压、电功率、焦耳热、N/S 磁极，供五个演示共用。
- 在 `demos.json` / `App.tsx` / `demoIcons.tsx` 登记 5 个演示，并各配一个非兜底图标。
- 更新 `ROADMAP.md`：勾选 5 条电学条目、电磁学覆盖计数 2 → 7、覆盖总览与进行中 change 表同步。
- 不改变任何既有演示与共享组件的行为；不引入新依赖。

不在本次范围内：电路故障的定量计算（如保险丝熔断时间的微分方程）、电动机原理与发电机原理的完整模型、交流电与变压器、家庭电路布线施工规范、电磁继电器内部结构拆解、电磁铁定量磁场计算。这些属于高中或工程范畴，留待后续条目。

## Capabilities

### New Capabilities

- `series-parallel-circuits`: 串联与并联电路的电流、电压、等效电阻规律，含模式切换、电流流向、分压/分流读数与等效电阻换算。
- `ohm-law`: 欧姆定律 `I = U/R` 与伏安法测电阻，含 `U-I` 图像、定值电阻与小灯泡两类导体、多次测量与电阻计算。
- `electric-power`: 电功率 `P = UI = I²R = U²/R`、额定功率与实际功率、焦耳定律 `Q = I²Rt` 与电能表读数。
- `household-circuit`: 家庭电路组成与安全用电，含火线/零线、三孔插座、开关与保险装置、过载/短路/漏电场景与触电原因。
- `electromagnet`: 电流的磁效应与电磁铁，含奥斯特实验、右手螺旋定则、磁性强弱与电流/匝数/铁芯的关系、极性切换与应用。

### Modified Capabilities

无。五个能力均为新增；侧栏分组与 `category` 自动归类链路由 `app-shell-layout` 建立，本条只复用既有行为，不改变任何既有 requirement。

## Impact

- 新增 `src/lib/physics/circuits.ts`、`ohm.ts`、`power.ts`、`household.ts`、`electromagnet.ts`（求解与读数纯函数内核）
- 新增 `src/demos/SeriesParallelCircuits.tsx`、`OhmLaw.tsx`、`ElectricPower.tsx`、`HouseholdCircuit.tsx`、`Electromagnet.tsx`
- 修改 `src/lib/palette.ts`：新增电学语义色
- 修改 `src/lib/demos.json`、`src/App.tsx`、`src/lib/demoIcons.tsx`：登记 5 个演示
- 修改 `ROADMAP.md`：勾选条目、更新电磁学覆盖计数与进行中 change 表
- 复用既有组件与 hook：`DemoPage` / `DemoMain` / `DemoSidebar` / `SimulationCanvas` / `KpiBar` / `CanvasLegend` / `ParamSlider` / `PrincipleCard` / `useSVGScene`
- 不引入新依赖；不改动既有 16 个演示与共享组件的行为