# Tasks

## 1. 数据层与内链簇

- [x] 1.1 在 `src/lib/demos.json` 为 5 个新演示写入条目（`slug`/`name`/`category`/`path`/`title`/`stage`/`description`/`keywords`/`topic`/`cluster`），确认 `npm run seo:check` 的元数据断言通过
- [x] 1.2 为 3 个既有条目补 `cluster`，确认 `cluster` 未进入 `scripts/seo-targets.js` 的 `SEO_FIELDS`
- [x] 1.3 改造 `src/lib/relatedDemos.ts` 优先取同 `cluster` 成员、不足时回落同 `topic`，确认每个力学页的相关演示互不相同
- [x] 1.4 在 `src/lib/demoIcons.tsx` 新增 5 个图标映射，确认首页与 hub 页不出现缺图标占位
- [x] 1.5 更新 `scripts/seo-check.js` 的 `MECHANICS_CLUSTER`（加入 5 个新 slug）与 `KEYWORD_OWNERS`（按 design 的词表新增 6 组归属），确认 `npm run seo:check` 的簇内唯一断言覆盖全部 14 个力学页
- [x] 1.6 逐页核对禁用词：`force-diagram` 不得出现「受力分析」；`friction-factors` 不得出现「斜面摩擦」「临界角」；`atmospheric-pressure` 不得出现「液体压强」「深度与压强」「p=ρgh」。用临时给新页插入禁用词验证 `npm run seo:check` 会失败

## 2. 摩擦力演示（复用斜面骨架）

- [x] 2.1 新增 `src/lib/physics/friction-factors.ts` 提供压力、摩擦因数与摩擦力计算，确认 `npm run typecheck` 通过
- [x] 2.2 新增 `src/demos/FrictionFactors.tsx`：水平面拉动物体、叠加砝码、切换接触面，静摩擦到滑动摩擦的临界拉力可见，确认 `npm run verify:layout` 通过
- [x] 2.3 在 `src/App.tsx` 注册 `/friction-factors/` 路由与组件映射，确认路由可访问且画布正常渲染
- [x] 2.4 编写 `src/lib/content/friction-factors.ts`（含典型例题）并注册进 `content/index.ts`，确认 `npm run seo:check` 正文与例题断言通过

## 3. 大气压演示（复用液体压强骨架）

- [x] 3.1 新增 `src/lib/physics/atmospheric-pressure.ts` 提供托里拆利液柱高度、连通器液面与流速压强读数，确认三种场景共用一套单位
- [x] 3.2 新增 `src/demos/AtmosphericPressure.tsx`：托里拆利（水银/水、倾角）、连通器（改形状与倾斜）、流速（管径变化）三场景切换，确认 `npm run verify:layout` 通过
- [x] 3.3 注册路由与 `demoComponents` 映射，确认 `/atmospheric-pressure/` 可访问
- [x] 3.4 编写正文模块并注册，确认「用水银而不是水」与「连通器液面等高」两条结论在正文与画布中一致

## 4. 冰块融化液面演示（复用浮力骨架）

- [x] 4.1 新增 `src/lib/physics/ice-melting-level.ts` 计算融化前排开体积与融化后水体积，确认两种液体下结论与体积比较一致
- [x] 4.2 新增 `src/demos/IceMeltingLevel.tsx`：融化进度滑块、液体种类切换、沉底变体，液面高度随进度变化，确认 `npm run verify:layout` 通过
- [x] 4.3 注册路由与组件映射，确认 `/ice-melting-level/` 可访问
- [x] 4.4 编写正文模块并注册，确认正文给出的推理链与画布读数逐项对应

## 5. 柱形容器切割叠加演示（复用固体压强骨架）

- [x] 5.1 新增 `src/lib/physics/pressure-cutting.ts` 计算切割与叠加后的底面积、压力、压强与密度，确认竖直切割下压强不变
- [x] 5.2 新增 `src/demos/PressureCutting.tsx`：水平切割、竖直切割、叠加三种操作与前后对比条，确认 `npm run verify:layout` 通过
- [x] 5.3 注册路由与组件映射，确认 `/pressure-cutting/` 可访问
- [x] 5.4 编写正文模块并注册，确认「压力变小不等于压强变小」这条结论在正文中给出依据

## 6. 受力分析作图演示（从零搭建）

- [x] 6.1 新增 `src/lib/physics/force-diagram.ts` 定义力对象、合力合成与三种情形的标准力清单，确认合力计算有断言覆盖
- [x] 6.2 新增 `src/demos/ForceDiagram.tsx`：研究对象切换、逐个添加/删除力、拖动力方向、合力实时更新，确认 `npm run verify:layout` 通过
- [x] 6.3 实现三种错误画法（漏力、多力、方向画反）与正确画法的一键对照，确认切换时高亮与力清单同步
- [x] 6.4 注册路由与组件映射，确认 `/force-diagram/` 可访问
- [x] 6.5 编写正文模块并注册，确认正文包含受力分析作图步骤与 1 道典型例题

## 7. 既有演示扩展

- [x] 7.1 在 `src/demos/LeverBalance.tsx` 新增最小动力场景（方向扫描 + 施力点切换 + 力臂最长标注），确认切换到该场景时控制区只保留相关控件
- [x] 7.2 在 `src/lib/physics/pulley.ts` 把 `PulleyDevice` 扩展为可直接选择 `n = 2/3/4`，保留原有 4 个预设的映射，确认预设行为不变
- [x] 7.3 在 `src/demos/Pulley.tsx` 按所选 `n` 重绘绳路并标出承担物重的绳段，确认标注数量与 `n` 一致
- [x] 7.4 在 `src/demos/WorkEnergy.tsx` 新增斜面机械效率场景（有用功、总功、额外功、效率四项读数），确认摩擦因数为零时效率为 100%
- [x] 7.5 为 3 个既有页补写扩展后的正文段落与例题，确认 `npm run seo:check` 字数仍在 800–1500 区间

## 8. 派生链路与验收

- [x] 8.1 `npm run sitemap` 后确认 `public/sitemap.xml` 新增 5 条 URL，且 `npm run seo:check` 的推送集合与 sitemap 一致
- [x] 8.2 `npm run og:image` 后确认 5 张新 OG 图产出，缺图时脚本报错退出（首次运行在第 34 张超时中断，重跑后 43 张全部产出）
- [x] 8.3 `npm run lint` 与 `npm run typecheck` 通过（仓库未提供这两个 script，改用 `npx tsc --noEmit` 与 `npm run build:prerender` 的 tsc 步骤校验，均无错误）
- [x] 8.4 `npm run verify:layout` 全路由通过，确认 5 个新页与 3 个扩展页同屏约束均未被破坏
- [x] 8.5 `npm run build:prerender` 后抽查 2 个新页，确认画布初始态、正文与例题出现在静态 HTML 中（已抽查 5 个新页，均含 svg 画布与例题文本）
- [x] 8.6 确认 `/topic/mechanics/` 成员数从 9 变为 14，且成员列表包含 5 个新页（实测基数为 8、现为 13：proposal 的 9 是 `split-topic-by-stage` 把 `vt-graph` 划归高中力学之前的旧基数，增量仍为 5，5 个新页均在成员列表内）

## Workflow follow-up

- 归档前确认 `add-mechanics-papers` 已按本 change 新增的 `force-diagram` slug 建立题目目录。
- 上线后 4–8 周回填 `ROADMAP.md` §8 中 5 个新页的曝光/排名，作为下一批题型页的选题依据。