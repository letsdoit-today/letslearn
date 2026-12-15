# Tasks

## 1. 依赖与题目编译

- [x] 1.1 在 `devDependencies` 中加入 `unified`、`remark-parse`、`remark-math`、`remark-frontmatter`、`rehype-katex`、`rehype-stringify`，并在 `dependencies` 中加入 `katex`；执行 `npm install` 后确认 `npm ls katex remark-math` 无缺失
- [x] 1.2 新增 `scripts/lib/questions.js`，实现题目文件扫描、frontmatter 解析、`demos[0] === 目录名` 校验、`id` 全局唯一校验、未知 slug 校验；验证方式：构造一个故意违反三种规则的临时题目集，运行脚本并确认三种错误信息都能指出具体文件
- [x] 1.3 在 `scripts/lib/questions.js` 中实现 Markdown 编译（remark-math + rehype-katex + mhchem），把 `{{blank}}` 编译为 `<span class="blank">` 并按 `blankWidth` 注入宽度；验证方式：对一道含行内公式、行间公式、`\ce{}` 与空白的样例题运行编译，检查产物 HTML 含 `katex` 结构且不含字面 `{{blank}}`
- [x] 1.4 新增 `scripts/gen-questions.js`，输出 `src/generated/questions/<slug>.json` 与 `index.json`（含 slug、题量、题型计数）；验证方式：运行 `node scripts/gen-questions.js` 后确认两处文件生成且 `index.json` 的题量与目录内文件数一致
- [x] 1.5 把 `src/generated/` 加入 `.gitignore`，并在 `package.json` 的 `dev`、`build`、`build:prerender` 前置 `node scripts/gen-questions.js`；验证方式：`npm run build` 成功，且干净检出（删除 `src/generated/`）后 `npm run build` 仍成功
- [x] 1.6 在 `src/lib/questions.ts` 中提供按 slug 读取卷数据的类型化访问层（含 `Question`、`Paper`、`QuestionIndex` 类型）；验证方式：`npm run build` 中 `tsc` 通过，且页面能取到样例卷数据

## 2. 试卷网页版

- [x] 2.1 新增试卷页组件，渲染卷首开场文本、按题型分组后的题目、题号按卷内顺序重新编号；验证方式：`npm run dev` 打开 `/papers/<样例 slug>/` 可见题目且题号从 1 连续递增
- [x] 2.2 为每道题实现默认折叠的答案与解析区块，解析 HTML 直接取自编译产物；验证方式：页面初始不显示答案，点击后显示，且解析中的公式为静态 KaTeX 结构
- [x] 2.3 在 `src/App.tsx` 中把路由拆成两层，使 `/papers/:slug/print/` 渲染在 `Layout` 之外，其余路由保持原样；验证方式：`npm run dev` 打开打印路由，页面不含侧边导航、面包屑与页脚
- [x] 2.4 在演示页关联区域新增「本知识点练习」入口，展示题量与 PDF 下载链接，题量不足时整块不渲染；验证方式：在有卷的演示页可见入口，在无卷的演示页确认无该区块且无空占位
- [x] 2.5 为每卷提供独立开场文本来源（题目目录内可选 `intro.md`，缺省时按卷名生成），并在 `index.json` 中暴露；验证方式：两卷分别渲染，确认开场文本互不相同

## 3. 打印排版与书写空白

- [x] 3.1 在 `src/index.css` 新增 `@media print` 段，声明 A4 `@page`、四边 20mm 页边距，并覆盖 `.dark` 下的前景与背景变量；验证方式：在深色主题下打开打印路由并预览，输出为白底深色文字
- [x] 3.2 实现行内空白样式 `span.blank`（`display:inline-block`、毫米宽度、基线对齐）与解答题纵向书写区 `div.write-line`（`border-bottom` 绘制横线）；验证方式：浏览器打印预览关闭背景图形后横线仍可见
- [x] 3.3 实现分页规则：题干块 `break-inside: avoid` 且 `break-after: avoid`，书写区 `break-inside: auto`，单行与行间公式 `break-inside: avoid`；验证方式：构造题干恰在页底的样例，确认题干整体换页且书写区可填满页面
- [x] 3.4 打印视图中图片改为立即加载，且不渲染答案与解析；验证方式：打印路由的 DOM 中图片无 `loading="lazy"`，且不含答案文本
- [x] 3.5 实现卷首姓名、班级、日期标记栏，并提供关闭开关；验证方式：默认渲染可见三项，配置关闭后不渲染该栏

## 4. 派生链与守卫

- [x] 4.1 在 `scripts/seo-targets.js` 中新增试卷 URL 派生，并把 `allUrls()` 扩展为首页 + demo 页 + hub 页 + 试卷页；验证方式：运行推送脚本的预演模式，确认输出包含试卷页且不含 `print/` 与 `.pdf`
- [x] 4.2 在 `scripts/gen-sitemap.js` 中追加试卷 URL 与按题目文件计算的 `lastmod`；验证方式：运行 `npm run sitemap` 后 `npm run sitemap:check` 通过
- [x] 4.3 在增量推送中处理 `src/questions/**` 与 `demos` 变化，把受影响 slug 的试卷页加入集合；验证方式：预演模式在模拟提交区间下输出对应试卷 URL
- [x] 4.4 在 `scripts/seo-check.js` 中加入三条守卫：两卷 Jaccard > 0.5 失败、单卷题量 < 5 失败、单题 `demos` 长度 > 3 警告；验证方式：分别构造触发样例，确认前两条使校验失败、第三条只产生警告
- [x] 4.5 在 `scripts/seo-check.js` 中加入打印路由与 PDF 不得进入 sitemap 的检查，并让「sitemap 过期」与「派生逻辑不一致」的错误信息可区分；验证方式：手工在 sitemap 中加入一条 `print/` URL，确认校验失败并给出可区分的提示
- [x] 4.6 重新生成并提交 `public/sitemap.xml`，确保 `npm run seo:check` 通过；验证方式：`npm run seo:check` 退出码为 0

## 5. PDF 导出与 CI

- [x] 5.1 在 `scripts/prerender.js` 的 `routes` 中追加试卷网页版与打印路由，打印路由附带 PDF 输出标记；验证方式：运行 `npm run build:prerender` 后 `dist/papers/<slug>/index.html` 与 `dist/papers/<slug>/print/index.html` 均存在
- [x] 5.2 实现 PDF 生成分支：等待 `document.fonts.ready` 后调用 `page.pdf()`，启用 `printBackground`、A4、20mm 边距、含页码与总页数的页脚；验证方式：打开产物 PDF，确认多页时页脚显示「页码 / 总页数」，表格与边框可见
- [x] 5.3 修正错误传播：PDF 生成失败时记录失败卷并把进程退出码置为非零；验证方式：临时把某卷打印路由改成必失败（如超时），确认构建以非零码结束并指出该卷，且其余卷 PDF 仍生成
- [x] 5.4 在 `.github/workflows/default.yml` 的构建步骤前安装 `fonts-noto-cjk`；验证方式：CI 构建产物的 PDF 中中文正常显示，无方框
- [x] 5.5 确认 `dist/papers/*.pdf` 随 `upload-pages-artifact` 上传且可下载；验证方式：构建后检查 `dist/papers/` 内容，并确认工作流仍只上传 `./dist`

## 6. 集成验证

- [x] 6.1 运行完整 `npm run build:prerender && npm run seo:check`，确认构建成功、sitemap 与派生一致、PDF 齐备；验证方式：两条命令退出码均为 0，且 `dist/papers/` 下卷数与 `index.json` 卷数一致
- [x] 6.2 校验一题多挂的端到端效果：某题 `demos` 含两个 slug 时，两卷页面与两份 PDF 均包含该题，且题号各自独立；验证方式：对照两卷网页与 PDF 逐题核对
- [x] 6.3 校验打印产物的内容边界：PDF 与打印路由均不含答案、解析与分值；验证方式：全文检索产物确认无答案文本与分值标记

## Workflow follow-up

- 待评审通过后归档该 change，并确认主 specs 中新增能力与 `search-index-submission` 的修改已正确合并。