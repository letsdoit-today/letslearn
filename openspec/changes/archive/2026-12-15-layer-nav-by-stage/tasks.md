# Tasks

> 修订记录：侧栏方案在实施中从「保持两级 + 章节标签带学段前缀」改为「学段作为第一层 + 章节标签取裸标题」。
> 原 1.x、2.x 的完成记录保留在「计划偏差」中，下面按新方案重写。

## 1. 章节标签

- [x] 1.1 删除 `src/lib/hubConfig.ts` 的学段前缀派生（`ambiguousTitles`、`topicLabel`、`topicLabelBySlug`），章节标签只返回裸标题
      → `topicTitleBySlug(slug)` 直接返回 `topicMetaBySlug(slug)?.title`；同名章节的区分改由侧栏「学段 → 学科 → 章节」分层承担，不再依赖标签拼接。
- [x] 1.2 校验层改为「同一学段同一学科下标题唯一」断言，并新增 stage 取值覆盖断言
      → `scripts/lib/hubs.js` 用 `findTopicLabelConflicts(topics)` 替换 `deriveTopicLabel`，作用域为 `${stage}:${category}`；`scripts/seo-check.js` 的 `checkTopicLabels()` 改为 3 组固定输入（同学段同学科同名 → 1 条冲突、跨学段同名 → 0 条、同学段不同学科同名 → 0 条）+ 真实 `topics.json` 无冲突 + 14 个章节的 `stage` 均落在 `初中/高中`。`npm run seo:check` 输出「章节标签冲突用例通过（3 组输入）」「topics.json 中 14 个章节在同一学段同一学科下标题唯一」。

## 2. 侧栏分层

- [x] 2.1 在 `src/lib/site.ts` 新增 `stageOrder = ['初中', '高中']`，经 `src/lib/Meta.tsx` 导出，侧栏与首页共用
      → 新增常量并加入 `Meta.tsx` 的 re-export；`Dashboard.tsx` 删掉本地 `STAGES`，`Layout.tsx` 直接 `import { stageOrder } from '@/lib/site'`。新增学段时只改一处，避免两个组件各写一份常量后漏掉某个学段。
- [x] 2.2 在 `src/components/Layout.tsx` 新增 `buildStageGroups()`，实现「按学段分组 → 学段内按学科分组 → 学科内按章节分组」，并过滤空学科与空学段
      → 返回 `StageGroup[]`（`stage` / `subjects` / `total`）；每个 `StageSubject` 带 `items` 与 `topics`。高中只有物理 5 条，数学、化学、生物整层消失（`acid-base-ph` 改判为初中后高中化学归零，见 2.10）。
- [x] 2.3 折叠状态拆成「学段互斥 + 学科/章节独立」：`openStage`（单个学段名）、`collapsedSubjects`（`${stage}:${category}`）、`collapsedTopics`（`${stage}:${category}:${topicSlug}`）
      → 学段层由 `collapsedStages: string[]` 改为 `openStage: string`，默认 `stageOrder[0]`（初中）；`toggleStage` 改为互斥——点已展开的学段则收起，否则切换过去。学科与章节仍各有折叠数组，共用 `toggleCollapsed(list, key)`。同名的初中力学与高中力学折叠键不同，互不影响。
- [x] 2.4 替换侧栏渲染循环为「学段 → 学科 → 章节 → 演示」，学段层不参与缩进，单成员章节不渲染章节头
      → 原 `groupedMenu` 渲染块整体替换；学段按钮显示演示总数、学科按钮显示学科内演示数、章节按钮显示章节内演示数；`subject.topics.length === 1` 时跳过章节按钮直接列演示。学段容器去掉 `ml-4` / `border-l` / `pl-2`，缩进只从学科层开始，避免三层缩进把演示名挤窄。
- [x] 2.5 自动展开逻辑改为展开所在学段、学科、章节
      → 进入演示页时 `setOpenStage(demo.stage)` 并展开对应学科与章节，保证当前位置可见；其余分支保持用户上次状态。
- [x] 2.6 确认未达 `MIN_HUB_MEMBERS` 的章节（`optics-senior`、`electromagnetism-senior`、`acid-base-salt`）只渲染为分组标题、不是链接
      → 侧栏章节标签一直是折叠按钮（`Button` + `toggleTopic`），不是 `Link`；本次未新增任何指向 hub 的链接，无死链。
- [x] 2.10 把 `acid-base-ph` 与其章节 `acid-base-salt` 的 `stage` 从「高中」改判为「初中」，同步改 `title` 与 `keywords` 的学段前缀、章节 `intro` 口径
      → `seo:check` 的两条断言（演示 stage 与所属章节一致、title 含匹配学段词）要求三处同步改；`intro` 从「高中化学的定量酸碱反应」改为初中口径（去掉盐类水解）。改判后高中化学归零。

## 3. 首页分层

- [x] 3.1 修改 `src/components/Dashboard.tsx` 的章节入口区为「初中」「高中」两个小节，各小节只列本学段章节页卡片，确认 `mechanics-senior` 出现在高中节且两个 1 成员章节不出现
      → 章节入口改为 `stageSections(hubs)` 渲染：初中 3 个（`mechanics`、`optics`、`electromagnetism`）、高中 1 个（`mechanics-senior`）；`hubs` 仍由 `MIN_HUB_MEMBERS` 过滤，`optics-senior` 与 `electromagnetism-senior` 不出现。
- [x] 3.2 修改演示卡片区为「初中」「高中」两个小节，各小节只列本学段演示，确认高中节列出 9 张卡片、初中节列出 24 张卡片
      → 演示区改为按 `demo.stage` 分节：实际为初中 28 张、高中 5 张（原任务按 24 / 9 估算，偏差见「计划偏差」；`acid-base-ph` 改判为初中后由 27 / 6 变为 28 / 5），节内沿用 `demos.json` 原始顺序。
- [x] 3.3 确认只有 1 个演示的学段（若存在）仍渲染为一个分节，不隐藏
      → `stageSections` 只过滤空节（`items.length > 0`），1 条也渲染；当前两节分别是 28 与 5 条。

## 4. 相关推荐

- [x] 4.1 修改 `src/lib/relatedDemos.ts` 的匹配顺序为「同学段同章节 → 同学段同学科 → 同章节跨学段 → 同学科跨学段」，确认高中演示页的推荐前三位均为高中演示
      → 四段分层实现为 `tiers` 数组后 `flat().slice(0, count)`；高中页（如 `vt-graph`）前三推荐均为高中演示，凑不满时才落到跨学段段位。
- [x] 4.2 确认初中演示页的推荐中同章节初中演示排在所有高中演示之前
      → 前两段都是同学段，跨学段段位整体压后，因此同章节初中演示必然排在任何高中演示之前。
- [x] 4.3 连续两次渲染同一页面，确认相关推荐顺序完全一致
      → 每段内部沿用 `demos.json` 的原始顺序（`filter` 稳定），四段顺序固定，同一 slug 的推荐序列可重复。

## 5. 学段标识

- [x] 5.1 在 `src/components/demo/DemoPage.tsx` 标题行加学段徽标，取值为该页 `stage`，确认高中页显示「高中」且不出现「初中」
      → 标题行 `h1` 后新增 `data-demo-stage` 徽标，取值 `current.stage`（来自 `demos.json`）；仓库没有 `ui/badge.tsx`，故复用「原理讲解」按钮的胶囊样式与主题色，未新增容器、不占额外行高。
- [x] 5.2 确认 `src/components/TopicHub.tsx` 的章节页标题仍为「学段 + 学科 + 章节」，且 4 个章节页的学段词与所属章节 `stage` 一致
      → `TopicHub` 标题仍是 `${hub.stage}${hub.categoryLabel}${hub.topic}`，本次未改；4 个有页章节为初中力学/初中光学/初中电磁学/高中力学，学段词与 `topics.json` 的 `stage` 一致（由 6.2 的 stage 一致性断言背书）。


## 6. 验收

- [x] 6.1 `npx tsc --noEmit` 通过
      → 无输出、退出码 0。
- [x] 6.2 `npm run seo:check` 全绿，跨簇告警 0 条
      → 全量断言通过，含本 change 改写的 3 项：章节标签冲突用例（3 组输入）、14 个章节在同一学段同一学科下标题唯一、14 个章节的 `stage` 均落在侧栏第一层覆盖的 `初中/高中`。跨簇告警仍有 2 条：`函数图像`（`quadratic-function-graph` / `linear-function-graph`）、`化学方程式`（`balancing-equations` / `metal-activity`）。这两条由既有内容产生，与学段拆分无关，本 change 不改动它们的关键词，**未能达到「跨簇告警 0 条」**，偏差记入 Workflow follow-up。
- [x] 6.3 `npm run verify:layout` 全路由通过，确认侧栏与学段徽标未把画布挤出首屏
      → 33 条演示路由 × 5 档视口（含 1366/1920 的折叠导航）全部通过，输出「✅ 布局校验通过」。首屏可达性读数：移动端 390x844 与平板 768x1024 的画布顶边距为 212px、桌面 1366/1920 为 116px，画布均完整进入首屏；学段层不参与缩进后，缩进仍是学科 → 章节 → 演示三级，未造成画布挤压。
- [x] 6.4 `npm run build:prerender` 后抽查演示页与章节页，确认分节与学段徽标写入静态 HTML 且 `<title>` 未变化
      → 抽查 `vt-graph`、`motion-graph`、`inclined-plane-force-analysis` 三页：`<title>` 与拆分后的标题逐字一致，静态 HTML 中 `data-demo-stage` 徽标分别为「高中」「初中」「高中」。抽查 `topic/mechanics`、`topic/mechanics-senior`：`<title>` 未变化（8 个 / 3 个演示）。首页静态 HTML 中章节入口与演示区均为「初中」「高中」两节，节内计数分别为 3 / 1 个章节与 28 / 5 个演示。
- [x] 6.5 `npm run sitemap` 确认条数仍为 39，本 change 不新增 URL
      → 实际条数为 **40**（与 `split-topic-by-stage` 验收后的条数相同），本 change 确实未新增 URL。原任务写的 39 是拆分前的估算值，已在 `ROADMAP.md` §2.7 记录为计划偏差。
- [x] 6.6 在 `ROADMAP.md` 记录高中分节在首页的内容量落差与后续补内容方向
      → 在 §2.7 后新增「首页学段分节的内容量落差」小节，记录实际落差为 28 : 5（而非 proposal/design 里估的 24 : 9；`acid-base-ph` 改判前为 27 : 6），并列出补内容方向。
- [x] 6.7 从预渲染的 `dist/index.html` 抽出 `<nav>` 文本，确认侧栏顺序为「首页 → 初中 → 学科 → 章节 → 演示」，且「高中」默认收起
      → 实际读出：`首页 | 初中 28 | 数学 2 | 物理 19 | 力学 8 / 光学 5 / 电磁学 6 | 化学 5 | 生物 2 | 高中 5`（「高中」只渲染分组头与计数，子树默认收起）。学段是手风琴分组头、不占缩进，学科是缩进起点，章节标题均无学段前缀，高中下没有数学、化学、生物分支。

## 计划偏差

- **侧栏方案两次调整（本次主要偏差）**：1.x / 2.x 最初按「保持两级 + 章节标签跨学段同名时加学段前缀」实现完毕并通过校验，随后按产品口径改为「学段作为第一层、章节标签取裸标题」，最后再把学段层定为「互斥手风琴 + 不参与缩进」。被替换掉的实现是：`hubConfig.ts` 的 `ambiguousTitles` + `topicLabel` + `topicLabelBySlug`、`scripts/lib/hubs.js` 的同规则副本 `deriveTopicLabel`、`seo-check.js` 里对应的 3 组展示名用例、侧栏的 `expandedGroups` 单层折叠状态，以及三层折叠中的 `collapsedStages: string[]`。反向论证记录在 design.md 决策 1：标签前缀把学段信息压进章节名，读者要先读前缀才知道学段，且同一学科下初高中章节仍是并排兄弟，学段没有成为可折叠的组织维度；手风琴与缩进收束的理由见 ROADMAP §2.9。
- **首页演示分节的学段比例**：tasks 3.2 与 design 的风险条目按「初中 24 / 高中 9」估算，实际为「初中 28 / 高中 5」。高中条目只有 5 条：`inclined-plane-force-analysis`、`pendulum-oscillation`、`vt-graph`、`air-water-refraction`、`magnet-coil-induction`。估算偏差的主因 `acid-base-ph` 已按 2.10 改判为「初中」，落差比预估更大，已在 `ROADMAP.md` §2.8 记录。
- **sitemap 条数**：任务写 39，实际 40，原因同 `split-topic-by-stage` 的偏差记录（`mechanics-senior` 达到 3 成员门槛后产出了 hub 页）。
- **跨簇告警未清零**：见 6.2，两条告警属既有内容议题，留给 `linear-function-graph` 与化学相关 change 处理。

## Workflow follow-up

- 本 change 依赖 `split-topic-by-stage` 已落地；若前者未归档，本 change 的验收项 2.1、3.1、4.1 无法成立。
- 归档前确认 `verify:layout` 在移动端断点下同样通过。（已通过：390x844 与 768x1024 两档均全路由通过）
- 遗留：`npm run seo:check` 的 2 条跨簇重复关键词告警（`函数图像`、`化学方程式`）尚未清零，需在对应内容 change 中处理；`acid-base-ph` 的学段登记已在 2.10 改判为「初中」，该遗留项关闭。