# Spec Delta

## Purpose

为演示页建立可解释的交互度量：用少量自定义事件区分「只看一眼」与「真的调过参数、真的播完一轮」，同时上报 GA4 与百度统计两个下沉端以覆盖国内外网络环境，且不主动采集个人标识，使参与度优化在偏样本之外仍有可用数据。

## ADDED Requirements

### Requirement: 交互事件集合与触发条件

系统 SHALL 上报 `slider_change`、`play_click`、`tir_reached`、`hub_click` 四类事件，每类事件 MUST 仅在对应交互真实发生时触发一次语义动作。

#### Scenario: 参数拖动事件

- **WHEN** 用户在某演示页拖动任一参数滑块并松开
- **THEN** 上报一条 `slider_change` 事件，参数包含演示 slug 与滑块标识，且同一次拖动只上报一次

#### Scenario: 播放事件

- **WHEN** 用户点击播放按钮
- **THEN** 上报一条 `play_click` 事件，参数包含演示 slug

#### Scenario: 全反射达成事件

- **WHEN** 用户在某演示页把入射角拖过临界角并触发全反射
- **THEN** 上报一条 `tir_reached` 事件，同一次会话内同一演示最多上报一次

#### Scenario: 相关演示点击

- **WHEN** 用户点击相关演示或 hub 页链接
- **THEN** 上报一条 `hub_click` 事件，参数包含来源 slug 与目标 slug

### Requirement: 埋点双写且仅线上域名上报

系统 SHALL 在线上域名下把同一事件同时上报至 GA4 与百度统计两个下沉端；本地开发、本地预览、预渲染与 CI 环境 MUST NOT 发出任何分析请求；任一端 SDK 不可用时另一端仍须上报，且页面 MUST NOT 报错或阻塞交互。

#### Scenario: 本地开发不上报

- **WHEN** 在 `localhost` 或局域网地址打开演示页并拖动滑块
- **THEN** 网络面板中不存在发往 `googletagmanager.com` 与 `hm.baidu.com` 的请求

#### Scenario: 预渲染不触发

- **WHEN** 执行 `npm run build:prerender`
- **THEN** 预渲染过程中不产生任何分析请求，产出的静态 HTML 也不因埋点增加额外脚本标签

#### Scenario: 线上双端上报

- **WHEN** 在 `learn.letsdoit.today` 打开演示页并拖动滑块
- **THEN** 该事件出现在 GA4 实时报告中，同时出现在百度统计的事件分析报告中（后者有数小时级延迟）

#### Scenario: 单端不可用时降级

- **WHEN** `hm.baidu.com` 在客户端被拦截或加载超时
- **THEN** GA4 仍收到同一事件，页面不抛出错误、不弹窗，滑块交互不受影响

### Requirement: 埋点不主动采集个人标识

系统 SHALL NOT 在事件参数中主动上报任何标识；第三方分析端自带的匿名 cookie 由供应商在客户端写入，业务代码 MUST NOT 读取这些 cookie、MUST NOT 把它们拼入事件参数、MUST NOT 用它们关联业务数据。

#### Scenario: 事件参数白名单

- **WHEN** 检查任一上报事件的参数集合
- **THEN** 参数键只包含 slug 类字段，不存在 `user_id`、`client_id`、`session_id` 等标识字段

#### Scenario: 不写入业务侧持久标识

- **WHEN** 用户首次访问演示页后检查浏览器存储
- **THEN** 业务代码未写入任何埋点相关的持久标识；仅存在第三方分析端写入的匿名 cookie，且其中不含业务侧用户信息

#### Scenario: 第三方 cookie 不被读取

- **WHEN** 检查 `src/lib/analytics.ts` 及全部事件调用点
- **THEN** 不存在读取 `HMACCOUNT`、`Hm_lvt_*`、`_ga` 等分析端 cookie 的代码

### Requirement: 双端事件映射保持一致

系统 SHALL 让同一事件在 GA4 与百度统计中使用相同的事件名与 slug 语义，使两端报表能按同一键对齐；百度统计侧以 `_trackEvent(category, action, label)` 承载，MUST NOT 因参数结构差异而改变事件名。

#### Scenario: 事件名两端一致

- **WHEN** 对比 GA4 与百度统计中同一交互的记录
- **THEN** 两端的事件名与 slug 取值逐字相同，仅参数承载形式不同

#### Scenario: 参数超限截断

- **WHEN** 拼接后的 label 长度超过百度统计字段上限
- **THEN** 按约定截断 label 并保留事件名与 slug，不改变事件语义