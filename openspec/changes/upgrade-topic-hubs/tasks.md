# Tasks

## 1. 归组数据与派生（两侧同步）

- [ ] 1.1 新增 `src/lib/hubGroups.json`，声明 `chemistry` 归组：`topicSlugs` 为 `solution`、`chemical-formula`、`acid-base-salt`、`particle-model`、`metal-replacement`。键名用 `topicSlugs`，与 `demos.json` 的 `topicSlug` 同名对齐；MUST NOT 用章节标题，因为 `mechanics` 与 `mechanics-senior` 的 `title` 同为「力学」
- [ ] 1.2 改造 `src/lib/hubs.ts`：读取 `hubGroups.json`，归组 hub 的成员取归组内各 topic 的并集，细分 topic 自身成员不足 3 时仍不出页
- [ ] 1.3 改造 `scripts/lib/hubs.js` 的 `deriveHubs()`，与前端保持同一规则，确认 `npm run sitemap` 产出 `/topic/chemistry/`
- [ ] 1.4 在 `scripts/lib/hubs.js` 增加归组校验：`hubGroups.json` 中引用的 topic 必须存在于 `topics.json`，否则抛出错误
- [ ] 1.5 确认 `/topic/chemistry/` 出现在 `public/sitemap.xml`、`prerender.js` 的路由集合与 `seo-targets.js` 的全量推送集合中

## 2. 内容数据与引用校验

- [ ] 2.1 新增 `src/lib/hubContent/mechanics.json`（`formulas`、`examPoints`、`learningOrder`），覆盖初中力学核心公式与考点，引用 slug 全部落在 `mechanics` 的 13 个成员内
- [ ] 2.2 新增 `src/lib/hubContent/mechanics-senior.json`，覆盖高中力学（临界角、v-t 图像、简谐振动）的公式与考点，引用 slug 全部落在 `mechanics-senior` 的 3 个成员内；文案与 `mechanics.json` 逐句独立，不得复用初中段表述
- [ ] 2.3 新增 `src/lib/hubContent/chemistry.json`，覆盖五个化学 topic 并集（5 个成员）的核心公式与考点
- [ ] 2.4 在 `scripts/lib/hubs.js` 增加内容校验：`formulas`/`examPoints` 引用非成员 slug 时抛错；`learningOrder` 出现非成员或重复项时告警
- [ ] 2.5 把 `src/lib/hubContent/` 与 `src/lib/hubGroups.json` 加入 `seo-targets.js` 的 `HUB_SOURCES`，确认改动触发全量推送
- [ ] 2.6 在 `scripts/lib/hubs.js` 的 `hubSourcePaths` 加入内容文件，确认 hub 页 lastmod 反映内容变更

## 3. 渲染改造

- [ ] 3.1 扩展 `TopicHub` 类型（`src/lib/hubs.ts`）：新增 `formulas`、`examPoints`、`learningOrder`、`papers` 四个字段，缺失时为空
- [ ] 3.2 在 `src/components/TopicHub.tsx` 成员卡片之后新增「公式速查」区块，用 `katex.renderToString` 渲染，解析失败降级为原始文本并告警
- [ ] 3.3 新增「考点清单」区块，每条渲染为指向关联演示的链接
- [ ] 3.4 新增「学习顺序」区块，按 `learningOrder` 数组顺序渲染为带序号的步骤，每步可点击跳转
- [ ] 3.5 新增「本页练习卷」聚合区，按成员 slug 匹配 `paperIndex`，无命中时不渲染该区块
- [ ] 3.6 内容缺失的 hub（光学、电磁学）确认只渲染 intro 与成员列表，不出现空区块标题

## 4. 标题与描述

- [ ] 4.1 有内容文件时，hub title 覆盖章节名 + 学段 + 「知识点」+「公式」，description 首句给出演示数量与三块内容
- [ ] 4.2 无内容文件时沿用既有模板，title/description 不出现「公式」字样
- [ ] 4.3 确认 `/topic/mechanics/`、`/topic/mechanics-senior/` 与对应力学演示页的 title 互不重复，两个同名 hub 的 title 也要能区分学段，不出现同一主关键词抢占

## 5. 验收

- [ ] 5.1 `npm run lint` 与 `npm run typecheck` 通过
- [ ] 5.2 `npm run sitemap` 后确认 `public/sitemap.xml` 新增 `/topic/chemistry/`，`npm run seo:check` 通过
- [ ] 5.3 `npm run og:image` 后确认产出 `public/og-topic-chemistry.jpg`，缺图时脚本报错退出
- [ ] 5.4 `npm run build:prerender` 后确认 `/topic/mechanics/`、`/topic/mechanics-senior/` 与 `/topic/chemistry/` 的静态 HTML 中包含公式的 KaTeX 渲染结果、考点清单与学习顺序文本
- [ ] 5.5 确认首页出现「化学」章节入口，点击可跳转 `/topic/chemistry/`
- [ ] 5.6 确认 `/topic/mechanics/` 的练习卷聚合区在 `add-mechanics-papers` 落地后显示 13 条入口（13 个成员全部有卷；`pendulum-oscillation` 已迁入 `mechanics-senior`，不在该 hub 成员内）；同时确认 `/topic/mechanics-senior/` 的 3 个成员均无试卷，该区块不渲染
- [ ] 5.7 `npm run verify:layout` 通过，确认 hub 页新增区块未破坏布局约束

## Workflow follow-up

- 光学与电磁学的 `hubContent` 留待后续按同一格式补充，格式以 `mechanics.json` 为准。
- 归档后回填 `ROADMAP.md` §8 中 `/topic/mechanics/` 与 `/topic/chemistry/` 的收录情况。