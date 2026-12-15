# demo-page-seo Specification

## Purpose

定义演示页面向搜索引擎的检索面：标题、关键词、描述与结构化数据的派生规则，以及正文中典型例题区块的存在与预渲染要求，使页面标题与用户的真实查询（学段 + 主题 + 「怎么看 / 怎么算」）对齐，并让同一关键词只由一个页面承接。

## Requirements

### Requirement: 页面标题包含学段与检索意图

系统 SHALL 从 `src/lib/demos.json` 读取每个演示的 `title`，并读取可选的 `stage` 字段（缺省值「初中」）；页面 `title` MUST 同时包含学段词、学科或主题词与站点名。系统 MUST NOT 再产出「{name} - {学科}{主题}互动演示」这类不含学段词的兜底标题。

#### Scenario: 条目缺少 title

- **WHEN** `demos.json` 中任一演示条目没有 `title`
- **THEN** `npm run seo:check` 失败，并逐条列出缺少 `title` 的 slug

#### Scenario: title 不含与 stage 匹配的学段词

- **WHEN** 某条目的 `title` 不含与其 `stage` 对应的学段词（「初中」对应「初中」「八年级」「九年级」「中考」；「高中」对应「高中」「高一」「高二」「高三」「高考」）
- **THEN** `npm run seo:check` 失败并指出该 slug，提示补齐学段表述

#### Scenario: title 已包含站点名

- **WHEN** 某条目的 `title` 已经包含站点名
- **THEN** 渲染出的页面标题不再追加站点名后缀，不出现重复品牌

#### Scenario: stage 缺省

- **WHEN** 某条目未声明 `stage`
- **THEN** 标题与结构化数据中的学段一律按「初中」渲染

### Requirement: 关键词不得包含学科泛词且归属唯一

系统 SHALL 要求每个演示的 `keywords` 不含学科级泛词（如「物理力学」「物理光学」「物理电磁学」「初中物理力学」「初中物理电磁学」「初中化学」「初中生物」「初中数学」）；在力学簇内，MUST NOT 有两个演示同时声明同一个关键词。泛词黑名单、簇划分与关键词归属口径 MUST 由 `scripts/seo-check.js` 集中维护，不散落在各页面代码中。

#### Scenario: 命中泛词黑名单

- **WHEN** 某演示的 `keywords` 含「物理力学」「初中物理力学」等黑名单词
- **THEN** `npm run seo:check` 失败并打印该 slug 与命中的词

#### Scenario: 两个页面争同一主关键词

- **WHEN** 两个演示的 `name` 去掉括号补充说明后完全相同
- **THEN** `npm run seo:check` 失败并列出冲突的两个 slug

#### Scenario: 力学簇内关键词被重复声明

- **WHEN** 两个力学演示的 `keywords` 数组中包含同一个词（如两个页面都声明「液体压强」）
- **THEN** `npm run seo:check` 失败，打印该词与两个 slug，提示按归属表改写其中一个

#### Scenario: 跨簇关键词重复只告警

- **WHEN** 两个不同学科簇的演示声明同一个词（如两个电磁学页都声明「楞次定律」）
- **THEN** `npm run seo:check` 打印告警但不失败，因为该重复属既有内容，不在本 change 的改动范围内

#### Scenario: 替换后仍满足数量下限

- **WHEN** 移除泛词并补充学段修饰词后
- **THEN** 每个演示的 `keywords` 不少于 8 条，且正文主关键词密度仍不超过每千字 5 次

### Requirement: 描述首句承载主关键词

系统 SHALL 保证每个演示的 `description` 在前 80 个字符内出现该页主关键词，使搜索结果摘要被截断后仍包含目标词。

#### Scenario: 描述未在前 80 字出现主关键词

- **WHEN** 某演示的 `description` 前 80 字内不含主关键词
- **THEN** `npm run seo:check` 失败并指出该 slug 与当前首句

#### Scenario: 描述长度未被破坏

- **WHEN** 调整首句后重新生成页面
- **THEN** `description` 仍是一段完整的说明文字，不因把主关键词前移而截断原有信息

### Requirement: 正文提供典型例题区块

系统 SHALL 在演示页正文中提供典型例题区块，包含题干与解析；该区块 MUST 位于知识点段落之后、FAQ 之前，其文本 MUST 计入正文的中文字数统计，并 MUST 随预渲染写入静态 HTML。

#### Scenario: 例题随预渲染落地

- **WHEN** 执行 `npm run build:prerender` 后打开 `dist/{slug}/index.html`
- **THEN** 该文件包含该页例题的题干与解析文本

#### Scenario: 例题位置固定

- **WHEN** 查看任一演示页正文区
- **THEN** 典型例题区块出现在知识点段落之后、常见误区与 FAQ 之前，顺序在同一页内稳定

#### Scenario: 例题计入字数上限

- **WHEN** 加入例题后统计该页正文中文字数
- **THEN** 总字数仍不超过 1500 字，超出时压缩原有段落而不是删除例题

### Requirement: 结构化数据与页面学段一致

系统 SHALL 使 `LearningResource.educationalLevel` 由该演示的 `stage` 派生，并保持 `about` 字段同时包含学科与 topic；新增字段 MUST NOT 影响 `BreadcrumbList` 与 `FAQPage` 节点。

#### Scenario: educationalLevel 与 stage 一致

- **WHEN** 某演示声明 `stage: "初中"`
- **THEN** 其 JSON-LD 的 `educationalLevel` 为「初中」，不再出现「初中 / 高中」这类并列写法

#### Scenario: 既有节点不受影响

- **WHEN** 检查任一演示页的 JSON-LD 图
- **THEN** `BreadcrumbList`、`LearningResource`、`FAQPage` 三个节点同时存在，字段未因本 change 丢失