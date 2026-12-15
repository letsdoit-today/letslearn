# topic-paper-pages Specification

## Purpose

定义按知识点自动成卷的试卷网页版：试卷集合由题目归属派生而非手写清单，一道题可归属多个知识点，页面展示题干与折叠答案，并提供指向打印产物的入口。

## Requirements

### Requirement: 试卷集合由题目归属派生

试卷 SHALL 由题目 `demos` 字段分组派生：某个 slug 构成一份试卷，当且仅当至少一道题的 `demos` 包含该 slug。系统 MUST NOT 维护独立的试卷清单文件。

#### Scenario: 新增题目使试卷出现

- **WHEN** 某 slug 目录下新增第一道有效题目
- **THEN** 该 slug 的试卷页、打印路由与 PDF 一并出现在构建产物中

#### Scenario: 移除最后一题

- **WHEN** 某 slug 的最后一道题被移除
- **THEN** 该 slug 的试卷页、打印路由与 PDF 均不再出现在构建产物中，且该 slug 的 URL 从 sitemap 中移除

### Requirement: 一道题可归属多个知识点

同一道题 SHALL 可出现在多份试卷页中，其题号 MUST 在各卷内按本卷题目顺序重新编号，MUST NOT 沿用源文件中的序号。

#### Scenario: 共享题目在各自卷内独立编号

- **WHEN** 某题同时属于 `convex-lens` 与 `air-water-refraction` 两卷，在源文件中为 `q03`
- **THEN** 在 `convex-lens` 卷中按该卷顺序编号，在 `air-water-refraction` 卷中亦按该卷顺序编号，两者互不影响

#### Scenario: 单题归属数量上限

- **WHEN** 某题 `demos` 长度超过 3
- **THEN** 构建产生警告，提示该题会在过多学习路径中重复出现，但不阻断构建

### Requirement: 试卷网页版展示答案与解析

试卷网页版 SHALL 在每道题下方提供可折叠的答案与解析，默认折叠；答案与解析 MUST 取自同一份题目数据，MUST NOT 由试卷页另行维护。

#### Scenario: 展开一道题的答案

- **WHEN** 用户在试卷网页版点击某题的「查看答案」
- **THEN** 展开显示该题答案与解析，且解析中的公式已为静态 HTML

#### Scenario: 打印视图不含答案

- **WHEN** 同一道题在打印视图中渲染
- **THEN** 不渲染答案与解析，仅渲染题干、选项与书写区

### Requirement: 演示页提供指向试卷的反向入口

每个演示页 SHALL 在其关联内容区域展示该知识点试卷的入口，包含题目数量与 PDF 下载链接；当该知识点题量低于成卷门槛时 MUST NOT 展示该入口。

#### Scenario: 演示页有对应试卷

- **WHEN** 用户访问 `convex-lens` 演示页且该卷题目数量达标
- **THEN** 页面展示「本知识点练习」入口，含题目数量与 `dist/papers/convex-lens.pdf` 下载链接

#### Scenario: 演示页无对应试卷

- **WHEN** 某演示的知识点下没有任何题目
- **THEN** 该演示页不展示试卷入口，也不渲染空占位

### Requirement: 试卷页面的重复内容守卫

构建 SHALL 校验任意两份试卷页的题目集合相似度，并校验单卷题量。相似度以两卷题目集合的 Jaccard 系数计算，超过 0.5 MUST 使构建失败；单卷题量少于 5 MUST 使构建失败。

#### Scenario: 两卷题目高度重叠

- **WHEN** 两卷的题目集合 Jaccard 系数大于 0.5
- **THEN** 构建失败并指出冲突的两个 slug 与相似度数值

#### Scenario: 单卷题量不足

- **WHEN** 某卷题目数量少于 5
- **THEN** 构建失败并列出该卷与其题量

### Requirement: 试卷页使用自身 canonical

每个试卷页 SHALL 声明指向自身的 canonical，MUST NOT 将共享题目的页面互相 canonical，也 MUST NOT 通过 canonical 归并两份试卷。

#### Scenario: 两卷共享部分题目

- **WHEN** 两卷各自被搜索引擎抓取
- **THEN** 两页的 canonical 分别指向自身，且两页均可被独立索引

### Requirement: 每卷具备独立的开场文本

每份试卷页 SHALL 具备区别于其他试卷的开场文本，用于说明本卷覆盖的知识点与适用场景；该文本 MUST NOT 与其他试卷页重复。

#### Scenario: 两卷开场文本不同

- **WHEN** 两份试卷页被渲染
- **THEN** 各自的开场文本互不相同，且与对应演示页的正文不构成整段复制