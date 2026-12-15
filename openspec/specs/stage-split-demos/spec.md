# stage-split-demos Specification

## Purpose

定义跨学段演示拆分为两个独立页面的契约：初中版与高中版各自只呈现本学段教材内的物理量与控件，两版不共用同一画布，关键词按学段切分且互不重复，原 slug 的学段归属遵循固定规则。

## Requirements

### Requirement: 初中版画布不呈现高中专属控件

系统 SHALL 保证拆分后的初中版页面只提供初中教材范围内的物理量与交互控件，MUST NOT 出现该学段教材未引入的量或其读数。具体地：机械运动初中版 MUST NOT 提供加速度滑块与 v-t 图像；斜面摩擦初中版 MUST NOT 提供动摩擦因数、临界角读数或 `tanθ=μ` 判据。

#### Scenario: 初中版缺少高中专属读数

- **WHEN** 查看拆分后的初中版页面画布与读数区
- **THEN** 页面上不出现「加速度」「v-t」「动摩擦因数」「临界角」「tanθ=μ」这些字样

#### Scenario: 高中版保留定量判据

- **WHEN** 查看拆分后的高中版页面
- **THEN** 该页提供本学段的定量判据与读数（v-t 图像与图像面积、正交分解、`tanθ=μ` 临界条件）

#### Scenario: 两版不共用同一画布组件

- **WHEN** 检查两个学段页面的实现
- **THEN** 两页分别由不同的演示组件渲染，MUST NOT 由同一个组件仅靠传入不同参数产出两页

### Requirement: 拆分后的两版各自承接本学段关键词

系统 SHALL 为拆分产出的两个页面分配互不重复的关键词，并把 `scripts/seo-check.js` 中 `KEYWORD_OWNERS` 的对应词改指到承接它的那一版；`MECHANICS_CLUSTER` MUST 同时包含两个新页面，使簇内唯一性断言覆盖它们。

#### Scenario: 争议词按学段重切

- **WHEN** 拆分 `friction-inclined-plane` 与 `motion-graph`
- **THEN** `受力分析`、`临界角`、`tanθ=μ`、`v-t图像` 由高中版声明，`斜面摩擦`、`s-t图像` 由初中版声明，两个页面之间没有任何重复关键词

#### Scenario: 新页面落在簇内校验盲区

- **WHEN** 新增的力学页面未加入 `MECHANICS_CLUSTER`
- **THEN** 该页的关键词不受簇内唯一性断言约束，因此新增页面 MUST 同步登记到 `MECHANICS_CLUSTER`，并由 `npm run seo:check` 的归属断言验证

#### Scenario: 归属词无人声明

- **WHEN** `KEYWORD_OWNERS` 中某个词指向的 slug 没有在自己的 `keywords` 里声明该词
- **THEN** `npm run seo:check` 失败并打印该词与应承接的 slug

### Requirement: 拆分产出的新页面满足全站内容门槛

系统 SHALL 让拆分产出的每个新页面满足站点既有内容门槛：`title` 含与 `stage` 匹配的学段词、`description` 前 80 字含该页主关键词、`keywords` 不少于 8 条且不含学科泛词、正文中文 800–1500 字、FAQ 不少于 3 条、提供 `example`（题干与解析）。

#### Scenario: 新页面内容不足

- **WHEN** 任一新增页面缺少 `example`、FAQ 少于 3 条或正文字数越界
- **THEN** `npm run seo:check` 失败并指出该 slug 与不满足的项

#### Scenario: 两版 FAQ 不重复

- **WHEN** 对比初中版与高中版两个页面的 FAQ
- **THEN** 两页之间不存在逐字相同的问答对

### Requirement: 原 slug 保留给初中版

系统 SHALL 在原演示被拆分时保留原 slug 与路径给初中版页面，新增 slug 用于高中版。理由为原 URL 的既有标题与搜索身份属初中口径，改其学段归属会造成不必要的排名波动。

#### Scenario: 原 slug 的学段归属

- **WHEN** 拆分 `friction-inclined-plane` 与 `motion-graph`
- **THEN** 这两个 slug 对应的页面 `stage` 为「初中」，高中版分别使用新 slug `inclined-plane-force-analysis` 与 `vt-graph`

#### Scenario: 原 URL 不重定向

- **WHEN** 拆分完成后访问原 slug 路径
- **THEN** 该路径直接返回初中版页面，MUST NOT 以 301 跳转到高中版

### Requirement: 同源重复页合并而非各自拆分

系统 SHALL 对内容已重叠的两个同源演示采用合并重划边界的方式消除学段混杂与关键词重复，MUST NOT 对它们各自再做一次初中/高中拆分。

#### Scenario: 电磁学两页重划边界

- **WHEN** `electromagnetic-induction` 与 `magnet-coil-induction` 同时讲楞次定律并声明同一个关键词
- **THEN** `electromagnetic-induction` 收窄为初中（电磁感应现象与右手定则），`magnet-coil-induction` 改为高中（楞次定律与法拉第定律），两页页面数不变且关键词不再重复

#### Scenario: 重划后跨簇告警清零

- **WHEN** 执行 `npm run seo:check`
- **THEN** 不再出现 `电磁感应`、`法拉第定律`、`楞次定律` 三条跨簇重复告警