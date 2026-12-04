# Design

## Context

现状约束（动机见 `proposal.md`）：

- `DemoPage` 的 DOM 顺序是：`CardHeader`（h1 + 描述）→ `principles` 两列网格 → `reference` 单行 → `data-demo-row`（画布 + 侧栏）→ `extra`。画布之上叠了标题、描述与整块讲解区，这是首屏看不到画布的直接原因。
- 画布样式为 `max-h-[calc(100vh_-_12rem)]`，高度随视口与宽度变化；`KpiBar` 在画布列内、画布下方。
- `scripts/verify-layout.mjs` 已有 `measureFirstScreen()`，当前输出「画布顶边距视口顶部」与「完整进入首屏 / 可见比例」两项，但只作为报告，不参与失败判定。
- `index.html` 内联脚本已用 `location.hostname === 'learn.letsdoit.today'` 守卫 GA4 与 Clarity，域名守卫的范式已经存在，但页面代码没有任何事件上报封装。
- GA4 与 Clarity 的服务器均在境外，国内访客大量加载失败，现有行为数据因此是偏样本：只有能连上的那批用户被统计，而这批人往往不是要优化的对象。百度统计（`hm.baidu.com`）国内可达，可作为第二个下沉端。
- 百度统计只有 `_trackEvent(category, action, label, value)` 这种三元组接口，没有 GA4 那样的任意键值参数，两端必须做参数映射。
- 现有 `demo-workspace-layout` spec 明确要求「原理讲解通栏呈现且位于工作台之前」，与首屏约束直接冲突；本 change 以 RENAMED + MODIFIED 的方式把它改为「位于工作台之后」。
- 站点无账号体系、无后端，`localStorage` 是唯一可用的持久化载体。

## Goals / Non-Goals

**Goals:**
- 让画布在未滚动首屏内可见，且不通过缩小画布达成。
- 用 4 个事件把「看一眼」与「真玩过」区分开，双写 GA4 与百度统计，且不主动上报任何个人标识。
- 提供无需账号的收藏、分享与回访入口，不拖慢画布首绘。

**Non-Goals:**
- 不做账号、登录、跨设备同步、服务端存储。
- 不做 A/B 实验框架、不做推荐算法。
- 不做正文与 FAQ 内容（属 `grow-search-acquisition`）。

## Decisions

### 1. 首屏靠「原理区下沉」+「页头压缩」，不缩小画布

把 `principles` 从 `DemoPage` 的 `CardHeader` 之后移到 `extra` 头部（即工作台之后），`CardHeader` 内描述用 `line-clamp-2` 收口、标题保持单行，面包屑与标题的垂直间距收紧。`reference` 单行随 `principles` 一并下沉。

- 备选方案：压缩画布 `max-h` —— 被 spec 明令禁止（画布尺寸不得倒退），且会让调参精度下降。
- 备选方案：把讲解区做成默认折叠的手风琴 —— 折叠条本身仍占 40px 以上，叠加面包屑与标题后难以压到 120px 以内，且牺牲了现有「讲解在画布之前、先读后玩」的信息架构，收益不足。

与 `grow-search-acquisition` 的协调：该 change 的正文区也在 `extra`，约定插入顺序 `principles → 正文 → 相关演示`，两个 change **串行落地**（本 change 先）。

### 2. 埋点封装为 `src/lib/analytics.ts`，双端适配器 + 域名守卫下沉到函数内

```
track(name, params)
  ├─ 守卫：hostname !== 'learn.letsdoit.today' → return
  ├─ 端 A（GA4）：typeof gtag === 'function' ? gtag('event', name, params) : skip
  └─ 端 B（百度统计）：Array.isArray(_hmt) ? _hmt.push(['_trackEvent', ...]) : skip
```

**队列先行（queue-first）**：`window._hmt` 必须与 `window.dataLayer` 一样，在 `index.html` 的守卫**之外**先初始化为空数组，`hm.js` 的加载放在守卫**之内**。这与现有 GA4 范式完全一致（`index.html` 第 68 行无条件建 `dataLayer`、第 70 行才守卫加载脚本），也与 Clarity 的 `c[a].q` 队列桩同构。

原因：`hm.js` 是异步脚本，加载完成前 `window._hmt` 若是 `undefined`，用户在首屏立刻拖动滑块产生的事件会被直接丢弃——而首屏交互恰恰是最重要的样本，丢的正是要观测的那批人。队列先行后，早到的事件进数组，`hm.js` 就位时自动消费。GA4 无此问题：`gtag` 函数在 `index.html` 第 69 行无条件声明，`dataLayer` 必然存在。

因此端 B 的判空口径是「`_hmt` 是数组就 push」，**不是**「`hm.js` 已加载才 push」。队列需设上限：若 `hm.js` 被广告拦截插件永久屏蔽，数组会随会话持续增长 → 约定最多缓存 20 条，超出丢弃最旧，避免长会话下的内存累积。

理由一：`index.html` 的守卫只保证**脚本不加载**，若页面代码直接调 `gtag(...)`，在 `window.gtag` 存在（dataLayer 已初始化）时会向 `dataLayer` 推入数据但无上报，行为不可观测。把守卫收敛到一个函数，页面组件只调 `track`，本地与预渲染天然静默。

理由二：GA4 与百度统计是两个独立的加载成败点，任一端的失败率都不为零。两端各自判空、互不阻塞，一端缺失时另一端照常上报，且不抛错。

百度统计 siteid 为 `dbcf7bb635e68cc45a1013631b07a660`。该值只被 `index.html` 的 `hm.js` 脚本地址使用，`_hmt.push` 本身不需要 siteid，因此**内联在 `index.html` 的守卫块内**，不建 TS 常量：静态 HTML 无法 import TS 模块（除非引入 vite html transform，而现有 GA ID `G-05M3KZSTCY` 也是内联的，保持同一范式即可）。该值与 GA 测量 ID 一样会出现在每个页面的源码里，属公开配置而非机密，写入仓库与文档均无风险。

**域名不是白名单开关**：百度统计没有「允许域名」这类拦截配置，站点列表里的域名只用于两件事——报表里的站点标识、以及「代码安装检查」时主动抓取该 URL 看有没有 `hm.js`。因此域名填错不会导致上报被拒，只会让代码安装检查不通过。已有 siteid 时优先在站点行内「修改」域名而不是新建站点，因为新建会生成**新的 siteid**，`index.html` 必须同步改。

四个事件在 `src/hooks/useEngagementEvents.ts` 内绑定，`slider_change` 用「拖动结束」而非 `change` 逐帧触发（`ParamSlider` 已有受控回调），`tir_reached` 用会话内 Set 去重。

### 3. 百度统计侧用三元组承载，事件名保持不变

百度统计没有任意键值参数，只有 `_trackEvent(category, action, label, value)`。映射约定：

```
category = 事件名        （如 slider_change）
action   = 演示 slug     （如 convex-lens）
label    = 附加参数      （滑块标识，或 来源:目标）
value    = 省略
```

这样两端都按「事件名 + slug」对齐，`label` 只是承载形式不同。`label` 超长时按约定截断但保留 slug 前缀，保证 `category` 与 `action` 始终完整。备选方案「把 params JSON 序列化塞进 label」会让报表无法按字段分组，弃用。

### 4. 隐私条款按「不主动上报」重新定义

原 spec 写的是「MUST NOT 上报…任何可跨会话关联的持久 ID」。百度统计默认写入 `HMACCOUNT`、`Hm_lvt_<siteid>` 等持久 cookie，严格按原文会与选定的下沉端直接冲突。修订后的口径：

- 业务代码不产生、不读取、不拼接任何标识进事件参数；
- 供应商写入的匿名 cookie 是供应商行为，其中不含业务侧用户信息；
- 业务侧数据（收藏、最近浏览）仍只存本地、不含身份信息。

该差异已写入 `specs/engagement-events/spec.md`，并附带可验证场景：检查 `analytics.ts` 及调用点不存在读取 `HMACCOUNT` / `Hm_lvt_*` / `_ga` 的代码。

### 5. 收藏与回访用 `localStorage`，key 前缀 `ld:`，版本化

```
ld:bookmarks:v1  -> string[]  (slug 列表)
ld:recent:v1     -> string[]  (最近浏览，最多 10 条，新在前)
```

读取放在 `useEffect` 内、且不参与首屏渲染的关键路径：`RevisitBar` 初始渲染为占位（骨架），读完后填充。这样首屏布局不会因存储读取而位移，`verify:layout` 的首屏断言不受影响。写入失败（隐私模式 / 配额）静默降级为「本次会话内可用」，不抛错、不弹窗。

### 6. 分享优先 `navigator.share`，回退 `clipboard`，再回退手动选择

```
navigator.share({ title, url }) -> 失败/不支持 -> navigator.clipboard.writeText(url) -> 失败 -> 选中输入框内文本并提示手动复制
```

三层回退的原因：桌面 Chrome 多数不支持 `share`，`clipboard` 在非 HTTPS 或旧浏览器可能拒绝，最后必须给用户一个可执行的出口。分享内容复用 `Meta.tsx` 已派生的 `title` 与 `canonical`，不另造文案。

### 7. 移动端 KPI 条改两行横向滚动，不删读数

`KpiBar` 在 `<768px` 下由单行 6 列改为两行横向滚动（每行 3 项），保持全部读数可访问。备选方案「只保留 3 项核心读数」会让部分演示失去关键读数，且与 `demo-workspace-layout` 的「KPI 只含结论性读数」判定口径冲突（谁算核心需要逐页定义）。

### 8. 布局验证从「报告」升级为「断言」

`verify-layout.mjs` 中 `measureFirstScreen` 的返回值接入 `failures` 数组：桌面 1366×768 要求 `fullyVisible && top <= 120`，移动 390×844 要求 `visibleRatio >= 0.6`。阈值集中为文件顶部常量，便于后续调参而不改断言逻辑。

## Risks / Trade-offs

- **[原理区下沉损害「先读后玩」]** 用户现在必须滚动才能看到讲解 → 用 `extra` 首块加一行「原理讲解 ↓」锚点提示，并在 `KpiBar` 下方留出视觉引导；若数据证明讲解区阅读率大幅下降，再考虑折叠方案。
- **[首屏 120px 阈值过严]** 面包屑 + 标题 + 描述 2 行 + 内边距 ≈ 110–130px，可能个别路由踩线 → 阈值设为常量，先在真实路由上实测再定，若必须放宽则同步改 spec 而不是偷偷放宽断言。
- **[埋点事件名与 GA4 报告口径]** `tir_reached` 只对光学演示有意义 → 事件绑定按演示能力注册，而非全局注册，避免无关页面产生空事件。
- **[双端口径不可相加]** GA4 与百度统计的会话、访客定义不同，两端事件数不能直接相加或互为真值 → 只按「事件名 + slug」比对相对趋势，绝对量各看各端；两端同事件数比值可作为覆盖度参考。
- **[百度统计需域名与安装检查]** siteid 已确认（`dbcf7bb635e68cc45a1013631b07a660`），但站点列表里的域名需核对为 `learn.letsdoit.today`，且代码安装检查必须等线上部署后才能通过（本地因守卫不加载 `hm.js`，检查必然失败，属预期）→ 域名仅影响站点标识与安装检查，不影响上报。
- **[早到事件丢失]** `hm.js` 异步加载完成前 `_hmt` 若为 `undefined`，首屏交互事件被丢弃 → 用队列先行解决（守卫外初始化空数组），`analytics.ts` 以「是数组就 push」判空。
- **[队列无界增长]** `hm.js` 被拦截插件永久屏蔽时 `_hmt` 持续累积 → 上限 20 条、超出丢最旧；本地因域名守卫不 push，不会增长。
- **[百度统计写入持久匿名 cookie]** 与原始隐私条款冲突 → 已按「不主动上报」重新定义 spec，并加入「业务代码不读取 `HMACCOUNT` / `Hm_lvt_*` / `_ga`」的可验证场景；若后续要求严格无 cookie，可替换为自托管端点而不改 `track()` 调用点。
- **[仍非全量数据]** 百度统计可达性更好但仍会被广告拦截插件屏蔽 → 用两端比值判断覆盖度，避免把任一端当作真值。
- **[localStorage 不可用]** 隐私模式或配额满 → 全部读取与写入包在 try/catch，功能降级为「当前会话内可用」，界面不报错。
- **[与 acquisition change 冲突]** 两者都改 `DemoPage.tsx`、`Layout.tsx` → 串行落地，本 change 先行。
- **[收藏/分享增加交互面]** 按钮可能挤占页头 → 入口放在 `extra` 或侧栏底部，不进入首屏关键路径。

## Migration Plan

1. 布局：原理区下沉 + 页头压缩 + `KpiBar` 移动端两行，`verify:layout` 断言化并跑通。
2. 埋点：`index.html` 在域名守卫内内联 `hm.js?dbcf7bb635e68cc45a1013631b07a660`、`analytics.ts` 双端适配器 + 四个事件，确认本地与预渲染零请求。
3. 回访：`bookmarks.ts` + `RevisitBar` + 分享三层回退。
4. 更新 `ROADMAP.md` 第 7.3 节的落地状态。

回滚：三步互相独立，任一步可通过移除对应组件与 `extra` 插入点回滚；`index.html` 的 GA/Clarity 守卫不变。

## Open Questions

- 「最近浏览」入口放在左侧导航底部还是演示页侧栏底部，取决于 `Layout.tsx` 侧栏在移动端抽屉内的空间表现，可在实现时按实际排版决定。