# question-bank-content Specification

## Purpose

定义题目内容的组织与编译约定：作者以 Markdown 加 frontmatter 维护题目，构建期把公式编译成静态 HTML，产出结构稳定、可被试卷页与打印视图共用的题目数据。

## Requirements

### Requirement: 题目源文件按知识点目录组织

题目源文件 SHALL 存放在 `src/questions/<demo-slug>/` 目录下，文件名任意但扩展名 MUST 为 `.md`；目录名 MUST 是 `src/lib/demos.json` 中已存在的 slug，否则构建失败。

#### Scenario: 目录名不是已注册的演示

- **WHEN** 构建时发现 `src/questions/` 下存在目录名在 `demos.json` 中找不到
- **THEN** 构建失败并指出该目录名与候选 slug 列表

#### Scenario: 新增一个知识点目录

- **WHEN** 作者新建 `src/questions/ohm-law/q01.md` 并写入一道有效题目
- **THEN** 构建产出该题，且 `ohm-law` 对应试卷页与 PDF 自动出现，无需修改任何清单文件

### Requirement: 题目归属由 frontmatter 声明

每道题 MUST 在 frontmatter 中声明 `demos` 字段，取值是 slug 数组；`demos[0]` MUST 等于该题所在目录名，其余元素 MUST 是已注册的 slug。构建 MUST 拒绝违反上述任一条件的题目。

#### Scenario: 一题挂多个知识点

- **WHEN** 某题 frontmatter 声明 `demos: [convex-lens, air-water-refraction]` 且位于 `convex-lens/` 目录
- **THEN** 该题同时出现在 `convex-lens` 与 `air-water-refraction` 两份试卷页

#### Scenario: 主归属与目录不一致

- **WHEN** 某题位于 `convex-lens/` 目录但 `demos[0]` 为 `air-water-refraction`
- **THEN** 构建失败并指出该题文件与期望的首元素

#### Scenario: 归属引用了未知 slug

- **WHEN** 某题 `demos` 中存在 `demos.json` 里没有的 slug
- **THEN** 构建失败并列出该 slug

### Requirement: 题目标识全局唯一

每道题 MUST 声明 `id` 字段，其值 MUST 在整个题库中唯一。构建 MUST 在发现重复 `id` 时失败。

#### Scenario: 两个文件使用相同 id

- **WHEN** 两个题目文件的 `id` 相同
- **THEN** 构建失败并列出冲突的两个文件路径

### Requirement: 公式在构建期编译为静态 HTML

构建 SHALL 使用 remark-math 与 rehype-katex 把题目正文中的 LaTeX 编译为 KaTeX 静态 HTML，写入题目数据的 `stemHtml`、`analysisHtml` 与选项 HTML 字段；运行时 MUST NOT 加载 KaTeX 的 JavaScript。

#### Scenario: 行内公式

- **WHEN** 题干包含 `$u=30\,\mathrm{cm}$`
- **THEN** 产物 HTML 含 `<span class="katex">` 结构，且运行时只依赖 `katex` 的 CSS 与字体文件

#### Scenario: 行间公式

- **WHEN** 题干包含独立的 `$$...$$` 段落
- **THEN** 产物 HTML 含行间公式结构，且该块被标记为不可跨页断行

### Requirement: 化学式使用 mhchem 扩展

构建 SHALL 启用 KaTeX 的 mhchem 扩展，使 `\ce{...}` 语法可编译为化学式。

#### Scenario: 化学方程式

- **WHEN** 题干包含 `\ce{2H2 + O2 -> 2H2O}`
- **THEN** 产物 HTML 中该式为排版正确的化学式，而非原样文本

### Requirement: 书写空白以结构化标记表达

题目 SHALL 用结构化标记表达需要书写的空白，MUST NOT 使用连续下划线字符。构建 SHALL 把行内空白标记编译为带固定宽度的行内元素，宽度以毫米为单位，默认值可按题目覆盖。

#### Scenario: 填空题的行内空白

- **WHEN** 题干写作「焦距为 `{{blank}}` cm」且未指定宽度
- **THEN** 产物 HTML 中该处为固定宽度的行内元素，宽度取默认值，且不与前后中文或公式产生基线错位

#### Scenario: 自定义空白宽度

- **WHEN** 题目 frontmatter 指定 `blankWidth: 45`
- **THEN** 该题所有行内空白宽度为 45 毫米

#### Scenario: 跨行时空白不被拆断

- **WHEN** 含行内空白的题干在页面宽度下需要换行
- **THEN** 空白元素整体保持在同一行，不被拆到两行