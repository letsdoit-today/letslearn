# Tasks

## 1. 正文数据与渲染

- [x] 1.1 定义 `DemoContent` 类型与 `src/lib/content/index.ts` 的按 slug 查找入口，缺失 slug 时抛错并给出 slug 名
- [x] 1.2 编写首批 8 页正文（按 GA/搜索曝光最高的路由），每页含导语、3–5 段讲解、1 道例题、2–3 条误区、≥3 条 FAQ
- [x] 1.3 编写其余 22 页正文，口径与模板一致
- [x] 1.4 新增 `src/components/demo/DemoContent.tsx`，以 `data-demo-content` 标记正文区，标题层级从 `h2` 起，避免与页面 `h1` 竞争
- [x] 1.5 把正文渲染进 `DemoPage` 的 `extra` 插槽（顺序：`principles → 正文 → 相关演示`），确认正文区位于 `data-demo-row` 之后

## 2. FAQ 结构化数据

- [x] 2.1 在 `src/lib/Meta.tsx` 的 `buildDemoSEO` 中读取对应 `content` 模块，向 `jsonLd['@graph']` 追加 `FAQPage` 节点（`mainEntity` 由 `faq` 数组逐条映射）
- [x] 2.2 校验 `LearningResource` 与 `BreadcrumbList` 节点字段未因新增 FAQ 而改变，`seoCache` 仍命中
- [x] 2.3 确认 `FAQPage` 的问句与正文 FAQ 区块标题逐条一致（由 6.1 的校验项兜底）

## 3. 内链体系

- [x] 3.1 新增 `src/lib/relatedDemos.ts` 的 `getRelatedDemos(slug, count = 3)`：同 `topic` 优先、同 `category` 补齐、稳定排序、排除自身
- [x] 3.2 新增相关演示区块（卡片或链接列表，使用 `<Link>`），渲染在正文之后
- [x] 3.3 升级 `Layout.tsx` 的 `getBreadcrumb()` 为三段结构（首页 / 章节 / 演示），前两层可点击，末层纯文本
- [x] 3.4 在 `Meta.tsx` 的 `BreadcrumbList` 增加 position 2 的章节层，使 DOM 面包屑与 JSON-LD 一致

## 4. 章节 hub 页

- [x] 4.1 新增 `src/lib/topics.json`，为每个 `topic` 提供 `slug`、`title`、`intro`，不含成员清单
- [x] 4.2 新增 `src/lib/hubs.ts` 与 `scripts/lib/hubs.js`，从 `topics.json` + `demos.json` 派生 hub 路由集合（成员数 ≥3 才产出）
- [x] 4.3 新增 `src/components/TopicHub.tsx`，渲染章节标题、≥500 字聚合正文与成员列表，并在 `App.tsx` 注册 `/topic/<slug>/` 路由
- [x] 4.4 成员页与 hub 页双向互链：成员页面包屑章节层指向 hub，hub 页成员列表覆盖该 topic 全部演示

## 5. 构建链路扩展

- [x] 5.1 `scripts/gen-sitemap.js` 从 `scripts/lib/hubs.js` 追加 hub 路由，`lastmod` 仍按页计算
- [x] 5.2 `scripts/gen-og-image.js` 为每个 hub 页产出 `og-topic-<slug>.jpg`，缺图时报错退出
- [x] 5.3 `scripts/prerender.js` 的 `routes` 追加 hub 路由，确认 `dist/topic/<slug>/index.html` 含成员列表静态文本
- [ ] 5.4 重新生成 sitemap 与 OG 图，并执行 `npm run seo:push` 推送新增 URL

## 6. 校验与监控

- [x] 6.1 `scripts/seo-check.js` 新增：验证文件存在性、正文中文字符数 ≥800、主关键词密度 ≤5/千字、`FAQPage` 节点存在且问答 ≥3
- [ ] 6.2 在 `public/` 放置 Google Search Console 验证文件，确认 `dist/` 构建产物保留且内容逐字一致
- [x] 6.3 在 `ROADMAP.md` 新增搜索侧指标周记录表（日期 / 曝光 / 点击 / CTR / 已编入索引 / 已抓取未编入索引），缺数据标注「无数据」
- [x] 6.4 比对 `dist` 实际产出的 hub 目录与派生集合是否一致，验证双份派生逻辑无漂移

## 7. 文案一致性

- [x] 7.1 统一 `index.html` 与 `Dashboard` 中的学科表述，与当前已上线学科集合一致
- [x] 7.2 更新 `ROADMAP.md` 中本 change 的落地状态

## 8. 验收

- [x] 8.1 `npm run lint`、`npm run typecheck` 通过
- [ ] 8.2 `npm run seo:check` 全绿（含新增四项校验）——当前仅剩 GSC 验证文件一项未通过，见 6.2
- [x] 8.3 `npm run verify:layout` 全路由通过，确认新增正文与内链未破坏同屏约束
- [x] 8.4 `npm run build:prerender` 后抽查 3 个演示页与 1 个 hub 页，确认正文、FAQ JSON-LD、内链、成员列表均出现在静态 HTML 中