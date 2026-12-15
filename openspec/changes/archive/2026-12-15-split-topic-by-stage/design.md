# Design

## Context

学段的现状与约束见 proposal.md 的 Why。设计上必须先处理的事实：`demo.topic` 存的是章节中文标题，被 11 处代码当作连接键；`MIN_HUB_MEMBERS = 3` 在 `src/lib/hubConfig.ts` 与 `scripts/lib/hubs.js` 两侧硬编码；`seo-check.js` 已有 `MECHANICS_CLUSTER` 与 `KEYWORD_OWNERS` 两张常量表在约束力学关键词；`src/questions/` 目前只有 `air-water-refraction` 与 `convex-lens` 两个目录，力学尚无题目源，因此拆分不会产生试卷迁移成本。

`upgrade-topic-hubs`（0/26）与 `add-mechanics-papers`（0/36）、`add-mechanics-longtail-demos`（0/38）都未开始实施，它们的 spec 假设「力学只有一个章节」，本 change 落地后需要同步修订，见 Risks。

## Goals / Non-Goals

**Goals:**

- 把「学段」从自述标签变成有结构约束的事实：章节与演示两侧的学段必须一致，且连接键稳定到可以容纳同名章节。
- 在不改既有章节 URL 的前提下，让初中与高中的内容在数据层彻底分开。
- 让 6 条学段错标的演示各自落到正确学段，其中 2 条通过拆页解决，2 条通过合并重划解决，3 条直接改标。

**Non-Goals:**

- 不做 URL 前缀分层，不引入 `/junior/`、`/senior/` 这类新路径体系。
- 不改侧栏、首页、章节页的布局结构（由 `layer-nav-by-stage` 承担），本 change 只保证数据与连接键正确。
- 不为新增的高中小章节补演示以凑够 `MIN_HUB_MEMBERS`。

## Decisions

### 1. `topic` 改名为 `topicSlug`，删除而不是并存

`demos.json` 的 `topic` 字段直接改名为 `topicSlug`，值为章节 slug，不保留旧的标题字段。

备选是「保留 `topic` 作显示名 + 新增 `topicSlug`」，被否决：两个字段表达同一归属，任何一次只改一个就会产生「演示说自己在力学，但 slug 指向高中力学」的静默漂移，而这类漂移不会报错，只会让侧栏与章节页慢慢错位。单一事实源（slug）+ 渲染期派生显示名，是唯一能靠断言守住的形态。

代价是 11 处连接点要同步改。这是本 change 的第一块地基，可以独立提交、独立验收（行为零变化，仅字段改名 + 连接方式改变）。

### 2. 混杂章节拆分，单一学段章节只改 stage

拆分只用于「同一章节内成员学段不一致」的情况：

| 章节 | 现状 | 动作 | 结果 |
| --- | --- | --- | --- |
| `mechanics` | 9 成员，含 1 个高中 | 拆出 `mechanics-senior` | `mechanics` 初中 8，`mechanics-senior` 高中 3 |
| `optics` | 6 成员，`air-water-refraction` 应为高中 | 拆出 `optics-senior` | `optics` 初中 5，`optics-senior` 高中 1 |
| `electromagnetism` | 7 成员，`magnet-coil-induction` 应为高中 | 拆出 `electromagnetism-senior` | `electromagnetism` 初中 6，`electromagnetism-senior` 高中 1 |
| `acid-base-salt` | 1 成员，应为高中 | 只改 `stage` | 高中 1 |
| 其余 7 个章节 | 全初中 | 不动 | 不变 |

备选是「所有章节一律带学段后缀重命名」，被否决：那会把 3 个已在 sitemap 中的章节页 URL 全部改掉，需要重定向，收益为零。

### 3. 拆分页面的实现：原组件留给初中版，高中版复制后保留定量判据

两个拆分演示的现有画布本身就含高中内容（`MotionGraph.tsx` 有加速度滑块与 v-t 图，`FrictionInclinedPlane.tsx` 有动摩擦因数与临界角），所以不是「给高中版加东西」，而是「给初中版减东西」。

做法：先复制现有组件为高中版（`VtGraph.tsx`、`InclinedPlaneForceAnalysis.tsx`，仅改 `SLUG` 常量），再把原组件按初中口径删减。

备选是「两版共用同一画布组件、靠参数区分」，被否决：两版差异不是参数而是结构（有无 v-t 图、有无加速度滑块），共用组件必然要在内部加一堆条件分支，而且像素级相同的画布会让两个页面在搜索引擎眼里是重复内容。

`src/lib/physics/motionGraph.ts` 与斜面相关的计算模块保持共用——共用纯计算函数没有重复内容问题，且能避免两版物理公式漂移。

### 4. 关键词按学段重切，并让新页面进入簇内校验

`KEYWORD_OWNERS` 的争议词按学段改指：

| 词 | 改指到 | 依据 |
| --- | --- | --- |
| `受力分析` | `inclined-plane-force-analysis` | 正交分解是高中内容 |
| `临界角` | `inclined-plane-force-analysis` | 初中不涉及 μ 定量 |
| `tanθ=μ` | `inclined-plane-force-analysis` | 同上 |
| `v-t图像` | `vt-graph` | 加速度与面积等于位移属高中 |
| `斜面摩擦` | `friction-inclined-plane`（不变） | 初中摩擦力方向与影响因素 |
| `s-t图像` | `motion-graph`（不变） | 初中只考路程-时间 |

`MECHANICS_CLUSTER` 追加 `inclined-plane-force-analysis` 与 `vt-graph`，同时把 `pendulum-oscillation` 已登记的位置保持不变。新页面若不登记，就落在簇内唯一性断言的盲区——这正是现有设计里已经承认的腐化风险，本 change 通过「登记 + 归属词必填」两条断言把它压到最低。

### 5. 电磁学两页合并重划，不做二次拆分

`electromagnetic-induction` 与 `magnet-coil-induction` 都在讲楞次定律，且共用 `电磁感应`/`法拉第定律`/`楞次定律` 三个词。对它们各自做初中/高中拆分，等于把重复从 2 份变成 4 份。

做法：`electromagnetic-induction` 收窄为初中（电磁感应现象、右手定则、感应电流方向、发电机），`magnet-coil-induction` 改为高中（楞次定律、法拉第定律、磁通量、感应电动势）。页面总数不变，三条跨簇告警清零。

备选是「删掉其中一个页面」，被否决：两页的画布不同（一个是磁体插入线圈，一个是线圈在磁场中转动），删掉会损失一个装置演示。

### 6. 断言写进 `seo-check.js`，与既有元数据断言同源

新增三项断言：`topicSlug` 存在且能在 `topics.json` 命中、`stage` 取值属枚举、`demo.stage === topic.stage`。放在 `auditDemoMetadata` 内部，与既有的 title/关键词/描述断言共用一次遍历，避免新增第二套遍历逻辑。

`SEO_FIELDS` 纳入 `stage` 与 `topicSlug`：否则一次「只改学段」的提交不会触发推送，线上结构化数据会停留在旧学段。

### 7. 章节页数量按 `MIN_HUB_MEMBERS` 自然收敛，不特殊处理

拆分后：`mechanics` 8、`optics` 5、`electromagnetism` 6、`mechanics-senior` 3，四个章节产出页面；`optics-senior` 1、`electromagnetism-senior` 1、`acid-base-salt` 1 不产出页面。不引入「高中章节一律产出页面」的特例。

备选是「给高中章节降低门槛到 1」，被否决：1 个成员的章节页没有任何聚合价值，只会产出一张指向单个演示的薄页，与站点既有的薄内容规避策略冲突。

## Risks / Trade-offs

- **`mechanics-senior` 恰好 3 个成员，零余量。** 任何一次删页或改判都会让高中力学章节页消失。缓解：在 `ROADMAP.md` 记录该章节处于门槛线上，后续新增高中力学演示时优先补给它。
- **两个高中小章节（`optics-senior`、`electromagnetism-senior`）只有 1 个成员，会在侧栏有分组但没有章节页。** 缓解：这是 `MIN_HUB_MEMBERS` 的预期行为，`layer-nav-by-stage` 的分组渲染必须允许「无 hub 的分组」只渲染成员、不渲染章节入口。
- **`topic` → `topicSlug` 改名会影响 `seo-targets.js` 的 `SEO_FIELDS` 与 `scripts/lib/questions.js` 的 `paper.topic`。** 缓解：改名与连接方式改造作为第一个提交，单独跑 `npm run seo:check` 与 `npm run build:prerender` 验收，确认 39 页产物与改名前一致后再进入学段修正。
- **`add-mechanics-longtail-demos` 的边界与本 change 冲突。** 该 change 计划新增 `force-diagram`（受力分析作图）并写明「`force-diagram` 不碰『受力分析』」，理由是当时 `受力分析` 已归 `friction-inclined-plane`；本 change 把 `受力分析` 改归 `inclined-plane-force-analysis` 后，`force-diagram` 与该词的关系需要重新确定。缓解：本 change 不修改那个 change，但要在 `ROADMAP.md` 记一条待办，`add-mechanics-longtail-demos` 实施前必须先修订其关键词边界。
- **`add-mechanics-papers` 的 13 卷按「初中力学」口径出题。** 本 change 把力学成员拆成初中 8 + 高中 3，13 卷的口径需要重述。缓解：该 change 尚未实施，本 change 在 `ROADMAP.md` 记录「出卷前须按拆分后的章节确认口径」。
- **`upgrade-topic-hubs` 的 `hubContent/mechanics.json` 假设力学只有一个章节。** 缓解：同上，记录待办，实施前拆成初中与高中两份内容。
- **拆分会让 2 个页面同时改标题与学段，短期排名可能波动。** 缓解：`ROADMAP.md` §8 的基线仍未填，本 change 前先记录一次 GSC 曝光/点击快照，改后 2–4 周对比。
- **合并重划会改写 `electromagnetic-induction` 与 `magnet-coil-induction` 的正文与 FAQ。** 两页都已有正文模块，改写必须保持 800–1500 字与 FAQ ≥3，且两页之间不能出现逐字相同的问答。缓解：改写后跑 `npm run seo:check` 的既有断言即可覆盖。

## Migration Plan

1. 字段改名与连接方式改造（`topic` → `topicSlug`，11 处连接点），验证产物与改名前一致。
2. `topics.json` 新增 3 个高中章节、修正 `acid-base-salt` 的学段，同步迁移既有成员到新 `topicSlug`。
3. 拆分 2 个演示页面（先复制为高中版，再简化原组件），补正文、例题、FAQ、图标、路由。
4. 合并重划 2 个电磁学页面。
5. 关键词重切与 `MECHANICS_CLUSTER`、`KEYWORD_OWNERS` 更新。
6. 新增 3 项断言与 `SEO_FIELDS` 更新，跑全量验收。

回滚策略：全部改动集中在数据文件与组件文件，按上述 6 步分 6 个提交；任一步失败可单独 revert，不涉及数据迁移或外部服务。