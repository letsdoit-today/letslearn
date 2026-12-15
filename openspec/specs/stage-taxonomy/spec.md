# stage-taxonomy Specification

## Purpose

定义站点学段分类的契约：章节以 slug 为唯一连接键，演示的 `stage` 必须与其所属章节一致，学段取值受枚举约束，从而让「初中」「高中」成为可被构建期校验的结构事实，而不是一个无人核对的自述标签。

## Requirements

### Requirement: 章节以 slug 为唯一连接键

系统 SHALL 让 `src/lib/demos.json` 的每条演示通过 `topicSlug` 指向 `src/lib/topics.json` 中的一个章节，并 MUST NOT 以章节的中文标题作为连接键。任何需要「该演示属于哪个章节」的位置（章节成员聚合、面包屑、侧栏分组、相关推荐、试卷归属、兜底标题模板）MUST 通过 slug 解析章节，显示标题 MUST 从 `topics.json` 的 `title` 派生。

#### Scenario: 两个章节共用同一显示名

- **WHEN** `topics.json` 中存在两个章节的 `title` 都是「力学」，而 `slug` 分别为 `mechanics` 与 `mechanics-senior`
- **THEN** 声明 `topicSlug: "mechanics-senior"` 的演示只计入 `mechanics-senior` 的成员，不因显示名相同而落入 `mechanics`

#### Scenario: topicSlug 指向不存在的章节

- **WHEN** 某演示的 `topicSlug` 在 `topics.json` 中找不到同 slug 的章节
- **THEN** `npm run seo:check` 失败并打印该演示的 slug 与其 `topicSlug`

#### Scenario: 演示缺少 topicSlug

- **WHEN** 某演示条目没有 `topicSlug`
- **THEN** `npm run seo:check` 失败并指出该 slug，提示补齐章节归属

#### Scenario: 显示标题由章节派生

- **WHEN** 某演示没有显式 `title`，需要按兜底模板生成页面标题
- **THEN** 兜底标题中的章节部分取自其 `topicSlug` 对应章节的 `title`，而不是取自演示条目自身存储的任何标题字符串

### Requirement: 演示学段必须与所属章节一致

系统 SHALL 保证每条演示的 `stage` 与其 `topicSlug` 所指向章节的 `stage` 完全相同。`stage` 的取值 MUST 限定为「初中」与「高中」两个枚举值，MUST NOT 出现并列写法或空值。

#### Scenario: 学段不一致

- **WHEN** 某演示声明 `stage: "高中"`，而其 `topicSlug` 指向的章节 `stage` 为「初中」
- **THEN** `npm run seo:check` 失败，同时打印该演示的 slug、其学段与章节学段

#### Scenario: 学段取值非法

- **WHEN** 某演示的 `stage` 为空、缺失，或取值不属于「初中」「高中」
- **THEN** `npm run seo:check` 失败并打印该 slug 与非法取值

#### Scenario: 章节学段随唯一成员修正

- **WHEN** 一个章节只有 1 个成员，而该成员的学段判定为「高中」
- **THEN** 该章节的 `stage` 直接改为「高中」，章节不拆分；拆分只用于成员学段混杂的章节

#### Scenario: 单一学段的章节不拆分

- **WHEN** 一个章节的全部成员学段相同
- **THEN** 该章节 MUST NOT 被拆成两个学段章节，其 slug 与 URL 保持不变

### Requirement: 拆分不改变既有章节 URL

系统 SHALL 在拆分学段时保留既有章节的 slug 与页面路径，只新增学段后缀章节；MUST NOT 因拆分把既有章节页改到新路径。既有章节拆分后的语义收窄为初中，其成员列表 MUST 只包含初中演示。

#### Scenario: 既有章节页路径不变

- **WHEN** `mechanics` 章节被拆分出 `mechanics-senior`
- **THEN** `/topic/mechanics/` 仍然存在且可访问，其成员列表不再包含任何高中演示

#### Scenario: 拆分后仍满足章节页最小成员数

- **WHEN** 拆分产出的新章节成员数少于 `MIN_HUB_MEMBERS`
- **THEN** 该章节不产出章节页，也不进入 sitemap，但仍在侧栏中作为分组存在

#### Scenario: 演示页数量随拆分变化

- **WHEN** 一个演示被拆成初中版与高中版两个页面
- **THEN** sitemap 中的演示页条数增加 1，且两个页面的 `canonical` 各自指向自身路径