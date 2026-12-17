# Spec Delta

## Purpose

补齐章节聚合页的三处缺口：允许把成员数不足的细分 topic 归组为一个章节 hub（化学）、在 hub 页聚合该章节已有的练习卷、以及在 hub 提供了公式与考点内容时让标题与描述反映这两类检索词。成员仍由 `demos.json` 派生，不引入第二份成员清单。

## ADDED Requirements

### Requirement: 跨 topic 归组的 hub

系统 SHALL 支持通过 `src/lib/hubGroups.json` 把多个细分 topic 归组为一个章节 hub；归组 MUST 以 `topicSlug` 标识，MUST NOT 使用章节标题（`mechanics` 与 `mechanics-senior` 的 `title` 同为「力学」，按标题归组会撞车）。该 hub 的成员 MUST 是归组内各 topic 下演示的并集，且 MUST 由 `demos.json` 的 `topicSlug` 字段派生，MUST NOT 维护成员清单。

#### Scenario: 化学归组产出 hub

- **WHEN** `hubGroups.json` 中 `chemistry` 归组的 `topicSlugs` 为 `solution`、`chemical-formula`、`acid-base-salt`、`particle-model`、`metal-replacement`
- **THEN** `/topic/chemistry/` 产出，成员为这五个 topic 下全部演示的并集

#### Scenario: 同名章节不被归组

- **WHEN** `mechanics` 与 `mechanics-senior` 的 `title` 同为「力学」且分属不同学段
- **THEN** 两者各自按 `topicSlug` 派生成员，不因标题相同而被并入同一 hub

#### Scenario: 归组成员随演示变动

- **WHEN** 在 `demos.json` 新增一条 `topicSlug` 属于该归组的演示
- **THEN** 该演示自动出现在对应 hub 页，无需修改 `hubGroups.json`

#### Scenario: 归组后成员不足

- **WHEN** 归组内演示总数少于 3
- **THEN** 不产出该 hub 页，也不写入 sitemap

#### Scenario: 细分 topic 不再单独出页

- **WHEN** 某 topic 已归入某个 hub 且其自身成员数少于 3
- **THEN** 系统不为该 topic 单独产出 hub 页，避免同一批演示出现两个章节入口

### Requirement: hub 页聚合本章节练习卷

hub 页 SHALL 在成员列表之后展示该章节的练习卷入口，条目来自 `paperIndex` 中 slug 属于该 hub 成员的试卷，每条 MUST 显示卷名、题目数量与试卷页链接；当该章节没有任何成卷试卷时 MUST NOT 渲染该区块。

#### Scenario: 有试卷时展示

- **WHEN** `mechanics` hub 的 13 个成员全部存在试卷
- **THEN** 该 hub 展示 13 条练习卷入口，每条含卷名、题量与链接

#### Scenario: 无试卷时不展示

- **WHEN** 某 hub 的成员都没有成卷试卷（如 `mechanics-senior` 的 3 个高中成员）
- **THEN** 该 hub 不渲染练习卷区块，也不出现空标题

#### Scenario: 试卷链接可跳转

- **WHEN** 用户点击某条练习卷入口
- **THEN** 跳转到 `/papers/<slug>/`，路径与 `paperIndex` 中的 `path` 逐字一致

### Requirement: 内容区块存在时的标题与描述口径

当 hub 提供了公式速查与考点清单内容时，其 title SHALL 同时覆盖章节名、学段与「知识点」「公式」两类检索词；description MUST 在首句说明该章节的演示数量与内容区块，且 MUST NOT 以单个演示名为主体。

#### Scenario: 有力学内容区块

- **WHEN** 力学 hub 提供公式速查与考点清单
- **THEN** title 同时包含「初中物理力学」「知识点」与「公式」表述，description 首句给出演示数量与「公式速查、考点清单、学习顺序」三块内容

#### Scenario: 无内容区块

- **WHEN** 某 hub 没有内容文件
- **THEN** title 与 description 沿用既有的章节级口径，不出现「公式」字样