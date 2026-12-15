# Tasks

## 1. 连接键改造（地基）

- [x] 1.1 把 `src/lib/demos.json` 31 条条目的 `topic` 字段改名为 `topicSlug`，值为对应章节的 slug，并确认 `node -e "require('./src/lib/demos.json')"` 可解析且每条都有非空 `topicSlug`
- [x] 1.2 修改 `src/lib/hubConfig.ts`：删除按标题查找的 `topicMetaByTitle`，新增按 slug 查找的 `topicMetaBySlug` 与 `topicTitleBySlug`，确认 `npx tsc --noEmit` 通过
- [x] 1.3 修改 `src/lib/hubs.ts` 的成员聚合与 `getHubByTopic`，改为按 `topicSlug` 匹配章节，确认 `npm run verify:layout` 全路由通过
- [x] 1.4 修改 `src/lib/Meta.tsx` 的兜底标题模板、面包屑章节层与成员计数，全部改为按 `topicSlug` 派生显示名，确认 3 个既有章节页的 `<title>` 与面包屑与改造前一致
- [x] 1.5 修改 `src/lib/relatedDemos.ts` 的同章节判定为 `topicSlug` 比较，确认同一演示的相关推荐在改造前后为同一组 3 条
- [x] 1.6 修改 `src/components/Layout.tsx` 的分组键与面包屑、`src/components/demo/DemoPage.tsx` 的章节链接，确认侧栏分组数量与改造前一致
- [x] 1.7 修改 `scripts/lib/hubs.js` 的 `deriveHubs` 与 `scripts/lib/questions.js` 的 `paper.topic`（改为从 `topics.json` 派生显示名），确认 `npm run sitemap` 仍产出 37 条
- [x] 1.8 修改 `scripts/seo-targets.js` 的 `SEO_FIELDS` 为含 `topicSlug` 与 `stage`，确认改动 `stage` 会出现在 `npm run seo:push --dry-run` 的变更清单中
- [x] 1.9 执行 `npm run build:prerender` 并比对改造前后的 37 页产物，确认除字段改名外页面内容零差异

## 2. 章节拆分与学段修正

- [x] 2.1 在 `src/lib/topics.json` 新增 `mechanics-senior`（title「力学」、stage「高中」、category「physics」）并撰写 intro，确认该章节 slug 可被 `topicMetaBySlug` 命中
- [x] 2.2 在 `src/lib/topics.json` 新增 `optics-senior` 与 `electromagnetism-senior`（title 分别为「光学」「电磁学」、stage「高中」）并撰写 intro，确认两个章节各只有 1 个成员
- [x] 2.3 把 `acid-base-salt` 的 `stage` 改为「高中」，确认 `acid-base-ph` 的学段一致性断言通过
- [x] 2.4 把 `pendulum-oscillation` 的 `topicSlug` 迁到 `mechanics-senior`，确认 `mechanics` 章节成员数从 9 降为 8
- [x] 2.5 把 `air-water-refraction` 的 `stage` 改为「高中」并迁到 `optics-senior`，确认 `optics` 章节成员数从 6 降为 5
- [x] 2.6 把 `magnet-coil-induction` 迁到 `electromagnetism-senior` 并改 `stage` 为「高中」，确认 `electromagnetism` 章节成员数从 7 降为 6
- [x] 2.7 把 `acid-base-ph` 的 `title` 改为高中口径（含「高中」）、`description` 前 80 字含主关键词、`keywords` 去掉「初中化学酸碱中和」换成高中词，确认 `npm run seo:check` 的 title 学段词与关键词断言通过
- [x] 2.8 把 `air-water-refraction` 的 `title` 改为高中口径（含「高中」）、`keywords` 把「初中物理光的折射作图」换成高中词，确认 `npm run seo:check` 通过
- [x] 2.9 确认 `npm run sitemap` 仍为 37 条、章节页仍为 3 个（`mechanics` 8 / `optics` 5 / `electromagnetism` 6 成员），三个高中章节此时各只有 1 成员不产出页面；3→4 的章节页变化留到 7.4 / 7.5 验收，且既有 3 个章节页 URL 未变化

## 3. 拆分页面实现

- [x] 3.1 复制 `src/demos/MotionGraph.tsx` 为 `src/demos/VtGraph.tsx` 并把 `SLUG` 改为 `vt-graph`，确认该组件保留 v-t 图与加速度滑块
- [x] 3.2 简化 `src/demos/MotionGraph.tsx` 为初中口径：删除加速度滑块与 v-t 图区，只保留 s-t 图与速度读数，确认页面不出现「加速度」「v-t」字样
- [x] 3.3 复制 `src/demos/FrictionInclinedPlane.tsx` 为 `src/demos/InclinedPlaneForceAnalysis.tsx` 并把 `SLUG` 改为 `inclined-plane-force-analysis`，确认该组件保留动摩擦因数与临界角读数
- [x] 3.4 简化 `src/demos/FrictionInclinedPlane.tsx` 为初中口径：删除动摩擦因数滑块、临界角读数与 `tanθ=μ` 判据，只保留摩擦力方向与影响因素，确认页面不出现「动摩擦因数」「临界角」「tanθ=μ」字样
- [x] 3.5 在 `src/App.tsx` 注册 `vt-graph` 与 `inclined-plane-force-analysis` 两条路由，在 `src/lib/demoIcons.tsx` 补两个图标，确认两个新路径可访问
- [x] 3.6 在 `src/lib/demos.json` 新增两条条目（`stage: "高中"`、`topicSlug` 指向 `mechanics-senior`、title 含「高中」、description 前 80 字含主关键词、keywords ≥ 8），确认 `npm run seo:check` 的两条新条目元数据断言通过
- [x] 3.7 新增 `src/lib/content/vt-graph.ts` 与 `src/lib/content/inclined-plane-force-analysis.ts`，各含 800–1500 字正文、`example`（题干 + 解析）、5 条独有 FAQ，并注册进 `src/lib/content/index.ts`，确认 `npm run seo:check` 的正文长度、FAQ 与例题断言通过
- [x] 3.8 修改 `src/lib/content/motion-graph.ts` 与 `src/lib/content/friction-inclined-plane.ts`，删掉高中专属表述并保留 800–1500 字与 FAQ ≥3，确认 `npm run seo:check` 通过
- [x] 3.9 比对两对页面（`motion-graph` 与 `vt-graph`、`friction-inclined-plane` 与 `inclined-plane-force-analysis`）的 FAQ，确认不存在逐字相同的问答对
- [x] 3.10 确认两个新页面的 `example` 与正文随预渲染进入 `dist/vt-graph/index.html` 与 `dist/inclined-plane-force-analysis/index.html`

## 4. 电磁学合并重划

- [x] 4.1 改写 `src/lib/content/electromagnetic-induction.ts` 为初中口径（电磁感应现象、右手定则、感应电流方向、发电机），确认正文 800–1500 字且 FAQ ≥3
- [x] 4.2 改写 `src/lib/content/magnet-coil-induction.ts` 为高中口径（楞次定律、法拉第定律、磁通量、感应电动势），确认正文 800–1500 字且 FAQ ≥3
- [x] 4.3 更新这两条条目的 `title`、`description`、`keywords`，确认 `npm run seo:check` 不再出现 `电磁感应`、`法拉第定律`、`楞次定律` 三条跨簇重复告警

## 5. 关键词重切与簇表

- [x] 5.1 把 `KEYWORD_OWNERS` 的 `受力分析`、`临界角`、`tanθ=μ` 改指到 `inclined-plane-force-analysis`，把 `v-t图像` 改指到 `vt-graph`，确认归属断言通过
- [x] 5.2 把 `inclined-plane-force-analysis` 与 `vt-graph` 追加进 `MECHANICS_CLUSTER`，确认两页的关键词受簇内唯一性断言约束
- [x] 5.3 重切四个页面的 `keywords`（两个初中版保留 `斜面摩擦`、`s-t图像`；两个高中版承接 `受力分析`、`临界角`、`tanθ=μ`、`v-t图像`），确认四个页面之间无任何重复关键词
- [x] 5.4 确认 `npm run seo:check` 全部通过且跨簇告警为 0 条（实际：电磁学 3 条告警已清零；仍余 `函数图像`、`化学方程式` 2 条，属数学/化学页既有重复，不在本 change 改动范围，已记入 `ROADMAP.md` §7.3 待排期）

## 6. 构建期断言

- [x] 6.1 在 `scripts/seo-check.js` 的 `auditDemoMetadata` 新增「`topicSlug` 存在且能在 `topics.json` 命中」断言，用临时把一条 `topicSlug` 改为不存在的值验证会失败并打印 slug
- [x] 6.2 新增「`stage` 取值属『初中』『高中』枚举」断言，用临时写入「初高中」验证会失败
- [x] 6.3 新增「`demo.stage` 与所属章节 `stage` 一致」断言，用临时把一条初中演示的 `stage` 改为「高中」验证会失败并打印两侧学段
- [x] 6.4 确认三项新断言与既有 title/关键词/描述断言共用同一次 `auditDemoMetadata` 遍历，不新增第二次遍历

## 7. 验收

- [x] 7.1 `npx tsc --noEmit` 通过
- [x] 7.2 `npm run seo:check` 全绿（含三项新断言与既有断言），电磁学跨簇告警 0 条（余 2 条属数学/化学页既有重复，见 5.4）
- [x] 7.3 `npm run verify:layout` 全路由通过
- [x] 7.4 `npm run build:prerender` 后确认演示页由 31 增至 33、章节页由 3 增至 4，抽查 `vt-graph` 与 `inclined-plane-force-analysis` 的 `<title>`、`educationalLevel` 为「高中」、例题文本写入静态 HTML
- [x] 7.5 `npm run sitemap` 确认条数由 37 增至 40（原计划写 39，实际 `mechanics-senior` 因补入 2 条高中页达到 3 成员门槛而产出 hub 页，故多 1 条），且既有 3 个章节页 URL 未变化
- [x] 7.6 `npm run og:image` 确认新增 2 张 OG 图且全部产出
- [x] 7.7 在 `ROADMAP.md` 更新章节清单（4 个章节页 + 2 个无页高中章节 + 其余 8 个不足 3 成员的章节）、力学成员拆分结果、`mechanics-senior` 处于最小成员数门槛线的说明，并记录三条待办：`add-mechanics-longtail-demos` 的关键词边界需重新确定、`add-mechanics-papers` 出卷口径需按拆分后确认、`upgrade-topic-hubs` 的力学章节内容需拆成两份

## Workflow follow-up

- 本 change 落地后，`layer-nav-by-stage` 才可以开始实施（它依赖 `topicSlug` 连接键与三个高中章节已存在）。
- 归档前确认 `ROADMAP.md` §8 已记录一次改动前的曝光/点击基线。