# topic-hub-pages Specification

## Purpose

按学科与主题派生章节聚合页，承接「初中物理光学知识点」这类章节级检索词，并把同章节的演示页聚合成一个可被搜索引擎与用户同时理解的入口。

## Requirements

### Requirement: hub 页成员由 demos.json 派生

系统 SHALL 由 `src/lib/demos.json` 的 `category` 与 `topicSlug` 字段派生章节聚合页的成员列表，MUST NOT 引入第二份 URL 或成员清单。

#### Scenario: 新增演示自动归入对应 hub

- **WHEN** 在 `demos.json` 追加一条 `category: "physics"`、`topicSlug: "optics"` 的演示
- **THEN** 该演示出现在光学章节 hub 页的成员列表中，无需编辑任何 hub 页配置文件

#### Scenario: 成员不足时不产出页面

- **WHEN** 某个 `topicSlug` 下的演示数量少于 3 条
- **THEN** 系统不为该 topic 产出 hub 页，也不把该 URL 写入 sitemap

#### Scenario: 首页链接到 hub 页

- **WHEN** 用户打开首页
- **THEN** 页面中存在指向已产出 hub 页的链接，且链接文案使用学科与主题名而非 slug

### Requirement: hub 页进入站点地图与预渲染链路

系统 SHALL 将 hub 页纳入 `sitemap.xml`、OG 分享图与预渲染三条派生链路，使其与演示页具备同等的可抓取与可分享能力。

#### Scenario: sitemap 包含 hub 页

- **WHEN** 执行 `npm run sitemap`
- **THEN** `public/sitemap.xml` 包含每个已产出 hub 页的 `<loc>`，且与 `npm run seo:check` 的推送集合一致

#### Scenario: hub 页有分享图

- **WHEN** 执行 `npm run og:image`
- **THEN** 每个 hub 页都产出对应的 1200×630 分享图，缺图时脚本报错退出

#### Scenario: hub 页被预渲染

- **WHEN** 执行 `npm run build:prerender`
- **THEN** `dist/{hub-path}/index.html` 存在，且包含成员列表的静态文本

### Requirement: hub 页提供章节级标题与聚合正文

系统 SHALL 为每个 hub 页提供覆盖章节范围的 title、description 与一段聚合正文，且正文 MUST NOT 与任一成员页正文整段重复。

#### Scenario: 标题覆盖章节级关键词

- **WHEN** 查看光学 hub 页的 title
- **THEN** 标题同时包含章节名与学段表述，且不以单个演示名为主体

#### Scenario: canonical 自引用

- **WHEN** 查看任一 hub 页的 canonical
- **THEN** 其值与 sitemap 中该页 URL 逐字一致，含结尾斜杠