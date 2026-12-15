# Proposal

## Why

`stage` 字段现在只是一个标签，没有任何结构约束：31 条演示里 6 条的 `stage` 与其实际内容深度不符（`motion-graph` 含加速度与 v-t 图像、`air-water-refraction` 讲全反射临界角、`friction-inclined-plane` 讲动摩擦因数与 `tanθ=μ`、两个电磁学页讲楞次定律与法拉第定律、`acid-base-ph` 讲滴定与盐类水解，这些都标成了「初中」，而它们的内容在初中教材里并不出现）。同时 `topics.json` 的 11 个章节全部硬写 `stage: "初中"`，章节页标题直接取该字段，于是 `/topic/mechanics/` 呈现为「初中物理力学」章节却收录了一个高中单摆页——章节定位与成员学段互相矛盾。

更关键的是，`demo.topic` 存的是**中文标题字符串**，`hubs.ts`、`Meta.tsx`、`Layout.tsx`、`relatedDemos.ts`、`questions.js` 等 11 处用它做连接键。这意味着只要两个章节共用同一个显示名（例如「力学」同时服务初中与高中），侧栏分组、章节页成员、面包屑与相关推荐就会全部串到一起，且 `topicMetaByTitle` 只会返回第一个匹配。不先把连接键换成 slug，任何按学段的分层都无法实现。

## What Changes

- **BREAKING** `demos.json` 的 `topic` 字段由「章节中文标题」改为 `topicSlug`（章节 slug）；所有以 `topic` 标题做连接键的位置改为按 slug 连接，显示标题一律从 `topics.json` 派生。两个章节可以共用同一个显示名「力学」，但 slug 必须不同。
- **BREAKING** 章节拆分：新增 3 个高中章节 `mechanics-senior`、`optics-senior`、`electromagnetism-senior`，与既有 `mechanics`、`optics`、`electromagnetism`（保留原 slug 与 URL，语义收窄为初中）并存。既有章节 URL 不变，不产生重定向。
- 学段修正：`motion-graph`、`air-water-refraction`、`acid-base-ph` 三条直接改标「高中」；`friction-inclined-plane` 与 `magnet-coil-induction` 改由「拆分」承担学段（见下条）；`acid-base-salt` 章节的 `stage` 随其唯一成员改为「高中」。
- 跨学段演示拆分（各新增 1 页，原 slug 保留给初中版）：
  - `friction-inclined-plane`（初中，摩擦力方向与影响因素，画布去掉动摩擦因数与临界角读数）+ 新增 `inclined-plane-force-analysis`（高中，正交分解与 `tanθ=μ` 临界条件）。
  - `motion-graph`（初中，s-t 图像与速度，画布去掉加速度滑块与 v-t 图）+ 新增 `vt-graph`（高中，v-t 图像、加速度与面积等于位移）。
  - 两个电磁学页合并重划边界：`electromagnetic-induction`（初中，电磁感应现象与右手定则）+ `magnet-coil-induction`（高中，楞次定律与法拉第定律）。
- 关键词按学段重切：`KEYWORD_OWNERS` 中 `受力分析`、`临界角`、`tanθ=μ`、`v-t图像` 改由高中版承接，`斜面摩擦`、`s-t图像` 留在初中版；跨簇重复的 `电磁感应`/`法拉第定律`/`楞次定律` 由合并重划后各归其一，告警清零。
- 构建期断言：`topicSlug` 必须存在于 `topics.json`；`demo.stage` 必须与所属章节的 `stage` 一致；`stage` 只允许「初中」「高中」两个取值。
- 推送链路：`SEO_FIELDS` 纳入 `stage` 与 `topicSlug`，学段修正不再被静默跳过。

非目标：不做 URL 按学段分层（不引入 `/junior/`、`/senior/` 前缀）；不重写 9 个力学页的正文与 FAQ；不改动侧栏、首页与章节页的布局（由 `layer-nav-by-stage` 承担）；不新增初中或高中演示（缺口由 `add-mechanics-longtail-demos` 承担）。

## Capabilities

### New Capabilities

- `stage-taxonomy`: 学段分类的契约——章节以 slug 为唯一连接键、演示的 `stage` 必须与所属章节的 `stage` 一致、学段取值枚举，以及同一显示名可被多个学段章节复用。
- `stage-split-demos`: 跨学段演示拆分为独立页面的契约——两个学段各自的画布控件边界、两版不得共用同一画布、关键词按学段切分且互不重复、原 slug 的学段归属规则。

### Modified Capabilities

（无：`demo-page-seo` 只存在于尚未归档的 `optimize-mechanics-metadata`，本 change 不改动其需求文本，只改其归属表的实现内容，见 Impact。）

## Impact

- `src/lib/topics.json`：新增 3 个高中章节；`acid-base-salt` 的 `stage` 改为「高中」；为 3 个新章节撰写 `intro`
- `src/lib/demos.json`：31 条条目的 `topic` → `topicSlug`；6 条 `stage` 修正；`keywords` 按学段重切
- `src/lib/hubConfig.ts`、`src/lib/hubs.ts`：按 slug 连接，移除 `topicMetaByTitle` 的标题查找
- `src/lib/Meta.tsx`：兜底标题与面包屑改用章节 slug 派生；章节成员计数改按 slug
- `src/lib/relatedDemos.ts`：同章节判定改按 slug，并优先同学段
- `src/components/Layout.tsx`、`src/components/demo/DemoPage.tsx`：分组键与面包屑改按 slug
- `scripts/lib/hubs.js`、`scripts/lib/questions.js`：`deriveHubs` 按 slug 匹配；试卷的 `topic` 改为从 `topics.json` 派生显示名
- `scripts/seo-check.js`：`MECHANICS_CLUSTER` 扩入两个新力学 slug 与高中章节成员；`KEYWORD_OWNERS` 按学段重切；新增 3 项学段一致性断言
- `scripts/seo-targets.js`：`SEO_FIELDS` 纳入 `stage` 与 `topicSlug`
- `src/demos/`：新增 `InclinedPlaneForceAnalysis.tsx` 与 `VtGraph.tsx`；简化 `FrictionInclinedPlane.tsx` 与 `MotionGraph.tsx` 的画布
- `src/lib/content/`：新增 2 个正文模块（各含 `example` 与 5 条 FAQ），修改 4 个既有模块的学段表述
- `src/App.tsx`、`src/lib/demoIcons.tsx`：注册 2 条新路由与图标
- 派生链路：`public/sitemap.xml` 由 37 条增至 39 条（2 个新演示页），OG 图新增 2 张；章节页数量由 3 个增至 4 个（`mechanics-senior` 恰好 3 个成员，`optics-senior` 与 `electromagnetism-senior` 各 1 个成员，不产出章节页）
- 依赖本 change 的既有 change：`add-mechanics-longtail-demos` 的 Impact 需按拆分后的成员数改写；`add-mechanics-papers` 的 13 卷应按「初中力学」口径出题；`upgrade-topic-hubs` 的 `hubContent/mechanics.json` 需拆成初中与高中两份