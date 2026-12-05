# Design

## Context

现状约束（动机见 `proposal.md`）：

- `DemoPage` 的 DOM 顺序是：`CardHeader`（h1 + 描述）→ `principles` 两列网格 → `reference` 单行 → `data-demo-row`（画布 + 侧栏）→ `extra`。画布之上叠了标题、描述与整块讲解区，这是首屏看不到画布的直接原因。
- 画布样式为 `max-h-[calc(100vh_-_12rem)]`，高度随视口与宽度变化；`KpiBar` 在画布列内、画布下方。
- `scripts/verify-layout.mjs` 已有 `measureFirstScreen()`，当前输出「画布顶边距视口顶部」与「完整进入首屏 / 可见比例」两项，但只作为报告，不参与失败判定。
- `index.html` 内联脚本已用 `location.hostname === 'learn.letsdoit.today'` 守卫 GA4 与 Clarity，域名守卫的范式已经存在，但页面代码没有任何事件上报封装。
- GA4 的服务器在境外且在国内常被阻断，现有行为数据因此是偏样本：只有能连上的那批用户被统计，而这批人往往不是要优化的对象。
- Clarity 的服务器同样在境外，但与 GA4 不同，它在国内**未被阻断**（延迟可能高于百度统计），因此能覆盖国内大部分访客——这正是它取代百度统计作为事件对照端的依据。
- 百度统计免费版已取消自定义事件能力，只剩页面级 PV/UV/来源；`hm.js` 仍保留，作为国内访问量的独立量级校验，不再承载任何事件。
- Clarity 的自定义事件接口只接受事件名（`clarity('event', name)`），没有 GA4 那样的任意键值参数；`clarity('set', key, value)` 是**会话级**标签而非事件属性，且后写覆盖前写。附加参数只能由 GA4 承载。
- 现有 `demo-workspace-layout` spec 明确要求「原理讲解通栏呈现且位于工作台之前」，与首屏约束直接冲突；本 change 以 RENAMED + MODIFIED 的方式把它改为「位于工作台之后」。
- 站点无账号体系、无后端，`localStorage` 是唯一可用的持久化载体。

## Goals / Non-Goals

**Goals:**
- 让画布在未滚动首屏内可见，且不通过缩小画布达成。
- 用 4 个事件把「看一眼」与「真玩过」区分开，按三端分工上报（GA4 事件真值 / Clarity 可达性参照 / 百度仅页面级 PV），且不携带任何身份信息。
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

### 2. 埋点封装为 `src/lib/analytics.ts`，三端适配器 + 域名守卫下沉到函数内

```
track(name, params)
  ├─ 守卫：hostname !== 'learn.letsdoit.today' → return
  ├─ 端 A（GA4）：typeof gtag === 'function' ? gtag('event', name, params) : skip
  ├─ 端 B（Clarity）：typeof clarity === 'function'
  │      ? (setSlugTag(slug); clarity('event', name)) : skip
  └─ 端 C（百度）：不参与事件，仅 `hm.js` 自带页面级 PV
```

**三端分工**：GA4 承载事件与全部参数，是事件级分析的唯一真值；Clarity 只承载事件名与会话级 `slug` 标签；百度统计不再被页面代码触碰。

**Clarity 不需要队列先行**：`index.html` 在守卫内**同步**创建了 `clarity` 桩（`c[a] = c[a] || function(){ (c[a].q = c[a].q || []).push(arguments); }`），它比 `main.tsx` 的模块执行更早，线上首个事件到达时函数必然存在，不存在 `_hmt` 那种「异步脚本未就位、首屏事件被丢」的问题。守卫只在线上域名下建桩，因此本地与预渲染里 `window.clarity` 为 `undefined`，`typeof` 判断天然为 false，域名守卫之外还多一层自然隔离。

**队列上限要迁移**：`clarity.q` 在首次调用前是 `undefined` 而不是空数组（桩里的 `c[a].q = c[a].q || []` 只在被调用时才建），因此 `capQueue` 的 `Array.isArray` 判断必须保留，只把目标从 `_hmt` 换成 `clarity.q`；上限 20 条、超出丢最旧的决策原样继承——桩若被广告拦截插件永久屏蔽，`q` 会随会话持续增长。

**`_hmt` 队列先行初始化可以删除**：页面代码不再向 `_hmt` push，`hm.js` 自己会管理它的队列；`window._hmt = window._hmt || []` 这行不再需要，避免留下「页面在推百度事件」的误导性残留。

理由一：`index.html` 的守卫只保证**脚本不加载**，若页面代码直接调 `gtag(...)`，在 `window.gtag` 存在（dataLayer 已初始化）时会向 `dataLayer` 推入数据但无上报，行为不可观测。把守卫收敛到一个函数，页面组件只调 `track`，本地与预渲染天然静默。

理由二：GA4 与 Clarity 是两个独立的加载成败点，任一端的失败率都不为零。两端各自判空、互不阻塞，一端缺失时另一端照常上报，且不抛错。

百度统计 siteid 为 `dbcf7bb635e68cc45a1013631b07a660`，Clarity project id 为 `zj81ic7h4z`。两者都只被 `index.html` 的脚本地址使用，**内联在守卫块内**，不建 TS 常量：静态 HTML 无法 import TS 模块，而现有 GA ID `G-05M3KZSTCY` 也是内联的，保持同一范式即可。这两个值与 GA 测量 ID 一样会出现在每个页面的源码里，属公开配置而非机密。

**域名不是白名单开关**：百度统计没有「允许域名」这类拦截配置，站点列表里的域名只用于报表里的站点标识与「代码安装检查」。因此域名填错不会导致 PV 被拒，只会让代码安装检查不通过——它已不再影响事件验证。

四个事件在 `src/hooks/useEngagementEvents.ts` 内绑定，`slider_change` 用「拖动结束」而非 `change` 逐帧触发（`ParamSlider` 已有受控回调），`tir_reached` 用会话内 Set 去重。

### 3. Clarity 侧只发事件名，slug 走会话级标签

Clarity 的事件接口只接受事件名，附加信息只能通过会话级标签承载：

```
clarity('set', 'slug', 'convex-lens')   ← 进入演示页时设置一次
clarity('event', 'slider_change')       ← 事件只带名字
```

`setSlugTag` 在模块级记住上次设置的值（`taggedSlug`），同一 slug 不重复 set；换页时再 set 一次。必须先 set 后 event，让回放从第一个事件起就能按 slug 筛。

**方案取舍**：

| 方案 | Clarity 里怎么带 slug | 事件级 slug 计数 | 结论 |
| --- | --- | --- | --- |
| A. 事件名 + 会话标签 | `set('slug')` + `event(name)` | 只能按会话标签筛 | **采用** |
| B. slug 编进事件名 | `slider_change_convex_lens` | 可以 | 弃用：会膨胀到 90–120 个事件名，`hub_click` 的「来源→目标」组合更会爆炸 |
| C. 只发事件名 | 不设标签 | 无 | 弃用：回放里失去 demo 上下文 |

**三个已知代价，写进 spec 而不回避**：

1. **标签是会话级、后写覆盖前写**：一次浏览切了 3 个 demo，标签只剩最后一个。Clarity 只回答「这个会话玩过哪个 demo」，不回答「每个 demo 各触发多少次」。
2. **`hub_click` 的 from/to 无处安放**：只有一个 `slug` 键，`slug=from` 会设，`to` 不设。`hub_click` 在 Clarity 只留事件名，from/to 明细只走 GA4——不为此再开第二个标签键。
3. **Clarity 的 Events 面板没有标签维度**：无法按 slug 分组事件。交叉分析以 GA4 为唯一真值，Clarity 只用于回放与按 demo 筛会话。

备选方案「把 params JSON 序列化塞进标签」会让标签值变成不可读的自由文本，且仍受单值覆盖限制，弃用。

### 4. 隐私条款只保留可执行的三条禁令

原 spec 的「MUST NOT 上报…任何可跨会话关联的持久 ID」与「业务代码不产生、不携带任何标识」都是无法机械验证的自我承诺：前者与供应商 cookie 冲突，后者在禁掉身份注入接口后已无对象可约束。修订后只保留三条各自对应一个检查动作的禁令：

- **禁止身份注入**：MUST NOT 调用 `clarity('identify', ...)` 或任何等价的用户 ID 注入接口（`grep -r "identify" src/ index.html` 为空即通过）。`identify` 是 Clarity 唯一用业务侧数据主动构造身份的入口，会把跨会话录制合并到一个人身上；本站无账号体系，任何 `identify` 调用都必然凭空造身份。它还会改变 Clarity 的会话切分与去重规则，直接破坏「GA4 : Clarity 比值 = GA4 可达率」这一诊断口径。
- **参数与标签白名单**：事件参数键 MUST 限定为 slug 类字段（`slug` / `slider` / `to`）；`clarity('set')` 的标签值 MUST 属于非个人标识白名单（当前仅 `slug`）。这一条覆盖 GA4 的任意键值参数，是删除笼统承诺后的唯一兜底，因此它是该 requirement 的主断言而非附列场景。
- **不读取第三方 cookie**：业务代码 MUST NOT 读取 `_clck` / `_clsk` / `_ga` / `HMACCOUNT` / `Hm_lvt_*`，MUST NOT 将其拼入事件参数。

供应商在客户端自行写入的匿名 cookie 属供应商行为，本条不再论证其正当性——因为「我们不产生标识」这个需要辩护的前提已被删除。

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
- **[三端口径不可相加]** GA4、Clarity 与百度统计的会话、访客定义各不相同，事件数不能相加，也不能与百度 PV 相比 → 事件级只按「事件名 + slug」比对 GA4 与 Clarity 的相对趋势，百度只做访问量级校验。
- **[GA4 : Clarity 比值的语义]** 两端都境外，但 Clarity 国内未被阻断、GA4 常被阻断 → 该比值应读作「GA4 的丢失率」而非「两端覆盖度对比」；比值稳定说明 GA4 可达率稳定，比值升高说明更多访客只能被 Clarity 记录。
- **[会话标签被覆盖]** Clarity 标签是会话级、后写覆盖前写，一次浏览切多个 demo 时只剩最后一个 → 明确 Clarity 不承担「每个 demo 各触发多少次」的计数职责，该口径以 GA4 为唯一真值，并写进 spec 避免误读。
- **[`hub_click` 的 to 无标签可放]** 只有一个 `slug` 键 → `hub_click` 在 Clarity 只发事件名，from/to 明细只走 GA4，不为单个事件增加标签键。
- **[百度统计需域名与安装检查]** siteid 已确认（`dbcf7bb635e68cc45a1013631b07a660`），但站点列表里的域名需核对为 `learn.letsdoit.today`，代码安装检查须等线上部署后才能通过 → 只影响百度 PV 的站点标识与安装检查，不再影响事件验证。
- **[队列无界增长]** Clarity 桩被拦截插件永久屏蔽时 `clarity.q` 持续累积 → 上限 20 条、超出丢最旧；本地因域名守卫不建桩，不会增长。
- **[禁止 `identify` 会挡住未来的登录功能]** 若将来引入账号与跨设备进度，本禁令会与需求冲突 → 那是它该做的事：逼出一次显式 spec 修订（补同意流程、改留存条款、重算比值口径），而不是让代码先漂移、文档后追认。
- **[仍非全量数据]** Clarity 可达性优于 GA4，但仍会被广告拦截插件屏蔽 → 用 GA4 : Clarity 比值读出 GA4 丢失率，不把任一端当作真值。
- **[Clarity 官方限制未核实]** 事件名字符上限、每会话标签键数量、自定义事件是否需在面板预先注册，均未能从官方文档确认（多轮抓取失败）→ 实现前人工核对一次 [Clarity API 文档](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-api)；方案只用一个 `slug` 标签键，即便键数上限很小也不受影响。
- **[localStorage 不可用]** 隐私模式或配额满 → 全部读取与写入包在 try/catch，功能降级为「当前会话内可用」，界面不报错。
- **[与 acquisition change 冲突]** 两者都改 `DemoPage.tsx`、`Layout.tsx` → 串行落地，本 change 先行。
- **[收藏/分享增加交互面]** 按钮可能挤占页头 → 入口放在 `extra` 或侧栏底部，不进入首屏关键路径。

## Migration Plan

1. 布局：原理区下沉 + 页头压缩 + `KpiBar` 移动端两行，`verify:layout` 断言化并跑通。
2. 埋点：`analytics.ts` 改为三端适配器（GA4 全参数 / Clarity 事件名 + `slug` 标签 / 百度不参与），`_hmt` 推送与队列上限迁移到 `clarity.q`，四个事件不变；确认本地与预渲染对 `googletagmanager.com`、`clarity.ms`、`hm.baidu.com` 的请求行为符合预期。
3. 回访：`bookmarks.ts` + `RevisitBar` + 分享三层回退。
4. 更新 `ROADMAP.md` 第 7.3 节的落地状态与基线口径。

回滚：三步互相独立，任一步可通过移除对应组件与 `extra` 插入点回滚；`index.html` 的 GA/Clarity 守卫不变。

## Open Questions

- 「最近浏览」入口放在左侧导航底部还是演示页侧栏底部，取决于 `Layout.tsx` 侧栏在移动端抽屉内的空间表现，可在实现时按实际排版决定。