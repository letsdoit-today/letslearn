# Proposal

## Why

平台现有的 31 个互动演示只解决了「看懂原理」，缺少「动手检测」这一环。家长与老师需要的是能直接下载打印的专题练习题，而当前站点没有任何题目内容、公式渲染能力与打印排版能力。补齐这一环不需要后端：题目由作者以 Markdown 维护，构建期编译，产物随现有 GitHub Pages 静态部署一起发布。

## What Changes

- 新增题库内容源：`src/questions/<demo-slug>/*.md`，以 Markdown + frontmatter 维护题干、选项、答案与解析，公式用 LaTeX（数学 `$...$`，化学 `\ce{...}`）
- 新增构建期内容编译：把 Markdown 编译为带 HTML 的题目 JSON，公式在构建期由 KaTeX 预渲染为静态 HTML，运行时不加载公式 JS
- 新增试卷网页版 `/papers/<demo-slug>/`：按知识点（`demos.json` 的 slug）自动成卷，支持一道题挂多个知识点，答案与解析折叠展开
- 新增打印路由 `/papers/<demo-slug>/print/`，渲染在应用外壳之外，`noindex` 且不进 sitemap
- 新增构建期 PDF 产物 `dist/papers/<demo-slug>.pdf`，复用已有 puppeteer，只出题目卷（不含答案、不含分值）
- 新增打印排版能力：A4 `@page`、强制浅色主题、题干与书写区的分页绑定、填空行内横线与解答纵向书写区
- 新增演示页反向入口：演示页展示「本知识点练习」并链接到对应试卷与 PDF
- 修改站点 SEO 派生链：sitemap 与推送集合在 `demos.json` 之外纳入试卷 URL

不做：合集 PDF、答案卷、分值、账号与跨设备做题记录、在线判分。

## Capabilities

### New Capabilities

- `question-bank-content`: 题目源文件的组织约定、frontmatter 字段、构建期公式编译与题目数据模型
- `topic-paper-pages`: 按知识点自动成卷、一题多挂的归属规则、试卷网页版的展示与重复内容守卫
- `paper-print-layout`: 打印排版契约，含 A4 页面参数、浅色强制、分页策略与书写空白
- `paper-pdf-export`: 构建期 PDF 生成流水线，含字体就绪等待、页眉页脚与产物落位

### Modified Capabilities

- `search-index-submission`: URL 事实源从「仅 `demos.json`」扩展为「`demos.json` 加试卷 URL」，推送集合与 sitemap 的一致性要求随之覆盖试卷页

## Impact

- 新增目录 `src/questions/`、`src/pages/`、`scripts/lib/questions.js`
- 构建链：`package.json` 的 `build:prerender` 增加 PDF 生成步骤
- 新增依赖：`remark` / `remark-math` / `rehype-katex` / `katex`（构建期），运行时仅引入 `katex` 的 CSS 与字体
- 修改脚本：`scripts/prerender.js`（PDF 分支）、`scripts/gen-sitemap.js` 与 `scripts/seo-targets.js`（试卷 URL 派生）、`scripts/seo-check.js`（题目与卷的守卫校验）
- 修改应用：`src/App.tsx` 拆两层路由，打印路由移出 `Layout`
- 修改样式：`src/index.css` 新增 `@media print` 段
- 修改 CI：`.github/workflows/default.yml` 安装 `fonts-noto-cjk`