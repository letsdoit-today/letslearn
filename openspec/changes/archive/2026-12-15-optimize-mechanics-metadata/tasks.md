# Tasks

## 1. 元数据事实源

- [x] 1.1 在 `src/lib/demos.json` 为 31 条条目补 `stage`：逐条按内容学段判定，缺省写「初中」，确认 JSON 可被 `src/lib/Meta.tsx` 正常读取
- [x] 1.1b 复核 `pendulum-oscillation` 的学段：其正文与画布都在简谐振动层面（回复力、等时性、`T=2π√(l/g)`），属高中内容，MUST 标 `stage: "高中"`；确认该页 `educationalLevel` 渲染为「高中」。若最终决定仍标「初中」，必须在 `ROADMAP.md` 记录该偏差与理由
- [x] 1.2 为 9 个力学演示重写 `title`（学段 + 装置 + 问法 + 交互特征），确认 `npm run dev` 下每个页面 `<title>` 含学段词与站点名且不重复品牌
- [x] 1.3 为其余 22 个演示补 `title`，确认 `npm run seo:check` 的「缺少 title」断言从 24 条降为 0
- [x] 1.4 清理 `keywords` 中的「物理力学」「物理光学」「物理电磁学」「初中物理力学」「初中物理电磁学」「初中化学」「初中生物」「初中数学」等学科级泛词并补学段修饰词，确认每条不少于 8 条且无黑名单命中
- [x] 1.5 重写 9 个力学页的 `description` 首句，使主关键词落在前 80 字内，确认 `npm run seo:check` 的描述首句断言通过
- [x] 1.6 按关键词归属表分配 9 个力学页的 `keywords`：`pressure` 承接「压力」「压强」「p=F/S」「p=ρgh」「深度与压强」；`buoyancy` 承接「浮力」「阿基米德原理」「排开液体」「浮沉条件」；`friction-inclined-plane` 承接「斜面摩擦」「临界角」「tanθ=μ」「受力分析」；`pulley` 承接「滑轮组」「绳段数」「机械效率」；`lever-balance` 承接「杠杆平衡」「力臂」；`work-energy` 承接「功」「功率」「机械能」；`motion-graph` 承接「s-t图像」「v-t图像」；`falling-ball` 承接「球体落入液体」「流体阻力」；`pendulum-oscillation` 承接「单摆」「简谐振动」「周期公式」。确认 9 页之间无任何重复词

## 2. 标题与结构化数据派生

- [x] 2.1 修改 `src/lib/Meta.tsx` 的兜底标题模板为含 `stage` 的写法，确认未写 `title` 的条目渲染出的标题仍含学段词
- [x] 2.2 把 `LearningResource.educationalLevel` 改为由 `stage` 派生，确认任一演示页 JSON-LD 不再出现「初中 / 高中」
- [x] 2.3 确认 `seoCache` 仍按 slug 命中，且 `BreadcrumbList` 与 `FAQPage` 节点字段未变（抽查 3 个页面）

## 3. 典型例题字段

- [x] 3.1 在 `src/lib/content/index.ts` 的 `DemoContent` 类型新增可选 `example`（题干 `stem` + 解析 `analysis`），确认 `npm run typecheck` 通过
- [x] 3.2 在 `src/components/demo/DemoContent.tsx` 渲染「典型例题」区块，位置在 `sections` 之后、`misconceptions` 与 FAQ 之前，确认 `npm run verify:layout` 全路由通过
- [x] 3.3 为 9 个力学页各补 1 道典型例题，确认 `npm run seo:check` 的字数上下限仍全部通过
- [x] 3.4 对加入例题后超出 1500 字的页面压缩讲解段落，确认 `npm run seo:check` 无「正文过长」项

## 4. 正文与 FAQ 补写

- [x] 4.1 把 9 个力学页的 FAQ 从 3 条扩到 5 条，只加该页独有的问答（如浮力页加「冰块融化后液面如何变化」），确认 `npm run seo:check` 的 FAQ 断言通过
- [x] 4.2 抽查任意两个力学页的 FAQ，确认不存在逐字重复的问答对

## 5. 构建期校验

- [x] 5.1 在 `scripts/seo-check.js` 新增「`title` 存在且含学段词」断言，用临时删除一条 `title` 的方式验证会失败并打印 slug
- [x] 5.2 新增「`keywords` 不含泛词黑名单」断言，用临时插入「物理力学」验证会失败
- [x] 5.3 新增「主关键词跨页唯一」断言，用临时复制一条 `name` 验证会失败并列出两个 slug
- [x] 5.4 新增「力学簇内关键词归属唯一」断言：维护 `MECHANICS_CLUSTER` 与 `KEYWORD_OWNERS` 两张常量表，簇内重复词报错、`KEYWORD_OWNERS` 指定词必须由对应 slug 声明，跨簇重复只告警。用临时给两个力学页加同一个词验证会失败
- [x] 5.5 新增「`description` 前 80 字含主关键词」断言，用临时替换一条描述验证会失败
- [x] 5.6 新增「力学 9 页必须提供 `example`」断言，确认缺例题时失败、补齐后通过

## 6. 验收

- [x] 6.1 `npm run lint` 与 `npm run typecheck` 通过（仓库未配置 lint，以 `npx tsc --noEmit` 作为 typecheck 口径）
- [x] 6.2 `npm run seo:check` 全绿（含新增六项断言与既有正文/FAQ/推送集合断言）
- [x] 6.3 `npm run verify:layout` 全路由通过，确认例题区块未挤压同屏高度
- [x] 6.4 `npm run build:prerender` 后抽查 3 个力学页，确认 `<title>`、`educationalLevel`、例题文本均出现在静态 HTML 中
- [x] 6.5 `npm run sitemap` 与 `npm run og:image` 后确认 `public/sitemap.xml` 条数未变、OG 图全部产出
- [x] 6.6 在 `ROADMAP.md` 更新「无 title 条目数」与力学页标题清单，确认与 `demos.json` 实际一致；同时记一条待办：跨簇重复词（`电磁感应`/`法拉第定律`/`楞次定律`/`函数图像`/`化学方程式`）待后续内容梳理处理

## Workflow follow-up

- 归档前确认 `grow-search-acquisition` 的 `content-depth` delta 与本 change 的例题字段在字数口径上一致（例题计入 800–1500 字）。
- 改动上线 2–4 周后回填 `ROADMAP.md` §8 的曝光/点击基线，再决定是否继续扩写其余 22 页的例题。