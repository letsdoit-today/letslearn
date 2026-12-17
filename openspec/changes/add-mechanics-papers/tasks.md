# Tasks

> 前置条件已满足：`add-mechanics-longtail-demos` 已归档（2026-12-16），`force-diagram` 等 5 个新演示的正文与考点已在库；`mechanics` 现有 13 个初中成员，可直接开工。

## 1. 校验与渲染改造（先改代码，后写题）

- [ ] 1.1 在 `scripts/lib/questions.js` 的 `collectPapers` 增加单卷题量上限校验（>12 报错），确认既有两卷与 5 题下限校验不冲突
- [ ] 1.2 增加题型矩阵校验（每卷 `type` 种类 ≥3，否则报错），确认基线两卷仍通过
- [ ] 1.3 增加组内难度非递减校验（同 `type` 组内 `difficulty` 必须非递减，组内 ≤2 题只告警），确认报错信息能指出具体文件
- [ ] 1.4 增加 `PAPER_EXCLUDED_SLUGS = ['pendulum-oscillation']` 校验（该演示已迁入 `mechanics-senior`，属高中），用临时创建该目录验证会失败并提示学段超出初中
- [ ] 1.5 在 `src/components/paper/PaperPage.tsx` 卷首渲染「返回对应演示」入口（取该卷 `demoSlug` 集合去重），确认打印视图不含该入口
- [ ] 1.6 `npm run questions` 与 `npm run build` 在无新题情况下通过，确认改造未破坏既有链路

## 2. 第一批：斜面摩擦 / 压强 / 浮力

- [ ] 2.1 画 `public/figures/friction-inclined-plane/` 装置图（斜面、物体、受力分解），确认 SVG 在 A4 打印下清晰
- [ ] 2.2 写 `src/questions/friction-inclined-plane/` 6 题（3 单选 + 1 填空 + 1 计算 + 1 判断），组内难度非递减，含 1 道临界角计算
- [ ] 2.3 写该卷 `intro.md`（范围说明 + 考点清单 + 演示引导），确认考点清单每条都有对应题
- [ ] 2.4 画 `public/figures/pressure/` 装置图（柱体、受力面积对比、容器），写 6 题覆盖固体压强与液体压强，含 1 道 `p=ρgh` 计算
- [ ] 2.5 画 `public/figures/buoyancy/` 装置图（称重法、漂浮与悬浮），写 6 题覆盖阿基米德原理与浮沉条件，含 1 道称重法计算
- [ ] 2.6 跑 `npm run questions`，确认三卷各 ≥5 题、题型 ≥3 种、无图形缺失报错

## 3. 第二批：杠杆 / 滑轮 / 功与机械能

- [ ] 3.1 画 `public/figures/lever-balance/` 图（力臂垂距、三类杠杆、最小动力方向），写 6 题含 1 道平衡条件计算与 1 道最小动力判断
- [ ] 3.2 画 `public/figures/pulley/` 图（定滑轮、动滑轮、n=2/3/4 绕法），写 6 题含 1 道 `F=(G+G动)/n` 计算与 1 道机械效率计算
- [ ] 3.3 画 `public/figures/work-energy/` 图（水平推功、斜面下滑、斜面效率），写 6 题含 1 道功率计算与 1 道斜面机械效率计算
- [ ] 3.4 为三卷各写 `intro.md`，确认考点清单与卷内题目一一对应
- [ ] 3.5 跑 `npm run questions` 与 `npm run build`，确认三卷产物与 PDF 生成正常

## 4. 第三批：速度图像 / 球体落入液体

- [ ] 4.1 画 `public/figures/motion-graph/` 图（s-t 与 v-t 图像、斜率与面积标注），写 6 题含图像读斜率与读面积各 1 题
- [ ] 4.2 画 `public/figures/falling-ball/` 图（球体入液、受力变化、速度曲线），写 6 题只考初中可用部分（浮力与浮沉、二力平衡、速度变化定性）
- [ ] 4.3 为两卷各写 `intro.md`，确认无超出初中范围的知识点
- [ ] 4.4 跑 `npm run questions`，确认两卷成卷且 Jaccard 与既有 6 卷均 ≤0.5

## 5. 第四批：新增 5 个演示的卷

- [ ] 5.1 画 `public/figures/force-diagram/` 图（三种情形的标准受力图与三种错误画法），写 6 题含 1 道合力计算与 1 道作图判断
- [ ] 5.2 画 `public/figures/friction-factors/` 图（水平面拉动、叠加砝码、三种接触面），写 6 题含 1 道 `f=μN` 计算与 1 道静摩擦临界判断
- [ ] 5.3 画 `public/figures/ice-melting-level/` 图（冰块漂浮与沉底两种情形），写 6 题含 1 道排开体积计算与 1 道液面升降判断
- [ ] 5.4 画 `public/figures/atmospheric-pressure/` 图（托里拆利装置、连通器、管径变化），写 6 题含 1 道水银柱高度计算与 1 道连通器判断
- [ ] 5.5 画 `public/figures/pressure-cutting/` 图（水平切割、竖直切割、叠加三种前后对比），写 6 题含 1 道切割后压强计算与 1 道叠加压强比
- [ ] 5.6 为五卷各写 `intro.md`，确认考点清单与对应演示页正文的判据一致
- [ ] 5.7 跑 `npm run questions`，确认 13 卷全部成卷，且新 5 卷与既有 8 卷的 Jaccard 均 ≤0.5

## 6. 全量验收

- [ ] 6.1 逐卷人工核对「卷内考点不重复」，核对结果记入本节（每卷一条记录）
- [ ] 6.2 `npm run lint` 与 `npm run typecheck` 通过
- [ ] 6.3 `npm run sitemap` 后确认 `public/sitemap.xml` 新增 13 条 `/papers/<slug>/`
- [ ] 6.4 `npm run build` 后确认 13 份 `dist/papers/<slug>.pdf` 产出，抽查 2 份确认卷首考点清单与图形都在 PDF 中
- [ ] 6.5 抽查 3 个力学演示页（含 1 个新演示），确认「本知识点练习」入口出现，题目数量与 PDF 链接正确
- [ ] 6.6 抽查 1 份试卷页，确认「返回对应演示」入口可点击且打印视图不含该入口
- [ ] 6.7 `npm run verify:layout` 通过，确认新增入口未破坏演示页同屏约束
- [ ] 6.8 确认 `pendulum-oscillation` 演示页不展示练习入口，`src/questions/` 下无该目录

## Workflow follow-up

- 归档后把 13 卷题量记录到 `ROADMAP.md`，作为后续补卷与题型扩展的基线。
- `pendulum-oscillation` 的学段已由 `split-topic-by-stage` 定为高中并迁入 `mechanics-senior`；高中力学卷（含 `inclined-plane-force-analysis`、`vt-graph`）作为独立 change 另行规划，不在本轮范围。