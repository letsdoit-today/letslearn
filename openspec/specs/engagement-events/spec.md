# engagement-events Specification

## Purpose

为演示页建立可解释的交互度量：用少量自定义事件区分「只看一眼」与「真的调过参数、真的播完一轮」，并按三端分工上报——GA4 承载事件与全部参数作为事件级真值，Clarity 承载同名事件与会话级 `slug` 标签（其服务器境内未被阻断，可覆盖国内大部分访客），百度统计仅保留页面级 PV/UV——且不携带任何身份信息，使参与度优化在偏样本之外仍有可用数据。

## Requirements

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

### Requirement: 埋点三端分工且仅线上域名上报

系统 SHALL 在线上域名下按固定分工上报：GA4 承载事件名与全部参数，Clarity 承载同名事件与会话级 `slug` 标签，百度统计 MUST NOT 承载任何自定义事件（仅由 `hm.js` 自行采集页面级 PV/UV）。本地开发、本地预览、预渲染与 CI 环境 MUST NOT 发出任何分析请求；任一端 SDK 不可用时其余端仍须上报，且页面 MUST NOT 报错或阻塞交互。

#### Scenario: 本地开发不上报

- **WHEN** 在 `localhost` 或局域网地址打开演示页并拖动滑块
- **THEN** 网络面板中不存在发往 `googletagmanager.com`、`clarity.ms` 与 `hm.baidu.com` 的请求

#### Scenario: 预渲染不触发

- **WHEN** 执行 `npm run build:prerender`
- **THEN** 预渲染过程中不产生任何分析请求，产出的静态 HTML 也不因埋点增加额外脚本标签

#### Scenario: 线上三端分工上报

- **WHEN** 在 `learn.letsdoit.today` 打开演示页并拖动滑块
- **THEN** 该事件带全部参数出现在 GA4 实时报告，同名事件出现在 Clarity 的 Events 面板且该会话带 `slug` 标签，百度统计侧只新增一条页面访问记录、不新增任何事件

#### Scenario: 百度不承载自定义事件

- **WHEN** 检查 `src/lib/analytics.ts` 与 `index.html`
- **THEN** 不存在 `_trackEvent` 调用，页面代码不向 `_hmt` push 任何事件

#### Scenario: 单端不可用时降级

- **WHEN** `clarity.ms` 在客户端被拦截或加载超时
- **THEN** GA4 仍收到同一事件，页面不抛出错误、不弹窗，滑块交互不受影响

#### Scenario: 百度被拦截不影响事件

- **WHEN** `hm.baidu.com` 在客户端被拦截或加载超时
- **THEN** GA4 与 Clarity 仍收到同一事件，页面无报错，交互不受影响

### Requirement: 埋点不携带身份信息

系统 MUST NOT 调用 `clarity('identify', ...)` 或任何等价的用户 ID 注入接口；事件参数键 MUST 限定为 slug 类字段，Clarity 标签值 MUST 属于非个人标识白名单（当前仅 `slug`）；业务代码 MUST NOT 读取分析端 cookie，MUST NOT 将其拼入事件参数。

#### Scenario: 禁止身份注入

- **WHEN** 检查 `src/` 与 `index.html`
- **THEN** 不存在 `clarity('identify', ...)` 调用，也不存在任何等价的自定义用户 ID 注入

#### Scenario: 事件参数白名单

- **WHEN** 检查任一上报事件的参数集合
- **THEN** 参数键只包含 `slug` / `slider` / `to` 这类 slug 字段，不存在 `user_id`、`client_id`、`session_id`、`email` 等标识字段

#### Scenario: 标签值白名单

- **WHEN** 检查全部 `clarity('set', key, value)` 调用
- **THEN** 唯一的标签键是 `slug`，其值取自演示路由的 slug，不含任何个人标识

#### Scenario: 不读取第三方 cookie

- **WHEN** 检查 `src/lib/analytics.ts` 及全部事件调用点
- **THEN** 不存在读取 `_clck`、`_clsk`、`_ga`、`HMACCOUNT`、`Hm_lvt_*` 等分析端 cookie 的代码

### Requirement: 事件名跨端逐字一致

系统 SHALL 让同一事件在 GA4 与 Clarity 中使用逐字相同的事件名，使两端能按同一键对齐；参数只由 GA4 承载，Clarity MUST NOT 因参数缺失而改变事件名或新增事件名。

#### Scenario: 事件名两端一致

- **WHEN** 对比 GA4 与 Clarity 中同一交互的记录
- **THEN** 两端的事件名逐字相同，GA4 侧另有参数，Clarity 侧参数由会话标签提供

#### Scenario: 不因参数而分裂事件名

- **WHEN** 同一事件在不同演示或不同滑块上触发
- **THEN** 两端仍使用同一个事件名，不生成 `slider_change_<slug>` 之类的派生名

#### Scenario: Clarity 不承担事件级 slug 计数

- **WHEN** 在 Clarity 中按 slug 统计某事件的次数
- **THEN** 该维度不可用属预期行为——Clarity 标签是会话级且后写覆盖前写，事件级 slug 计数以 GA4 为唯一真值