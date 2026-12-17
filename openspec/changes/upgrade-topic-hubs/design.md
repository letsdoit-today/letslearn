# Design

## Context

hub 派生目前有**两份实现**，读同一份数据但各写一遍规则：

- `src/lib/hubs.ts`（前端）：`topicMetas` + `Demos.filter(topic === title)`，过滤 `members.length >= MIN_HUB_MEMBERS`。
- `scripts/lib/hubs.js`（Node）：同样逻辑，供 `gen-sitemap.js`、`gen-og-image.js`、`prerender.js`、`seo-targets.js` 使用。

`MIN_HUB_MEMBERS = 3` 在两处各写一遍常量，注释里已注明「与另一侧保持一致」。

`TopicHub.tsx` 目前只渲染 breadcrumb、h1、intro 段落与成员卡片；`paperIndex` 已经在 `src/lib/questions.ts` 里可用，但 hub 页没有使用。

当前成员分布（`demos.json` 实测）：`mechanics` 13 个（初中）、`mechanics-senior` 3 个（高中）、`optics` 5 个、`electromagnetism` 6 个；化学 5 个 topic 各 1 个，合计 5 个成员，全部低于门槛。两个力学章节的 `title` 同为「力学」，只有 `slug` 与 `stage` 能区分。

## Goals / Non-Goals

**Goals:**

- hub 页从「目录页」变成「章节页」：有公式、有考点、有学习顺序、有练习入口。
- 化学从「无章节入口」变成「有一个 hub 页」，且不改变演示页自身的 topic 归属。
- 新增校验全部在 Node 脚本侧完成，能真正让构建失败。

**Non-Goals:**

- 不合并 `src/lib/hubs.ts` 与 `scripts/lib/hubs.js` 为生成产物（改动面过大，见决策 1）。
- 不改 `MIN_HUB_MEMBERS`，不为生物/数学凑成员。
- 不把公式表复制进演示页正文。

## Decisions

### 1. 保留双实现，但把规则收进 JSON，校验只放脚本侧

备选方案是把 hub 派生挪到 `src/generated/hubs.json`（像题库那样生成），前端只消费产物。否决理由：生成产物无法携带 React 图标组件，前端仍要按 slug 回填 `Demo` 对象；`App.tsx`、`Dashboard`、`hubs.ts` 都要改，收益只是消除一处「十行过滤逻辑」的重复，代价明显更大。

采用方案：规则收敛到数据——`hubGroups.json` 只声明「哪些 topic 归入哪个 hub」，`hubContent/<slug>.json` 只声明内容；两侧实现都退化为「读 JSON → 按 topic 过滤 → 拼装」，各自不超过二十行。校验（引用合法性、重复项）只在 `scripts/lib/hubs.js` 侧做，构建期 `gen-sitemap.js` 调用即失败；前端侧不做失败校验，非法引用在渲染时被过滤掉。风险是前端会静默跳过坏数据，但坏数据过不了构建，不会上线。

### 2. 归组用 `hubGroups.json`，不改 `demos.json` 的 `topicSlug`

`demo.topicSlug` 同时被 `Meta.tsx` 用来派生演示页标题与描述（「{name} - {subject}{topic}互动演示」，`topic` 显示名由 `topics.json` 按 slug 派生），也用于相关演示与搜索推送。把 5 个化学 topic 统一改成 `chemistry` 会让演示页标题失去细分考点词（如「溶解度曲线」页的标题里「溶液」这个 topic 词消失），属于自损。

因此归组只作用于 hub 聚合层：`hubGroups.json` 里 `chemistry` 声明 `topicSlugs: ["solution", "chemical-formula", "acid-base-salt", "particle-model", "metal-replacement"]`，hub 成员 = 这些 topic 下演示的并集。细分 topic 自身成员 < 3 时仍不出页，不会与归组 hub 重复。

归组键 MUST 用 `topicSlug` 而非 `title`：`mechanics` 与 `mechanics-senior` 的 `title` 都是「力学」，按标题归组会让两个学段章节撞进同一组；`demos.json` 里演示归属本来就用 `topicSlug`，键名对齐后两侧实现可以直接 `filter(demo.topicSlug === topicSlug)`。

### 3. 内容文件按 hub slug 命名，字段可选

`src/lib/hubContent/mechanics.json`、`mechanics-senior.json`、`chemistry.json`。文件名即 hub slug，读取时按 `hub.slug` 拼路径，不按 `title`。两个力学文件必须各写一份：`mechanics` 讲受力分析 → 压强浮力 → 功与机械能，`mechanics-senior` 讲正交分解与临界角 → v-t 图像 → 简谐振动，公式与考点集合几乎不重叠。三个字段全部可选，缺失即跳过对应区块。这样光学、电磁学可以后续增量补内容，不需要动代码。

字段形状：

```
formulas: [{ tex, label, note, demos: [slug] }]
examPoints: [{ title, demos: [slug] }]
learningOrder: [slug]
```

`note` 承载「含义 + 适用条件」，一段写完，避免两个字段语义重叠。

### 4. 公式渲染用 katex 的 renderToString，不引入 react-katex

`katex` 已在依赖里（`^0.16.47`），`main.tsx` 已全局引入 `katex/dist/katex.min.css`。用 `renderToString(tex, { throwOnError: false, displayMode: false })` 得到 HTML 字符串，通过 `dangerouslySetInnerHTML` 渲染；解析失败时降级为原始文本并告警。不装 `react-katex`（未在依赖中，且功能上无必要）。

预渲染链路会把渲染后的 HTML 固化进 `dist/topic/<slug>/index.html`，无需客户端脚本即可看到公式。

### 5. 试卷聚合直接读 `paperIndex`，不新增清单

`paperIndex` 已由题库编译产出。hub 页按 `members.map(slug)` 匹配 `paperIndex.papers`，命中的条目渲染卷名、题量与链接；一个都没命中就不渲染区块。这样 `add-mechanics-papers` 上线后，`mechanics` hub 的练习区块自动出现 13 条（13 个成员全部有卷），而 `mechanics-senior` 的 3 个高中成员没有试卷，区块保持不渲染——这不需要在 hub 侧维护任何试卷清单，也不需要为「哪些成员该有卷」加白名单。

### 6. 标题/描述按「是否有内容区块」分支

有内容文件：title 形如「初中物理力学知识点与公式速查：13 个互动演示 | 站名」，description 首句给「13 个互动演示 + 公式速查 + 考点清单 + 学习顺序」。无内容文件：沿用既有模板，不出现「公式」字样，避免与演示页争抢同一批词。

理由：hub 页要承接的是「力学知识点/力学公式」这类章节大词，演示页承接装置词；两者标题必须能一眼区分，否则互相稀释。

「13 个互动演示」中的数量 MUST 由 `members.length` 派生，不写死在模板里，否则 `add-mechanics-papers` 之外任何新增演示都会让标题立即过期。

## Risks / Trade-offs

- **双实现漂移。** 缓解：规则全部收进 JSON，两侧只剩过滤逻辑；`hubGroups.json` 与 `hubContent/` 加入 `seo-targets.js` 的 `HUB_SOURCES`，任何改动都会触发全量推送，避免「改了数据但线上没更新」。
- **化学 hub 与 5 个化学演示页的关键词边界。** 缓解：hub 只承接章节词（「初中化学知识点」），不在 hub 标题里堆具体装置名；成员卡片继续用演示名。
- **公式表与演示页正文重复导致内容雷同。** 缓解：hub 公式条目只写「公式 + 含义 + 适用条件」一行，不写推导与例题；推导留在演示页正文。
- **两个「力学」hub 内容互抄。** 缓解：`mechanics.json` 与 `mechanics-senior.json` 分属两个成员集合，引用校验会拦住跨段引用；文案层面要求逐句独立，验收时对照两页确认无整段重复。
- **力学 hub 内容区块使页面变长，可能影响首屏。** 缓解：公式速查与考点清单放在 intro 之后、成员卡片之前？—— 不采用。顺序改为「intro → 成员卡片 → 公式速查 → 考点清单 → 学习顺序 → 练习卷」，让首屏仍是成员入口，长内容在后。
- **`chemistry` hub 上线后首页章节入口数量变化。** 缓解：`Dashboard` 由 hubs 派生，无需改代码；验收时确认首页出现「化学」入口且链接可达。