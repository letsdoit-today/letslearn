# Proposal

## Why

hub 页（`/topic/mechanics/` 等）目前只有一段 intro 与成员卡片，本质是「目录页」：它承接的「初中物理力学知识点」这类章节级检索词，需要的是「考点清单 + 公式速查 + 学习顺序」，而这三样现在都没有。用户点进来只能再点一次演示，页面本身没有可读内容，收录价值被浪费。

第二个缺口更硬：化学有 5 个 topic（溶液、化学式与方程式、酸碱盐、微粒构成、金属与置换），每个 topic 下只有 1–2 个演示，全部低于 `MIN_HUB_MEMBERS = 3`，因此**化学整块没有任何章节入口**，化学演示只能靠首页与内链被发现。

## What Changes

- 新增 `src/lib/hubContent/<hub-slug>.json` 承载三块内容：`formulas`（公式速查，含 LaTeX、含义、适用条件、关联演示）、`examPoints`（考点清单，每条挂到成员演示）、`learningOrder`（学习顺序，成员 slug 有序数组）。文件可选，缺失时 hub 保持现状。
- `src/lib/hubs.ts` 读取并校验内容：`formulas`/`examPoints` 引用的 slug 必须是该 hub 成员，`learningOrder` 只能是成员子集；前者不满足使构建失败，后者不满足只告警。
- `src/components/TopicHub.tsx` 渲染「公式速查」「考点清单」「学习顺序」三个区块，并在成员卡片之后渲染「本页练习卷」聚合区（由 `paperIndex` 按成员 slug 匹配，无试卷则不渲染）。
- 新增 `src/lib/hubGroups.json` 支持跨 topic 归组：`chemistry` hub 由 5 个化学 topic 的演示并集派生，成员仍来自 `demos.json`，不引入第二份成员清单。
- hub 页 title/description 模板升级：当 hub 提供了公式速查与考点清单时，标题与描述需覆盖「知识点」「公式」两类检索词，与演示页标题区隔。
- 首批内容只做 `mechanics` 与 `chemistry` 两个 hub；光学、电磁学的 hubContent 留待后续按同一格式补充。

非目标：不改 `MIN_HUB_MEMBERS = 3`；不为生物（2 个演示）与数学（2 个演示）强行出 hub；不新增演示；不把公式表复制进演示页正文（避免与演示页正文重复）。

## Capabilities

### New Capabilities

- `topic-hub-content`: hub 页内容区块（公式速查、考点清单、学习顺序）的数据来源、引用校验与渲染契约。

### Modified Capabilities

- `topic-hub-pages`: 新增跨 topic 归组的 hub 派生规则、hub 页试卷聚合入口，以及内容区块存在时的标题与描述口径。

## Impact

- `src/lib/hubContent/mechanics.json`、`src/lib/hubContent/chemistry.json`（新增）
- `src/lib/hubGroups.json`（新增，仅 `chemistry` 一组）
- `src/lib/hubs.ts`：读取内容与归组、增加引用校验、`TopicHub` 类型扩展
- `src/components/TopicHub.tsx`：新增三个内容区块与试卷聚合区
- `src/lib/Meta.tsx` 或 `hubConfig.ts`：标题/描述模板升级（取决于实现位置）
- 派生链路：`/topic/chemistry/` 新增一条 URL，进入 `sitemap.xml`、`og-topic-chemistry.jpg` 与预渲染；`seo-push` 推送集合随之变化
- 首页章节入口新增「化学」，`grow-search-acquisition` 的「首页链接到 hub 页」约束需覆盖新 hub
- 依赖 `add-mechanics-papers` 产出的 13 卷：`mechanics` hub 的「本页练习卷」聚合区需要试卷存在才有内容