# Spec Delta

## Purpose

定义力学 13 卷的内容规格：每卷必须达到成卷门槛又不失控长度，必须覆盖多种题型而不是清一色选择题，难度必须按档递进，需要装置的题目必须有图形，且同一卷内不得出现考点重复。

## ADDED Requirements

### Requirement: 力学 13 卷全部成卷且题量在区间内

系统 SHALL 为 `friction-inclined-plane`、`pressure`、`buoyancy`、`lever-balance`、`pulley`、`work-energy`、`motion-graph`、`falling-ball`、`force-diagram`、`friction-factors`、`ice-melting-level`、`atmospheric-pressure`、`pressure-cutting` 十三个 slug 各产出一份试卷；每卷题量 MUST 不少于 5 题、不多于 12 题。`pendulum-oscillation` MUST NOT 出卷：其内容属简谐振动，已由 `split-topic-by-stage` 迁入 `mechanics-senior`（高中），不在本套初中卷范围内。

#### Scenario: 每卷达到成卷门槛

- **WHEN** 构建完成
- **THEN** 十三个 slug 均出现在 `/papers/<slug>/` 产物与 sitemap 中，且各卷题目数量在 5–12 之间

#### Scenario: 超出上限

- **WHEN** 某卷题目数量超过 12
- **THEN** 构建失败并指出该卷超出上限，提示拆分为基础卷与综合卷

#### Scenario: 高中内容被出卷

- **WHEN** `src/questions/` 下出现 `pendulum-oscillation` 目录
- **THEN** 构建失败并提示该演示属 `mechanics-senior` 的高中学段内容，不应纳入本套初中卷


### Requirement: 题型矩阵

每卷 SHALL 至少覆盖 3 种题型（单选 `single`、多选 `multiple`、判断 `judge`、填空 `fill`、计算 `calc`）；纯选择题卷 MUST NOT 通过校验。

#### Scenario: 题型不足

- **WHEN** 某卷只包含单选与多选两种题型
- **THEN** 构建失败并指出该卷题型数不足 3 种

#### Scenario: 计算题留白

- **WHEN** 某卷包含 `calc` 类型题目
- **THEN** 该题在网页版与 PDF 中均保留书写留白（不少于默认行数），且留白不被答案与解析占用

### Requirement: 难度递进

试卷页按题型分组渲染、题号跨组连续编号，因此难度递进 SHALL 在**每个题型组内**按 `difficulty` 从 1 到 3 递增排列，且每组 MUST 至少包含 1 题；同一题型组内不得出现难度乱序。

#### Scenario: 组内难度递增

- **WHEN** 用户查看某一题型组（如单选题）的题号
- **THEN** 组内题号按难度从低到高递增，不出现高档题排在低档题之前

#### Scenario: 组内档位不足

- **WHEN** 某题型组内题目难度全部相同
- **THEN** 构建产生警告，提示该组缺少难度梯度（不阻断构建，因为组内题量可能只有 1–2 题）

#### Scenario: 全卷难度覆盖

- **WHEN** 用户查看整卷
- **THEN** 全卷至少覆盖 2 个难度档，且计算题组必须包含难度 3 的题目

### Requirement: 需要装置的题目必须有图形

系统 SHALL 要求涉及装置、受力图、电路或几何作图（如斜面、滑轮组、杠杆、连通器、柱体切割）的题目使用 `figure` 字段指向 `public/figures/<slug>/` 下的文件；图形文件缺失时 MUST 使构建失败，且网页版与 PDF MUST 共用同一份图形路径。

#### Scenario: 缺图

- **WHEN** 某题声明了 `figure` 但对应文件不存在
- **THEN** 构建失败并指出缺失的 public 路径

#### Scenario: 作图题

- **WHEN** 某题为作图题（如补全受力图、画出力臂）
- **THEN** 题干提供可辨认的图形，答案区给出作图要点，且不依赖纯文字描述装置

#### Scenario: 图形在两种产物中一致

- **WHEN** 同一道含图题在网页版与 PDF 中渲染
- **THEN** 两处使用同一图形文件，不出现网页版有图、PDF 无图

### Requirement: 卷内考点不重复

同一卷内 SHALL NOT 出现考点重复的题目：题干装置、所求物理量与判据完全相同的两题不得同卷共存。该约束由编写环节逐卷核对保证（考点重复属于语义判断，不引入自动检测），核对结果 MUST 记录在 tasks 中。

#### Scenario: 重复考点

- **WHEN** 编写核对时发现某卷内两题使用同一装置、求同一个量且判据相同
- **THEN** 改换其中一题的所求量或装置条件，核对记录中标注已处理

#### Scenario: 同装置不同问法

- **WHEN** 某卷内两题使用同一装置但所求物理量或判据不同
- **THEN** 两题可同卷共存，按组内难度排列