# Design

## Context

动机与范围见 `proposal.md`。影响实现方式的既有约束：

- 构建链是 `tsc && gen-sitemap && vite build && prerender`（`build:prerender`），`prerender.js` 已经起 `vite preview`、探测系统 Chrome、按路由写 `dist/<path>/index.html`
- `prerender.js` 的循环对单路由异常只打印错误并继续，最终进程仍以 0 退出
- `dist/` 不进 git（`.gitignore` 第 90 行），CI 只上传 `./dist`
- CI 先跑 `seo:check`，它读取**已提交的** `public/sitemap.xml`，并把 `seo-targets.js` 的 `allUrls()` 与 sitemap 逐条精确比对（多一条也算错）
- `seo-targets.js` 的 `allUrls()` = 首页 + 全部 demo 页 + 全部 hub 页，`gen-sitemap.js` 独立地从 `demos.json` 与 `hubs` 构建 sitemap，两者是两套派生逻辑但必须结果一致
- `App.tsx` 是单一 `<Layout><Routes>…</Routes></Layout>`，路由表由 `demos.json` 与 `hubs` 派生
- `src/index.css` 用 HSL 变量定义 `:root` 与 `.dark` 两套主题，没有任何打印样式
- `demo.path` 被 `readDemos()` 强制等于 `slug`，因此 demo 页 URL 恒为 `/<slug>/`

## Goals / Non-Goals

**Goals:**

- 一套题目内容，两个渲染目标（网页版、打印版），零手工清单
- PDF 与内容同步，构建期产出，随 `dist` 发布
- 新增试卷 URL 后，sitemap、推送集合、`seo:check` 三者仍然自洽

**Non-Goals:**

- 不做在线判分、错题本、账号体系
- 不做合集 PDF、答案卷、分值
- 不改造现有 31 个演示的正文结构，只在其页面底部追加一个入口区块
- 不引入运行时 Markdown 解析或运行时公式渲染

## Decisions

### D1. 归属由 frontmatter `demos[]` 声明，目录名只做组织与校验

一题多挂使「目录名唯一决定归属」不成立，因此归属改由 frontmatter 声明，同时用 `demos[0] === 目录名` 保留人类可读的文件组织。

- 校验点放在构建期的题目编译步骤，失败即中断
- 归属是**集合**，题目出现在每个 `demos` 成员对应的试卷中

替代方案：`related` 软链接 + 单一归属。放弃原因是用户明确要求「同一题出现在不同知识点的试卷页」，软链接只能做交叉推荐，做不到真正出现。

替代方案：独立试卷清单（`papers.json` 列出每卷题目）。放弃原因是它会成为第二份需要与题目手工对齐的事实源，几百题之后必然漂移。

### D2. 公式在构建期编译成静态 HTML

用 `remark-parse` + `remark-math` + `rehype-katex` 编译，启用 mhchem。运行时只引 `katex/dist/katex.min.css` 与 woff2 字体，不引 KaTeX JS。

- 好处：首屏无公式 JS 开销；prerender 产出的 HTML 里公式已是真实结构，可被索引；PDF 里公式是矢量字形
- 替代方案：运行时 KaTeX（体积与首屏成本都高，且 prerender 抓不到已渲染的公式）；MathJax（体积更大、异步，且 mhchem 与 KaTeX 同级可用）；公式截图（不可检索、不可复制、打印糊）

### D3. 编译产物按卷分片，生成 `questions.json` 索引 + 每卷一个分片

编译步骤产出：

```
src/generated/questions/<slug>.json     每卷题目数组（含已编译的 HTML）
src/generated/questions/index.json      卷清单：slug、题量、各题型数量、开场文本
```

`src/generated/` 加入 `.gitignore`，由构建期生成。运行时按需 `import` 当前卷分片，避免几百题全量进主包。

由于产物不提交，生成步骤必须排在 `tsc` 与 `vite` 之前（`dev` 与两条 build 脚本都要前置 `node scripts/gen-questions.js`），否则干净检出时类型检查会因缺少 JSON 模块而失败。

替代方案：单一 `questions.json`。几百题时主包会明显变重，且与现有「按路由懒加载演示组件」的取向不一致。

### D4. PDF 复用现有 `prerender.js` 的浏览器实例与预览服务

在 `routes` 中为每卷追加两条：`/papers/<slug>/`（写 HTML）与 `/papers/<slug>/print/`（写 HTML + 生成 PDF）。生成 PDF 的流程：

```
goto(print 路由) -> waitForFunction(__PRERENDER_READY__)
                 -> await document.fonts.ready
                 -> page.pdf({ format:'A4', printBackground:true,
                               displayHeaderFooter:true,
                               footerTemplate:<页码/总页数>,
                               margin:{ top:'20mm', bottom:'20mm', left:'20mm', right:'20mm' },
                               preferCSSPageSize:true })
```

- 复用理由：预览服务、Chrome 探测、就绪标志都是现成的，新增依赖为零
- `page.pdf()` 默认按 print media 渲染，`@media print` 样式自动生效，无需切媒体类型
- **必须修正的错误传播**：当前循环吞掉异常。PDF 生成分支要记录失败卷并把进程退出码置为非零，否则会发布缺卷产物

替代方案：独立脚本再起一次浏览器。放弃原因是重复的启动成本与两套 Chrome 探测逻辑。

### D5. 打印路由渲染在 `Layout` 之外

`App.tsx` 拆成两层：

```
<Routes>
  <Route path="/papers/:slug/print/" element={<PaperPrintPage/>} />   // 外壳之外
  <Route path="*" element={<Layout><ShellRoutes/></Layout>} />        // 现有全部路由
</Routes>
```

打印页自身也置 `__PRERENDER_READY__`，以便复用就绪等待。

替代方案：在 Layout 内用 `@media print` 隐藏导航。放弃原因是 PDF 里仍会带上外壳的 DOM 与样式，且 `display:none` 与滚动容器契约（`app-shell-layout`）互相纠缠。

### D6. 书写空白用结构化标记 + 真实行元素

- 行内空白：源文件写 `{{blank}}`，编译为 `<span class="blank">`，宽度用 `mm` 固定，`display:inline-block`，`vertical-align:baseline`
- 纵向书写区：`<div class="write-line">` 重复 N 次，横线由 `border-bottom` 绘制

替代方案：连续下划线字符。放弃原因是宽度随字体漂移、与 KaTeX 基线错位、换行会被拆成两截。

替代方案：`repeating-linear-gradient` 画横线。放弃原因是浏览器 Ctrl+P 默认不输出背景图形，同一页面在「浏览器打印」与「PDF 导出」两条路径下会长得不一样。

### D7. 分页用「题干不可拆 + 书写区可拆」的混合策略

```
.q-item-stem    { break-inside: avoid; break-after: avoid; }  // 题干、配图、选项 + 紧随的书写区首行
.q-write-area   { break-inside: auto; }                        // 允许填满页面
.write-line     { break-inside: avoid; }                       // 单行不拆
.math-display   { break-inside: avoid; }                       // 行间公式不拆
```

替代方案：整题 `break-inside: avoid`。放弃原因是页底出现大片空白，20 题能多印 2–3 页。

### D8. 试卷 URL 同时进入 sitemap 与推送集合，派生逻辑收敛到 `seo-targets.js`

- `seo-targets.js` 新增 `paperUrls()`，`allUrls()` 变为「首页 + demo 页 + hub 页 + 试卷页」
- `gen-sitemap.js` 从同一份卷清单（`questions/index.json` 或直接扫 `src/questions/` 目录）追加试卷 URL 与按题目文件计算的 `lastmod`
- 增量推送：提交区间内 `src/questions/**` 变化时，把受影响 slug 的试卷 URL 加入集合；`demos` 变化时加入全部成员卷
- `print/` 路由与 PDF 不进 sitemap，也不进推送集合

替代方案：让 sitemap 与推送各自实现一遍。放弃原因是当前已经出现两套派生逻辑，再加一份试卷派生会变成三套，`seo:check` 的精确比对会长期报错。

### D9. 重复内容与薄页面守卫放进 `seo:check`

三条检查：两卷题目集合 Jaccard > 0.5 失败；单卷题量 < 5 失败；单题 `demos` 长度 > 3 警告。放在既有校验脚本里，跟现有纪律一致，不需要新增 CI 步骤。

### D10. CI 安装中文字体，且 PDF 缺字视为失败

`default.yml` 在构建前安装 `fonts-noto-cjk`。本地 Windows 有中文字体，无法暴露该问题，因此以 CI 产物为准。

## Risks / Trade-offs

- **[CI 无中文字体导致 PDF 全是方框]** → 安装 `fonts-noto-cjk`；并在 PDF 生成前断言字体族可用，不可用则失败而非静默产出
- **[`prerender.js` 吞异常导致发布缺卷]** → PDF 分支单独记录失败集合并设置非零退出码；HTML 分支保持现有容错行为
- **[一题多挂造成页面近似重复]** → Jaccard 守卫 + 每卷独立开场文本 + self-canonical
- **[题量未达门槛时「写了题却看不到页面」]** → 构建时对「题量不足 5 的卷」打印明确警告，指出该卷当前题量与门槛
- **[一题多挂让用户在多个学习路径中重复做题]** → 单题归属上限 3 的警告，属于体验约束而非硬错误
- **[KaTeX 字体未就绪导致公式错位]** → `page.pdf()` 前 `await document.fonts.ready`；`networkidle0` 不保证字体完成
- **[构建时长增加]** → 每卷 1–2 页、31 卷规模下 PDF 生成是秒级；若后续卷数显著增长，改为仅重建内容变化的卷
- **[sitemap 未提交导致 `seo:check` 报多余条目]** → 新卷加入后必须执行 `npm run sitemap` 并提交 `public/sitemap.xml`；错误信息需要能区分「sitemap 过期」与「派生逻辑不一致」

## Migration Plan

1. 先落地内容编译与页面路由，此时不生成 PDF，`npm run dev` 可验证网页版
2. 试卷页加入 sitemap 与推送派生，执行 `npm run sitemap` 并提交 `public/sitemap.xml`，确保 `seo:check` 通过
3. 接入 PDF 生成与 CI 字体安装，用一次完整 `build:prerender` 验证 `dist/papers/` 产物
4. 回滚策略：本变更为纯新增，删除 `src/questions/` 下的题目即可让试卷页、PDF、sitemap 条目一并消失，无需数据迁移

## Open Questions

- 题量增长到需要按卷懒加载分片的阈值目前不明确，先按「每卷一个分片」实现，若单卷题量超过 30 再考虑卷内分页加载