# Spec Delta

## MODIFIED Requirements

### Requirement: 推送集合由 demos.json 与 git 增量共同决定

系统 SHALL 以 `src/lib/demos.json` 与派生出的试卷 URL 为 URL 事实源，并以本次部署对应的 git 提交区间计算需要推送的 URL；推送集合 MUST 与 `sitemap.xml` 中该 URL 的写法完全一致（含结尾斜杠、不带查询参数），且 MUST NOT 包含打印路由与 PDF 文件。

#### Scenario: 新增一个演示

- **WHEN** 提交区间内 `demos.json` 新增了一个 slug
- **THEN** 推送集合包含该 demo 页 URL 与首页 URL

#### Scenario: 修改某个演示的内容

- **WHEN** 提交区间内 `src/demos/<File>.tsx` 被修改，而 `demos.json` 中该条目的 slug 未变
- **THEN** 推送集合包含该 demo 页 URL，不含其他未改动的 demo 页

#### Scenario: 仅改动元数据字段

- **WHEN** 提交区间内某条目的 `name`、`description`、`keywords` 或 `topic` 发生变化
- **THEN** 该 demo 页 URL 被计入推送集合

#### Scenario: 站点级 SEO 派生源变化

- **WHEN** 提交区间内 `src/lib/Meta.tsx` 被修改
- **THEN** 推送集合退化为全站 URL（首页、全部 demo 页与全部试卷页）

#### Scenario: 增量无法计算

- **WHEN** 提交区间起点为空、提交不存在，或 git 历史不足以完成比较
- **THEN** 系统回退为全量推送，而不是跳过推送

#### Scenario: 新增题目使试卷出现

- **WHEN** 提交区间内在 `src/questions/<slug>/` 下新增题目，使该 slug 首次满足成卷条件
- **THEN** 推送集合包含该试卷页 URL

#### Scenario: 题目改动影响多卷

- **WHEN** 提交区间内某题的 `demos` 声明或正文发生变化，且该题属于多份试卷
- **THEN** 推送集合包含该题所属的全部试卷页 URL

#### Scenario: 打印路由与 PDF 不参与推送

- **WHEN** 推送集合计算完成
- **THEN** 集合中不含任何 `print/` 路由或 PDF 文件路径

### Requirement: 全量模式与手动模式可用

系统 SHALL 提供显式指定推送范围的入口，支持「仅推送新增与变更」「推送全部 URL」与「探测当天剩余配额」三种模式，并支持在不发出网络请求的情况下预演结果。

#### Scenario: 手动补推全量

- **WHEN** 维护者以全量模式运行推送命令
- **THEN** 系统推送首页、`demos.json` 中的全部 demo 页 URL 与全部试卷页 URL

#### Scenario: 预演不联网

- **WHEN** 维护者以预演方式运行推送命令
- **THEN** 系统打印本次将推送的 URL 集合与目标引擎，且不发出任何网络请求

#### Scenario: 探测当天配额

- **WHEN** 维护者以探测模式运行推送命令
- **THEN** 系统仅推送首页 URL 并打印响应中的剩余配额

### Requirement: 离线校验不联网

系统 SHALL 提供一条不发出网络请求的校验命令，用于在提交前发现归属文件、验证文件与推送集合的配置漂移。

#### Scenario: 归属文件缺失或内容不匹配

- **WHEN** 运行离线校验且归属文件不存在，或内容与文件名不一致
- **THEN** 校验失败并指出具体文件与原因

#### Scenario: 百度验证文件缺失

- **WHEN** 运行离线校验且 `public/` 下不存在百度验证文件
- **THEN** 校验失败并提示站点验证将失效

#### Scenario: 推送集合与站点地图一致

- **WHEN** 运行离线校验且归属文件与验证文件齐备
- **THEN** 校验通过，并确认推送集合等于首页、`demos.json` 全部条目与全部试卷页的并集，且每个 URL 均以站点域名开头、无查询参数、不含打印路由与 PDF