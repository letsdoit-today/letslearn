# Proposal

## Why

ROADMAP 第 7 节的参与度专项已经定位出两个可验证的机制性缺口：一是**首屏折叠**——1366×768 下多数路由的画布顶边落在 440–740px，`solubility-curve` 仅可见 8%，用户第一眼看不到画布就走了；二是**埋点不足**——现有 GA4 只能区分「停留」与「跳出」，无法区分「看一眼就走」与「真的玩过」，所有优化都只能靠猜。同时页面之间缺少回访入口，单页访问结束后没有任何理由再回来。留存要解决的正是「参与 → 回访」这一段。

## What Changes

- 修改 `demo-workspace-layout` 能力：新增「首屏可见画布」requirement——在桌面 1366×768 与移动 390×844 视口下，画布必须完整（或至少达到约定可见比例）进入未滚动首屏；为此压缩页头（面包屑 + 标题 + 描述）或把原理讲解区整体下沉到画布之后。
- 新增 `engagement-events` 能力：自定义事件 `slider_change`、`play_click`、`tir_reached`（以及 `hub_click`）按**三端分工**上报——GA4 承载事件与全部参数（slug / 滑块 / 来源与目标），是事件级分析的唯一真值；Clarity 承载同名事件与会话级 `slug` 标签，其服务器虽在境外但未被阻断（延迟可能高于百度统计），可覆盖国内大部分访客，用于回放、按 demo 筛会话，并作为 GA4 可达率的参照；百度统计保留 `hm.js` 仅做页面级 PV/UV/来源，不再承载任何自定义事件（免费版已取消该能力）。三端只在线上域名 `learn.letsdoit.today` 上报，本地开发、本地预览、预渲染与 CI 完全不发请求；事件参数只携带 slug 类字段，且不调用 Clarity 的用户 ID 注入接口。
- 新增 `demo-revisit` 能力：演示页提供无需账号的回访入口——「保存本页」（本地收藏列表，仅存 `localStorage`）、「分享」（优先 `navigator.share`，回退复制链接）、以及回到上次浏览过的演示；移动端 KPI 条在窄屏改为两行横向滚动或只保留 3 项核心读数，减少与画布争抢首屏。
- 把 `verify:layout` 的首屏可达性报告项从「只报告」升级为可断言项：桌面 1366×768 下画布完整进入首屏为硬性失败条件，移动端给出可见比例阈值。
- 不改变任何演示的物理计算、参数语义与 KPI 读数内容；不引入新依赖；不引入账号体系、后端或跨设备同步。

不在本次范围内：正文与 FAQ 内容建设、章节聚合页、全站内链（属 `grow-search-acquisition`）、新的 demo 条目、站外分发、用户账号与学习进度云端同步。

## Capabilities

### New Capabilities

- `engagement-events`: 交互埋点契约，含「事件集合与触发条件」「三端分工（GA4 事件真值 / Clarity 可达性参照 / 百度仅页面级 PV）且仅线上域名上报」「任一端不可用时其余端仍上报」「不携带身份信息（禁止 `clarity('identify')`，参数与标签走白名单）」「事件名跨端逐字一致」。
- `demo-revisit`: 无账号回访机制契约，含「本地收藏列表仅存浏览器本地」「分享优先原生分享面板、回退复制链接」「回访入口不阻塞画布渲染」。

### Modified Capabilities

- `demo-workspace-layout`: 新增「首屏可见画布」requirement 与对应场景（1366×768、390×844、原理区下沉后的同屏关系），并把布局验证脚本的首屏可达性从报告项升级为断言项；原有「页面标题与描述不参与同屏约束」的语义保留，但允许（并要求）在必要时调整页头高度与原理区位置以满足首屏约束。

## Impact

- 修改 `src/components/demo/DemoPage.tsx`：页头压缩与原理区位置调整
- 修改 `src/components/demo/KpiBar.tsx`：窄屏两行横向滚动或 3 项核心读数
- 新增 `src/lib/analytics.ts`（三端上报封装：域名守卫 + GA4 全参数 / Clarity 事件名与会话标签 / 百度不再参与事件）与 `src/hooks/useEngagementEvents.ts`
- 修改 `index.html`：Clarity 的桩与脚本已在守卫内加载，本 change 只确认地址不改动；百度统计 `hm.js` 保留做页面级 PV，但移除 `_hmt` 队列先行初始化——页面代码不再向 `_hmt` push 任何事件，队列上限改由 Clarity 的 `clarity.q` 承担
- 前置条件：百度站点列表中的域名需核对为 `learn.letsdoit.today`（仅影响站点标识与代码安装检查，不影响 PV 上报）；Clarity 无需额外配置，project id `zj81ic7h4z` 已在 `index.html` 中
- 新增 `src/lib/bookmarks.ts` 与 `src/components/demo/RevisitBar.tsx`（收藏 / 分享 / 回访）
- 修改 `src/components/Layout.tsx`：回访入口与「最近浏览」位置
- 修改 `scripts/verify-layout.mjs`：首屏可达性断言化
- 修改 `openspec/specs/demo-workspace-layout/spec.md`（经 delta 合并）
- 修改 `ROADMAP.md` 第 7.3 节：勾掉已落地项，保留仍待排期的议题
- 不引入新依赖；不改动 `src/lib/physics/*`、`src/lib/chem/*` 等计算层