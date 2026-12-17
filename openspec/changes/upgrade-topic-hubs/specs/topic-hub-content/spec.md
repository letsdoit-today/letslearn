# Spec Delta

## Purpose

定义 hub 页三块内容区块（公式速查、考点清单、学习顺序）的来源与渲染契约：内容来自独立的 `hubContent/<slug>.json`，引用必须落在该 hub 的成员集合内，公式以 KaTeX 渲染并进入预渲染静态 HTML，内容缺失时 hub 保持现状。

## ADDED Requirements

### Requirement: 内容来自独立数据文件而非硬编码

hub 内容 SHALL 从 `src/lib/hubContent/<hub-slug>.json` 读取，包含 `formulas`、`examPoints`、`learningOrder` 三个可选字段；该文件缺失时 hub MUST 仍正常渲染，且 MUST NOT 渲染空区块或占位符。

#### Scenario: 内容文件存在

- **WHEN** `hubContent/mechanics.json` 存在且含三个字段
- **THEN** hub 页渲染公式速查、考点清单与学习顺序三个区块

#### Scenario: 内容文件缺失

- **WHEN** 某 hub 没有对应的内容文件
- **THEN** 该 hub 只渲染原有 intro 与成员列表，页面不出现空白区块标题

#### Scenario: 字段部分缺失

- **WHEN** 内容文件只有 `formulas` 而没有 `examPoints`
- **THEN** 只渲染公式速查区块，不渲染考点清单区块

#### Scenario: 同名章节各有一份内容文件

- **WHEN** `mechanics` 与 `mechanics-senior` 的 `title` 同为「力学」，但各自有 `hubContent/mechanics.json` 与 `hubContent/mechanics-senior.json`
- **THEN** 两个 hub 分别读取自己 slug 对应的文件，内容互不共用，也不回退到另一份

### Requirement: 引用必须落在 hub 成员集合内

`formulas` 与 `examPoints` 中引用的演示 slug SHALL 全部属于该 hub 的成员集合；引用不存在的演示 MUST 使构建失败。`learningOrder` 中的 slug MUST 是成员子集且不重复；出现非成员或重复项时构建 SHALL 告警但 MUST NOT 阻断。

#### Scenario: 公式引用非成员

- **WHEN** `mechanics` hub 的某条公式引用了不属于力学成员的演示 slug
- **THEN** 构建失败并指出该条公式与非法 slug

#### Scenario: 学习顺序引用非成员

- **WHEN** `learningOrder` 中出现不属于该 hub 的 slug
- **THEN** 构建告警并忽略该条目，页面仍渲染其余顺序项

#### Scenario: 学习顺序重复

- **WHEN** `learningOrder` 中同一 slug 出现两次
- **THEN** 构建告警，渲染时只保留首次出现的位置

### Requirement: 公式速查以 KaTeX 渲染并进入静态 HTML

每条公式 SHALL 以 LaTeX 源码存储、以 KaTeX 渲染为 HTML，且渲染结果 MUST 进入预渲染产物；公式条目 MUST 包含含义说明与适用条件两项文本，不得只给符号。

#### Scenario: 公式进入预渲染

- **WHEN** 执行 `npm run build:prerender`
- **THEN** hub 页静态 HTML 中包含公式的 KaTeX 渲染结果，无需执行脚本即可看到公式

#### Scenario: 公式含说明

- **WHEN** 用户查看任一公式条目
- **THEN** 该条目同时显示公式、含义与适用条件，三者可见

#### Scenario: 非法公式不阻断渲染

- **WHEN** 某条公式的 LaTeX 无法解析
- **THEN** 该条以原始文本呈现并给出告警，其余公式正常渲染，页面不崩溃

### Requirement: 考点清单可跳转到对应演示

每条考点 SHALL 关联至少一个成员演示并渲染为可点击链接，链接目标 MUST 是该演示的规范路径（含结尾斜杠）。

#### Scenario: 考点跳转

- **WHEN** 用户点击某条考点
- **THEN** 跳转到该考点关联的演示页，路径与 `demos.json` 中的 `path` 逐字一致

#### Scenario: 考点无关联演示

- **WHEN** 某条考点没有关联演示
- **THEN** 构建失败并指出该考点，要求补充关联或删除该条

### Requirement: 学习顺序渲染为有序步骤

`learningOrder` SHALL 渲染为带序号的步骤列表，每一步 MUST 显示演示名称与该演示的一句话说明；顺序 MUST 与数据文件中的数组顺序一致。

#### Scenario: 顺序一致

- **WHEN** 内容文件中 `learningOrder` 为 A、B、C
- **THEN** 页面按 A、B、C 的顺序显示为第 1、2、3 步

#### Scenario: 步骤可点击

- **WHEN** 用户点击某一步
- **THEN** 跳转到该步对应的演示页