# content-depth Specification

## Purpose

为每个演示页提供可被搜索引擎收录的原创正文：知识点讲解、典型例题、常见误区与 FAQ，并随预渲染进入静态 HTML，使页面从「只有交互画布」升级为「有可索引内容」的资产。

## Requirements

### Requirement: 每个演示页提供可索引正文

系统 SHALL 在演示页工作台之外提供一块正文区，承载知识点讲解、典型例题与常见误区，且该正文 MUST 随预渲染写入 `dist/{slug}/index.html` 的静态 HTML 中。

#### Scenario: 预渲染产物包含正文

- **WHEN** 执行 `npm run build:prerender` 后打开 `dist/{slug}/index.html`
- **THEN** 该文件包含该演示的讲解正文文本，而非只有空容器或脚本

#### Scenario: 正文长度下限

- **WHEN** 统计任一演示页正文区的中文字符数
- **THEN** 该数值不少于 800 字且不超过 1500 字，超出上限说明混入了与本节无关的内容

#### Scenario: 正文与画布职责分离

- **WHEN** 用户查看演示页正文区
- **THEN** 正文区位于工作台之外，不占用画布、控制区与 KPI 条的同屏高度

### Requirement: 正文输出 FAQ 结构化数据

系统 SHALL 为每个演示页输出 `FAQPage` 类型的 JSON-LD，且该结构化数据 MUST 与既有的 `LearningResource` 同时存在，不得互相替换。

#### Scenario: FAQPage 存在

- **WHEN** 检查任一演示页预渲染 HTML 中的 `application/ld+json`
- **THEN** 存在一个 `@type` 为 `FAQPage` 的节点，其 `mainEntity` 至少包含 3 个问答对

#### Scenario: 两类结构化数据并存

- **WHEN** 检查任一演示页的 JSON-LD 图
- **THEN** `LearningResource` 与 `FAQPage` 两个节点同时存在，且 `LearningResource` 的字段不因新增 FAQ 而丢失

#### Scenario: FAQ 与正文一致

- **WHEN** 对比 `FAQPage` 中的问句与正文 FAQ 区块的标题
- **THEN** 两者逐条一致，不存在只在结构化数据里出现的问答

### Requirement: 正文内容不堆砌关键词

系统 SHALL 要求正文以解释性内容为主，单个关键词在同页正文中的出现频次 MUST NOT 超过每千字 5 次。

#### Scenario: 关键词密度检查

- **WHEN** 统计任一演示页正文中该页主关键词的出现次数
- **THEN** 每千字出现次数不超过 5 次

#### Scenario: 跨页重复段落

- **WHEN** 对比任意两个演示页的正文段落
- **THEN** 不存在整段逐字重复的内容，同主题页之间只允许共享结构化的小标题名称