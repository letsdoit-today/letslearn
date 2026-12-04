# Tasks

## 1. 首屏可达性

- [x] 1.1 把 `DemoPage` 的 `principles` 与 `reference` 从工作台之前移入 `extra` 头部，保持两列排布与卡片结构不变
- [x] 1.2 压缩页头：标题保持单行、描述 `line-clamp-2`、面包屑与标题的垂直间距收紧，使画布顶边距内容区顶部 ≤120px
- [x] 1.3 在 `extra` 首块加一行「原理讲解 ↓」锚点提示，弥补讲解区下沉后的可发现性
- [x] 1.4 `KpiBar` 在 `<768px` 下改为两行横向滚动（每行 3 项），保持全部读数可访问且不重复
- [x] 1.5 `scripts/verify-layout.mjs`：把 `measureFirstScreen` 结果接入 `failures`；桌面 1366×768 断言 `fullyVisible && top <= 120`，移动 390×844 断言 `visibleRatio >= 0.6`，阈值提为文件顶部常量
- [x] 1.6 在全部 30 个路由上实测 `verify:layout`，记录仍踩线路由并逐页修正

## 2. 交互埋点（双写 GA4 + 百度统计）

- [ ] 2.1 前置：在「管理 → 网站列表」中定位 siteid `dbcf7bb635e68cc45a1013631b07a660` 的站点，核对域名是否为 `learn.letsdoit.today`；若不是则在站点行内「修改」而不是新建（新建会生成新 siteid）。注意百度统计没有「允许域名」拦截开关，域名只影响站点标识与代码安装检查
- [x] 2.2 修改 `index.html`：在守卫**之外**先执行 `window._hmt = window._hmt || []`（与第 68 行无条件建 `dataLayer` 同一范式），在 `location.hostname === 'learn.letsdoit.today'` 守卫**之内**内联加载 `https://hm.baidu.com/hm.js?dbcf7bb635e68cc45a1013631b07a660`；siteid 不引入 TS 常量（静态 HTML 无法 import TS，且该值与 GA ID 同属公开可见配置）
- [x] 2.3 新增 `src/lib/analytics.ts` 的 `track(name, params)`：先做域名守卫，再对两端各自判空上报——端 A 判 `typeof gtag === 'function'`，端 B 判 `Array.isArray(window._hmt)`（**不是**等 `hm.js` 加载完才 push，否则首屏早到事件会被丢弃）；任一端缺失时静默跳过且不抛错
- [x] 2.4 `_hmt` 队列设上限 20 条，超出丢弃最旧，避免 `hm.js` 被永久拦截时数组无界增长
- [x] 2.5 百度统计侧映射为 `_trackEvent(事件名, slug, label)`：label 承载滑块标识或 `来源:目标`，超长截断但保留 slug；确认两端事件名与 slug 逐字一致
- [x] 2.6 新增 `src/hooks/useEngagementEvents.ts`：`slider_change`（拖动结束触发一次）、`play_click`、`tir_reached`（会话内 Set 去重）、`hub_click`（来源与目标 slug）
- [x] 2.7 `tir_reached` 仅在具备全反射判定的光学演示注册，避免无关页面产生空事件
- [x] 2.8 事件参数只含 slug 类字段，确认无 `user_id` / `client_id` / `session_id` 等标识；确认 `analytics.ts` 与全部调用点均不读取 `HMACCOUNT` / `Hm_lvt_*` / `_ga`
- [x] 2.9 在本地 `localhost` 与 `npm run build:prerender` 下确认网络面板对 `googletagmanager.com` 与 `hm.baidu.com` 零请求，且静态 HTML 未新增脚本标签
- [x] 2.10 模拟 `hm.baidu.com` 被拦截或超时，确认 GA4 仍收到事件、页面无报错、滑块交互不受影响，且 `_hmt` 队列不超过 20 条
- [ ] 2.11 线上部署完成后，在百度后台对该站点执行「代码安装检查」（目标 URL 填 `https://learn.letsdoit.today/`），确认通过
- [ ] 2.12 线上验证 4 个事件同时出现在 GA4 实时报告与百度统计事件分析报告（百度侧有数小时级延迟，可先用「实时访客」确认连通）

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
- [ ] 4.6 记录两端同一事件的计数比值作为覆盖度基线，写入 `ROADMAP.md` 第 7.3 节，说明绝对值不可相加、只按「事件名 + slug」比对趋势（口径与空表已写入，实测值需线上流量满 7 天后回填）