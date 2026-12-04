# Proposal

## Why

ROADMAP 第 7 节的参与度专项已经定位出两个可验证的机制性缺口：一是**首屏折叠**——1366×768 下多数路由的画布顶边落在 440–740px，`solubility-curve` 仅可见 8%，用户第一眼看不到画布就走了；二是**埋点不足**——现有 GA4 只能区分「停留」与「跳出」，无法区分「看一眼就走」与「真的玩过」，所有优化都只能靠猜。同时页面之间缺少回访入口，单页访问结束后没有任何理由再回来。留存要解决的正是「参与 → 回访」这一段。

## What Changes

- 修改 `demo-workspace-layout` 能力：新增「首屏可见画布」requirement——在桌面 1366×768 与移动 390×844 视口下，画布必须完整（或至少达到约定可见比例）进入未滚动首屏；为此压缩页头（面包屑 + 标题 + 描述）或把原理讲解区整体下沉到画布之后。
- 新增 `engagement-events` 能力：自定义事件 `slider_change`、`play_click`、`tir_reached`（以及 `hub_click`）**双写**到 GA4 与百度统计两个下沉端——GA4 的服务器在境外、国内访客大量加载失败，现有行为数据本身就是偏样本，必须有一个国内可达的端做对照；两端口只在线上域名 `learn.letsdoit.today` 上报，本地开发、本地预览、预渲染与 CI 完全不发请求；事件参数只携带 slug 与参数名，不主动上报任何用户标识。
- 新增 `demo-revisit` 能力：演示页提供无需账号的回访入口——「保存本页」（本地收藏列表，仅存 `localStorage`）、「分享」（优先 `navigator.share`，回退复制链接）、以及回到上次浏览过的演示；移动端 KPI 条在窄屏改为两行横向滚动或只保留 3 项核心读数，减少与画布争抢首屏。
- 把 `verify:layout` 的首屏可达性报告项从「只报告」升级为可断言项：桌面 1366×768 下画布完整进入首屏为硬性失败条件，移动端给出可见比例阈值。
- 不改变任何演示的物理计算、参数语义与 KPI 读数内容；不引入新依赖；不引入账号体系、后端或跨设备同步。

不在本次范围内：正文与 FAQ 内容建设、章节聚合页、全站内链（属 `grow-search-acquisition`）、新的 demo 条目、站外分发、用户账号与学习进度云端同步。

## Capabilities

### New Capabilities

- `engagement-events`: 交互埋点契约，含「事件集合与触发条件」「双写 GA4 与百度统计且仅线上域名上报」「任一端不可用时另一端仍上报」「不主动采集个人标识」「双端事件映射一致」。
- `demo-revisit`: 无账号回访机制契约，含「本地收藏列表仅存浏览器本地」「分享优先原生分享面板、回退复制链接」「回访入口不阻塞画布渲染」。

### Modified Capabilities

- `demo-workspace-layout`: 新增「首屏可见画布」requirement 与对应场景（1366×768、390×844、原理区下沉后的同屏关系），并把布局验证脚本的首屏可达性从报告项升级为断言项；原有「页面标题与描述不参与同屏约束」的语义保留，但允许（并要求）在必要时调整页头高度与原理区位置以满足首屏约束。

## Impact

- 修改 `src/components/demo/DemoPage.tsx`：页头压缩与原理区位置调整
- 修改 `src/components/demo/KpiBar.tsx`：窄屏两行横向滚动或 3 项核心读数
- 新增 `src/lib/analytics.ts`（双端事件上报封装，域名守卫 + 两端独立判空）与 `src/hooks/useEngagementEvents.ts`
- 修改 `index.html`：新增百度统计 `hm.js` 的域名守卫加载（与现有 GA4 / Clarity 守卫同一范式），siteid `dbcf7bb635e68cc45a1013631b07a660` 内联；`_hmt` 队列在守卫外先行初始化，避免首屏早到事件丢失
- 前置条件：站点列表中的域名需核对为 `learn.letsdoit.today`（百度统计无「允许域名」拦截开关，域名只影响站点标识与代码安装检查）；代码安装检查需线上部署后进行
- 新增 `src/lib/bookmarks.ts` 与 `src/components/demo/RevisitBar.tsx`（收藏 / 分享 / 回访）
- 修改 `src/components/Layout.tsx`：回访入口与「最近浏览」位置
- 修改 `scripts/verify-layout.mjs`：首屏可达性断言化
- 修改 `openspec/specs/demo-workspace-layout/spec.md`（经 delta 合并）
- 修改 `ROADMAP.md` 第 7.3 节：勾掉已落地项，保留仍待排期的议题
- 不引入新依赖；不改动 `src/lib/physics/*`、`src/lib/chem/*` 等计算层