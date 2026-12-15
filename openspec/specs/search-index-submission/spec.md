# search-index-submission Specification

## Purpose

定义站点部署后向搜索引擎主动提交 URL 的行为契约：以 `demos.json` 与 git 增量共同决定推送集合，经 IndexNow 与百度普通收录两条独立通道提交，并保证推送失败不影响发布、归属文件可公开验证、百度配额按响应自适应。

## Requirements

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

### Requirement: IndexNow 归属文件可公开访问且内容逐字匹配

系统 SHALL 在 `public/` 下保留一个 IndexNow 归属文件，其文件名即 key，文件内容 MUST 与文件名逐字一致（不含尾随换行差异），并 MUST 随构建产物发布到站点根路径。

#### Scenario: 线上归属文件可访问

- **WHEN** 以站点根路径请求该归属文件
- **THEN** 返回 200，且响应内容与文件名逐字一致

#### Scenario: key 由文件名反推

- **WHEN** 推送脚本需要 IndexNow 的 key
- **THEN** 脚本从归属文件名反推 key，不在代码中写死 key 常量

### Requirement: IndexNow 提交在部署生效后执行

系统 SHALL 在推送前确认线上归属文件已可访问且内容匹配，未通过确认时 MUST 以退避方式重试，而不是立即放弃或跳过校验直接提交。

#### Scenario: 部署尚未生效

- **WHEN** 首次校验归属文件返回非 200 或内容不匹配
- **THEN** 系统按退避间隔重试，直到超时上限

#### Scenario: 校验通过后提交

- **WHEN** 归属文件校验通过
- **THEN** 系统向 IndexNow 接口提交本次推送集合

#### Scenario: 校验超时

- **WHEN** 重试达到超时上限仍未通过校验
- **THEN** 系统记录警告并放弃本次 IndexNow 提交，不影响其他引擎

### Requirement: 百度 token 只从环境变量读取

系统 SHALL 仅从环境变量读取百度普通收录 token，MUST NOT 将 token 写入仓库内任何文件。提交 SHALL 优先使用 HTTPS；仅当目标主机的证书不覆盖 `data.zz.baidu.com`（TLS 校验失败）时，才回退到官方文档记载的 HTTP 端点，并在日志中明确提示 token 会以明文传输。

#### Scenario: token 缺失

- **WHEN** 环境变量中没有百度 token
- **THEN** 系统跳过百度通道并记录一条提示，其他引擎与流程不受影响

#### Scenario: HTTPS 证书不覆盖该域名

- **WHEN** HTTPS 提交因证书域名不匹配而失败
- **THEN** 系统自动改用 HTTP 端点重试，并在日志中打印一条「token 明文传输」的提示，不视为失败

#### Scenario: 非证书类网络错误

- **WHEN** 提交因 DNS 解析失败、连接被拒或超时失败
- **THEN** 系统不回退到 HTTP，直接记录警告并放弃本次百度推送

#### Scenario: token 无效

- **WHEN** 百度接口返回鉴权失败
- **THEN** 系统记录警告并终止百度通道的重试，不将其视为部署失败

#### Scenario: 域名与 token 不匹配

- **WHEN** 百度接口返回因站点不一致而被拒的 URL 列表
- **THEN** 系统将该列表逐条打印到日志，而不是只打印成功条数

### Requirement: 百度配额按响应自适应

系统 SHALL 以百度接口响应中的剩余配额作为运行时输入，并在发送前按单次上限截断请求（默认等于该站点每日配额 5 条），因为超出剩余配额的请求会被整体拒绝。截断后未被提交的 URL SHALL 记录为警告并交由 sitemap 自然抓取。

#### Scenario: 单批超出每日配额

- **WHEN** 待推送 URL 数超过单次上限
- **THEN** 系统只提交上限内的 URL，并记录一条警告说明剩余条数与后续途径（sitemap 抓取或次日再推）

#### Scenario: 配额充足

- **WHEN** 首次请求后返回的剩余配额不低于阈值
- **THEN** 系统追加第二批（内容变更页），且第二批数量不超过剩余配额

#### Scenario: 配额不足

- **WHEN** 首次请求后返回的剩余配额低于阈值
- **THEN** 系统只推送新增 demo 页与首页，丢弃内容变更页并记录警告

#### Scenario: 配额耗尽

- **WHEN** 百度接口因超出配额拒绝请求
- **THEN** 系统记录警告、说明剩余 URL 交给 sitemap 抓取，并停止推送，不进行重试

### Requirement: 任一引擎失败不得阻断部署

系统 SHALL 在部署完成后执行推送，任何引擎的失败 MUST 只产生警告，MUST NOT 使部署流程失败或回滚已发布的站点。

#### Scenario: 两家引擎全部失败

- **WHEN** IndexNow 与百度通道均返回失败
- **THEN** 部署流程仍判定为成功，日志中包含两条警告

#### Scenario: 非主分支构建

- **WHEN** 构建由拉取请求或非默认分支触发
- **THEN** 系统不执行任何推送

#### Scenario: 未配置任何引擎

- **WHEN** 既无归属文件也无百度 token
- **THEN** 系统跳过全部推送并正常结束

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