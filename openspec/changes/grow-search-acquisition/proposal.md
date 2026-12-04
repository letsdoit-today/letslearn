# Proposal

## Why

站点当前是 30 个「交互工具页」：技术 SEO 地基（预渲染、canonical、逐页 `lastmod`、OG 图、IndexNow 与百度主动推送）已经跑通，但每页正文只有标题、一段描述与几张原理卡，页面之间又几乎没有出口。这带来两个直接后果：一是搜索引擎判定正文稀薄，大量 URL 停在「已抓取未编入索引」；二是章节级大词（「初中物理光学知识点」「初中电学公式」）无人承接，工具页只能吃现象级长尾。拉新的瓶颈已不在「再补多少 demo」，而在把已有页面升级成可被收录、可自我导流的内容资产。

## What Changes

- 新增 `content-depth` 能力：每个演示页在 `DemoPage` 的 `extra` 插槽下沉一块可索引正文（知识点讲解 + 典型例题 + 常见误区 + FAQ），目标每页 800–1500 字原创文本；正文随预渲染写入 `dist/{slug}/index.html`，并追加 `FAQPage` 结构化数据与现有 `LearningResource` 并存。
- 新增 `topic-hub-pages` 能力：按 `category` + `topic` 派生章节聚合页（如 `/optics/`、`/electricity/`、`/mechanics/`、`/middle-school-chemistry/`），承接章节级大词，成员列表由 `demos.json` 派生，不新增第二份 URL 清单；hub 页同样走 sitemap、OG 图与预渲染链路。
- 新增 `internal-linking` 能力：全站每个演示页提供「相关演示」出口（同 `topic` 优先），hub 页与成员页双向互链，面包屑层级可点击；把当前只有 4 个页面具备的推荐位扩展到全部路由。
- 新增 `search-visibility` 能力：Google Search Console 与百度站长的站点验证文件常驻 `public/` 并可公开访问，纳入 `seo:check` 的离线校验；搜索侧指标（曝光、点击、收录数、已抓取未编入索引）按周记录进 `ROADMAP.md`。
- 修正站点学科表述：`index.html` 与 `Dashboard` 文案当前写「四科」，与五科定位不一致，统一为「理科」或明确当前已上线的学科集合。
- 不改变任何演示的运行时交互行为、不改变 `demos.json` 既有字段语义、不引入新依赖。

不在本次范围内：站外内容分发（短视频切片、公众号图文）、新的 demo 条目（地理 / 小学 / 高中数学按 `ROADMAP.md` 第 0 节独立推进）、首屏折叠优化与交互埋点（属 `improve-demo-retention`）、账号体系与学习进度。

## Capabilities

### New Capabilities

- `content-depth`: 每个演示页必须提供可被搜索引擎索引的原创正文（讲解 / 例题 / 误区 / FAQ），并输出 `FAQPage` 结构化数据；正文随预渲染进入静态 HTML。
- `topic-hub-pages`: 章节聚合页的行为契约，含「成员由 `demos.json` 的 `category` + `topic` 派生」「hub 页进入 sitemap、OG 图与预渲染链路」「成员为空时不产出页面」。
- `internal-linking`: 全站内链契约，含「每个演示页至少 3 条同主题相关演示出口」「hub 页与成员页双向互链」「面包屑各层级可点击且指向真实路由」。
- `search-visibility`: 搜索侧可见性的验证与度量契约，含「GSC 与百度验证文件常驻 `public/` 且内容不被脚本改写」「`seo:check` 离线校验覆盖两类验证文件」「搜索侧指标按周记录」。

### Modified Capabilities

无。`app-shell-layout`、`demo-workspace-layout` 与全部演示能力均不变：本次只新增页面内容与链接结构，不改动既有工作台布局范式与任何 demo 的交互契约。

## Impact

- 新增 `src/components/demo/DemoContent.tsx`（正文区骨架）与 `src/lib/content/*`（逐页正文数据）
- 新增 `src/components/TopicHub.tsx` 与 hub 路由注册（`App.tsx`）
- 新增 `src/lib/relatedDemos.ts`（按 `topic` 派生相关演示）
- 修改 `src/components/demo/DemoPage.tsx`：`extra` 插槽承载正文与推荐位
- 修改 `src/lib/Meta.tsx`：正文与 FAQ 进入 `buildDemoSEO` 派生的 JSON-LD
- 修改 `scripts/gen-sitemap.js` 与 `scripts/gen-og-image.js`：hub 页纳入 URL 与分享图派生
- 修改 `scripts/seo-check.js`：新增 GSC / 百度验证文件校验
- 修改 `index.html`、`src/components/Dashboard.tsx`：学科表述统一
- 修改 `ROADMAP.md`：新增搜索侧指标周记录表与本次变更的落地清单
- 新增 `public/` 下 GSC 验证文件（由 Google 平台下发，公开可提交，非机密）
- 不引入新依赖；不改动任何 `src/demos/*.tsx` 的交互逻辑