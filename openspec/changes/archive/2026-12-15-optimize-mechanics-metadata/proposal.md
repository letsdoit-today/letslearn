# Proposal

## Why

9 个力学演示页里 8 个仍在用不含学段词的兜底标题（`{name} - 物理力学互动演示`），页面标题与用户真实查询（「初中物理压强怎么看」「浮力怎么算」）不对齐；`keywords` 里混着「物理力学」这类无学段泛词，无法承接学段修饰词；正文只有讲解没有例题，「计算题 / 例题 / 解析」这条最贴近刷题意图的长尾完全没有承接内容。

这些改动只涉及数据与渲染，不依赖任何新的搜索数据即可落地，改完当天就能在线上验证，是当前投入产出比最高的一批动作。

## What Changes

- `demos.json` 每条补 `title`（含学段 + 学科主题 + 检索意图）与可选 `stage`（缺省「初中」）；`Meta.tsx` 的兜底模板改为含学段，缺 `title` 或 `title` 不含学段词时 `npm run seo:check` 报错。
- 关键词去泛词：移除「物理力学」「物理光学」「物理电磁学」「初中物理力学」「初中物理电磁学」「初中化学」「初中生物」「初中数学」等学科级泛词，替换为「八年级下册物理」「中考物理复习」等学段修饰词；同一主关键词不得由两个页面承接。
- 关键词归属唯一：在力学簇内，同一个关键词不得被两个演示同时声明。把「压力/压强/浮力/摩擦/受力」这几组同源词的归属写进 `scripts/seo-check.js` 的归属表，由构建期断言拦截，而不是靠写页面的人记得住。

- `description` 前 80 字内必须出现该页主关键词，保证百度摘要截断后仍含目标词。
- `DemoContent` 新增 `example`（题干 + 解析），渲染为正文内「典型例题」区块，随预渲染进入静态 HTML；正文中文总字数仍受 800–1500 约束。
- `LearningResource.educationalLevel` 由 `stage` 派生，不再硬编码「初中 / 高中」。
- 力学 9 页各补 1 道典型例题，FAQ 从 3 条扩到 5 条，且只加该页独有的问答。

非目标：不新增页面；不写「公式大全」类文章页；不改动任何演示的画布与交互逻辑。

## Capabilities

### New Capabilities

- `demo-page-seo`: 演示页检索面的契约——标题、关键词、描述与结构化数据的派生规则，以及正文中典型例题区块的存在、位置与预渲染要求。

### Modified Capabilities

（无：本 change 不改变任何已归档 capability 的需求。`content-depth` 目前只存在于尚未归档的 `grow-search-acquisition` delta 中，例题字段与该 delta 的正文长度约束需要在归档时对齐，见 Impact。）

## Impact

- `src/lib/demos.json`：31 条条目的 `title` / `stage` / `keywords` / `description`
- `src/lib/Meta.tsx`：兜底标题模板、`educationalLevel`、`seoCache` 的派生输入
- `src/lib/content/index.ts` 与 `src/lib/content/*.ts`：`DemoContent` 增加 `example` 字段，31 个正文模块需要同步补齐该字段
- `src/components/demo/DemoContent.tsx`：新增例题区块渲染
- `scripts/seo-check.js`：新增标题学段、泛词黑名单、主关键词唯一性、力学簇内关键词归属唯一、描述首句五项校验
- 推送链路：`demos.json` 与 `Meta.tsx` 变动会让 `npm run seo:push` 退化为全量推送，与既有 `search-index-submission` 约定一致
- 文档：`ROADMAP.md` 的页面清单与「24 条无 title」缺口需要按实际结果更新