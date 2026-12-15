# Proposal

## Why

`split-topic-by-stage` 之后，数据层已经分出了初中与高中，但导航层完全感知不到这件事：侧栏按学科 → 章节两级展开，两个同名「力学」章节会并排出现且不带学段前缀；首页把全部演示卡片平铺成一格网格，31 条变 33 条后初中与高中混在一起；相关推荐只按章节与学科匹配，初中页会把高中页推给读者。数据分开了，读者看到的仍然是一锅。

## What Changes

- 侧栏分层：改为「学段（初中/高中）→ 学科 → 章节 → 演示」，学段是第一层分组并渲染为互斥手风琴（同时最多展开一个学段，默认展开初中，再点已展开的学段则收起）。学段不参与缩进——学科与学段分组头左对齐，缩进从学科开始。章节标签因此只取裸标题，MUST NOT 再拼「初中/高中」前缀；学段内没有成员的学科、没有成员的学段整层不渲染。
- 首页分层：章节入口与演示卡片各自按「初中」「高中」分节展示，节内维持原有排序；不引入筛选器状态。
- 相关推荐排序：同学段优先，其次同章节，最后同学科；初中演示页 MUST NOT 把高中演示排在同章节初中演示之前。
- 无章节页的分组仍可导航：成员数少于 `MIN_HUB_MEMBERS` 的章节只在侧栏与首页卡片区出现，MUST NOT 渲染指向不存在章节页的链接。
- 演示页学段可见：页面内呈现学段徽标或面包屑学段词，让读者在单页上就能判断内容学段。
- 布局校验：新增学段分节后 `npm run verify:layout` 仍须全路由通过，不因分节把画布挤出首屏。

非目标：不新增 `/junior/`、`/senior/` 之类的 URL 前缀或学段专属路由；不改章节页与演示页的正文；不改任何演示的画布与交互；不做学段筛选器或搜索框。

## Capabilities

### New Capabilities

- `stage-navigation`: 学段导航分层的契约——侧栏以学段为第一层的手风琴分组（默认展开初中、学段不占缩进）与空分组隐藏、首页按学段分节、相关推荐的同学段优先、以及无章节页分组的导航行为。

### Modified Capabilities

（无：`split-topic-by-stage` 的 `stage-taxonomy` 尚未归档，本 change 不改动其需求文本，只在其数据契约之上增加展示层规则。）

## Impact

- `src/components/Layout.tsx`：侧栏改为「学段 → 学科 → 章节 → 演示」渲染，学段为互斥手风琴（`openStage` 单值、默认初中）且不占缩进，学科与章节折叠键相互独立
- `src/components/Dashboard.tsx`：章节入口与演示卡片按学段分节
- `src/lib/relatedDemos.ts`：排序改为同学段优先
- `src/components/demo/DemoPage.tsx` 与 `src/components/TopicHub.tsx`：学段徽标与学段词展示
- `src/lib/hubConfig.ts`：章节标签去掉学段前缀派生（只返回裸标题）
- `src/lib/demos.json` 与 `src/lib/topics.json`：`acid-base-ph` 与所属章节 `acid-base-salt` 的 `stage` 由「高中」改判为「初中」，同步替换 `title` / `keywords` 的学段词与章节 `intro` 的口径
- `src/lib/site.ts`：新增 `stageOrder`，侧栏第一层与首页分节共用同一份学段顺序
- 校验链路：`scripts/lib/hubs.js` 与 `scripts/seo-check.js` 的标签消歧规则改为「同一学段同一学科下标题唯一」断言
- 依赖：本 change MUST 在 `split-topic-by-stage` 落地后实施，否则不存在两个同名章节，同名章节跨学段共存的行为也无从验证