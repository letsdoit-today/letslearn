# Tasks

## 1. 首屏可达性

- [x] 1.1 把 `DemoPage` 的 `principles` 与 `reference` 从工作台之前移入 `extra` 头部，保持两列排布与卡片结构不变
- [x] 1.2 压缩页头：标题保持单行、描述 `line-clamp-2`、面包屑与标题的垂直间距收紧，使画布顶边距内容区顶部 ≤120px
- [x] 1.3 在 `extra` 首块加一行「原理讲解 ↓」锚点提示，弥补讲解区下沉后的可发现性
- [x] 1.4 `KpiBar` 在 `<768px` 下改为两行横向滚动（每行 3 项），保持全部读数可访问且不重复
- [x] 1.5 `scripts/verify-layout.mjs`：把 `measureFirstScreen` 结果接入 `failures`；桌面 1366×768 断言 `fullyVisible && top <= 120`，移动 390×844 断言 `visibleRatio >= 0.6`，阈值提为文件顶部常量
- [x] 1.6 在全部 30 个路由上实测 `verify:layout`，记录仍踩线路由并逐页修正

## 2. 交互埋点（三端分工：GA4 事件真值 + Clarity 可达性参照 + 百度仅 PV）

- [ ] 2.1 前置：核对百度站点列表中的域名是否为 `learn.letsdoit.today`（仅影响 PV 站点标识与代码安装检查，不影响事件验证）；确认 Clarity project id `zj81ic7h4z` 的桩与脚本已在 `index.html` 守卫内
- [x] 2.2 `index.html` 保留百度 `hm.js`（`dbcf7bb635e68cc45a1013631b07a660`）作为页面级 PV（已就绪）；已移除 `window._hmt = window._hmt || []` 的队列先行初始化——页面代码不再向 `_hmt` push，`hm.js` 自行管理队列
- [x] 2.3 改写 `src/lib/analytics.ts` 的 `track(name, params)`：域名守卫后对两端各自判空——端 A 判 `typeof gtag === 'function'` 并带全部参数；端 B 判 `typeof window.clarity === 'function'`，先 `clarity('set','slug',slug)` 再 `clarity('event',name)`；任一端缺失时静默跳过且不抛错
- [x] 2.4 队列上限从 `_hmt` 迁移到 `clarity.q`：保留 `Array.isArray` 判断（`clarity.q` 首次调用前是 `undefined`），上限 20 条、超出丢最旧
- [x] 2.5 Clarity 侧只发事件名、slug 走会话级标签：`setSlugTag` 用模块级 `taggedSlug` 去重，先 set 后 event；确认 GA4 与 Clarity 事件名逐字一致，不生成 `slider_change_<slug>` 派生名，`hub_click` 的 from/to 只走 GA4
- [x] 2.6 新增 `src/hooks/useEngagementEvents.ts`：`slider_change`（拖动结束触发一次）、`play_click`、`tir_reached`（会话内 Set 去重）、`hub_click`（来源与目标 slug）
- [x] 2.7 `tir_reached` 仅在具备全反射判定的光学演示注册，避免无关页面产生空事件
- [x] 2.8 隐私验收：`grep -r "identify" src/ index.html` 为空；事件参数键只含 `slug` / `slider` / `to`；`clarity('set')` 唯一标签键为 `slug`；`analytics.ts` 与调用点不读取 `_clck` / `_clsk` / `_ga` / `HMACCOUNT` / `Hm_lvt_*`
- [ ] 2.9 本地 `localhost` 与 `npm run build:prerender` 下确认对 `googletagmanager.com`、`clarity.ms`、`hm.baidu.com` 零请求，且静态 HTML 未新增脚本标签
- [ ] 2.10 模拟 `clarity.ms` 被拦截或超时，确认 GA4 仍收到事件、页面无报错、交互不受影响，且 `clarity.q` 不超过 20 条；再模拟 `hm.baidu.com` 被拦截，确认两端事件均不受影响
- [x] 2.11 确认 `src/lib/analytics.ts` 与 `index.html` 中不存在 `_trackEvent` 调用（百度免费版已不支持自定义事件）
- [ ] 2.12 线上验证 4 个事件出现在 GA4 实时报告与 Clarity Events 面板，且 Clarity 会话带 `slug` 标签；百度侧只新增页面访问记录、不新增事件
- [ ] 2.13 实现前人工核对 Clarity 官方 API 文档（事件名字符上限、每会话标签键数量、自定义事件是否需面板预注册）；本次只用一个 `slug` 标签键，即便键数上限很小也不受影响
- [ ] 2.14 线上部署后确认百度统计 PV 仍在增长：已移除 `window._hmt = window._hmt || []`，改由 `hm.js` 自行建队列，若发现 PV 归零则恢复该行（不影响 GA4 / Clarity 事件链路）

## 3. 回访机制

- [x] 3.1 新增 `src/lib/bookmarks.ts`：`ld:bookmarks:v1` 与 `ld:recent:v1` 的读写封装，全部包 try/catch，失败静默降级
- [x] 3.2 新增 `src/components/demo/RevisitBar.tsx`：收藏切换（已收藏/未收藏两态）、分享、最近浏览
- [x] 3.3 分享实现三层回退：`navigator.share` → `navigator.clipboard.writeText` → 选中文本提示手动复制；文案复用 `buildDemoSEO` 的 `title` 与 `canonical`
- [x] 3.4 最近浏览最多保留 10 条、新在前，进入演示页时写入，`RevisitBar` 可跳回上一演示
- [x] 3.5 把 `RevisitBar` 放入 `extra` 或侧栏底部（按移动端抽屉排版实测决定），确保不进入首屏关键路径
- [x] 3.6 确认收藏状态读取不阻塞画布首绘：首次渲染为占位，`useEffect` 内读取后填充

## 4. 收尾与验收

- [x] 4.1 更新 `ROADMAP.md` 第 7.3 节：勾掉已落地的首屏与埋点项，保留仍待排期议题
- [x] 4.2 `npm run lint`、`npm run typecheck` 通过（仓库未提供这两个脚本，等价执行 `npx tsc --noEmit`，退出码 0）
- [x] 4.3 `npm run verify:layout` 全路由通过（含新增首屏断言）
- [x] 4.4 `npm run build:prerender` 通过，确认预渲染产物与埋点、收藏功能无相互干扰
- [x] 4.5 在隐私模式（localStorage 不可用）下验证收藏与最近浏览不报错、不弹窗
- [ ] 4.6 记录 `GA4 : Clarity` 同一事件的计数比值作为 GA4 可达率基线，写入 `ROADMAP.md` 第 7.3 节，说明比值读作「GA4 丢失率」、绝对值不可相加、只按「事件名 + slug」比对趋势；百度 PV 单列作访问量级参考，不可与事件数相比（口径与空表已写入，实测值需线上流量满 7 天后回填）