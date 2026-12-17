# Design

## Context

题库链路已完整：`src/questions/<slug>/*.md`（frontmatter `id`/`type`/`difficulty`/`demos`/`answer`/`figure`/`blankLines`）→ `scripts/lib/questions.js` 编译（KaTeX、空白标记、`intro.md` 解析、Jaccard 与单卷题量下限校验）→ `src/generated/questions/*.json` → `PaperPage` / `PaperPrintPage` → `dist/papers/<slug>.pdf`。

关键约束来自现有代码，而不是设计选择：

- `PaperView` 按**题型**分组渲染（single → multiple → judge → fill → calc），题号跨组连续编号，所以卷内题号顺序不等于文件顺序。
- `buildIntro` 优先读 `src/questions/<slug>/intro.md`，其 frontmatter 支持 `identity: false`；`introHtml` 在 `PaperView` 的 web 与 print 两种模式都会渲染。
- `validateFigure` 只校验 `figure` 以 `/` 开头且 `public/` 下文件存在，图形路径在网页版与 PDF 中同源。
- 既有校验：单卷题量 < 5 失败、任意两卷 Jaccard > 0.5 失败。

当前成员分布：`mechanics` 13 个初中成员（本 change 的卷集范围）、`mechanics-senior` 3 个高中成员（不在范围内）。

## Goals / Non-Goals

**Goals:**

- 13 个力学 slug 各产出 5–12 题的卷，且不是清一色选择题。
- 考点清单与返回演示入口补齐，让「练习页」不再是死路。
- 新增的校验项都能在 `scripts/lib/questions.js` 里机械判定，不依赖人工。

**Non-Goals:**

- 不改 `PaperView` 的分组与编号规则。
- 不做题库自动生成、不做题目难度自动评估。
- 不为化学/生物/数学补卷，不为 `pendulum-oscillation` 补卷（见决策 7）。

## Decisions

### 1. 每卷 6 题基线，按题型配额

每卷基线：`single` 3 题、`fill` 1 题、`calc` 1 题、`judge` 或 `multiple` 1 题 —— 4 种题型，超过「≥3 种」的下限留出冗余。上限 12 题按「基础卷 + 综合卷」拆分的边界，不设更高。

理由：6 题是「一次练习可完成」的量级，同时满足成卷门槛；题型配额保证既有概念题也有计算题。

### 2. 难度递进只在题型组内，不改分组规则

`PaperView` 按题型分组是刻意的（同一题型的作答节奏一致），若为了「全卷难度递增」改成按难度分组，会打散题型，练习体验变差。取舍是：难度递进约束在组内生效，文件名顺序即组内难度顺序（如 `01-…` 难度 1、`02-…` 难度 2、`03-…` 难度 3）。

校验实现：按文件名排序后，同一 `type` 组内 `difficulty` 必须非递减；不满足则报错。组内只有 1–2 题时只给 warning，不阻断。

### 3. 考点清单写进 `intro.md`，不新增数据字段

`intro.md` 已经同时进入网页版与 PDF，且 `Paper`/`PaperIndexEntry` 类型不需要改动。若新增 `syllabus` 字段，需要改编译脚本、类型、序列化与两处渲染，收益为零。

写法约定：`intro.md` 第一段说明本卷范围，第二段起用列表列出考点（每条对应至少一道题），末尾给出「先看演示再做题」的引导。

### 4. 返回演示入口放在 `PaperPage`，不放进 `PaperView`

`PaperView` 被 web 与 print 共用，把链接放进去会让打印稿出现不可点击的链接。因此入口渲染在 `PaperPage` 卷首区域（web only），print 视图保持纯试卷。

关联演示来源：该卷 `questions` 中出现的 `demoSlug` 集合（按首次出现顺序去重），而不是只取 `demo.slug` —— 这样一题多挂时卷首能列出全部关联。

### 5. 图形用手绘 SVG，放在 `public/figures/<slug>/`

PDF 走浏览器打印，SVG 矢量在打印与缩放下都清晰，位图在 A4 打印会糊。图形与题目一一对应（一个 SVG 可被多题引用），命名 `figures/<slug>/<file>.svg`。

流程上先画图再写题：题目题干只描述图上可见条件，避免「图与题不一致」这类返工。

### 6. 分批交付，先易后难

本 change 排在 `add-mechanics-longtail-demos` 之后，13 卷一次交付内容量很大（约 78 题），因此按「装置复杂度」分四批，每批结束跑一次完整构建：

- 第一批（3 卷）：`friction-inclined-plane`、`pressure`、`buoyancy` —— 装置简单、图形好画、公式清晰，先跑通编译与图形流程。
- 第二批（3 卷）：`lever-balance`、`pulley`、`work-energy` —— 需要更细的装置图（杠杆力臂、滑轮组绕法、斜面受力）。
- 第三批（2 卷）：`motion-graph`、`falling-ball` —— 图像题与过程题，图形以坐标系与装置示意为主。
- 第四批（5 卷）：`force-diagram`、`friction-factors`、`ice-melting-level`、`atmospheric-pressure`、`pressure-cutting` —— 依赖新演示的正文与考点先写完，放在最后。

理由：每批结束后跑一次完整构建，早发现编译与图形问题，避免一次性堆 78 题后集中返工。若执行时发现单批仍然过大，可把第四批再拆成 2 批，但仍属于同一个 change。

### 7. `pendulum-oscillation` 不建卷

该演示的正文（回复力沿切向分量、等时性、周期只与摆长和重力加速度有关）与画布读数都在简谐振动层面，`T=2π√(l/g)` 属高中内容。`split-topic-by-stage` 已把它迁入 `mechanics-senior`（高中），因此它本就不在本套初中卷的 13 个成员里。三个可选方案都不如直接不出卷：

- **只取初中可用部分出卷**（周期与摆长定性关系、等时性、能量转化）：初中教材里单摆并不作为独立知识点出现，这样拼出的卷在考点上无出处，等于自造课程。
- **把整卷按高中出**：应作为独立的高中卷集规划；混进本 change 会让 `mechanics` hub 的练习区块出现学段混杂。
- **不出卷**：唯一不留矛盾的选项。代价是 `pendulum-oscillation` 演示页不会出现「本知识点练习」入口，`mechanics` hub 的练习卷聚合区显示 13/13（该 hub 13 个成员全部有卷）。

同时在 `scripts/lib/questions.js` 加 `PAPER_EXCLUDED_SLUGS = ['pendulum-oscillation']`，出现该目录时构建失败，避免执行时顺手补卷。高中力学卷（含 `inclined-plane-force-analysis`、`pendulum-oscillation`、`vt-graph`）另立 change，不在本轮范围。

## Risks / Trade-offs

- **题量大、人工编写质量参差。** 缓解：前三批各不超过 3 卷，第四批 5 卷再拆成 3+2 两轮；每卷写完立即跑 `npm run questions` 与构建，先解决编译错误再继续。
- **组内难度递增会限制出题顺序。** 缓解：接受这一限制，把「先易后难」当作写作约束；若某组确实只能同档，用 warning 而非 error。
- **`falling-ball` 偏高中内容（流体阻力），与「初中」定位不完全贴合。** 缓解：该卷只考初中可用的部分（浮力与浮沉、二力平衡、速度变化定性），不考阻力系数与微分过程；若执行时发现凑不出 5 题，则与 `pendulum-oscillation` 同处理（不建卷），本 change 以 12 卷交付。
- **新增校验可能误伤既有两卷。** 基线已实测：`npm run questions` 产出 `air-water-refraction` 5 题、`convex-lens` 5 题，前者靠 `05-shared-refraction-cause` 一题多挂补足门槛。新校验（题型 ≥3、组内难度非递减、上限 12）对这两卷同样适用，落地前先跑一次基线构建确认不报错；若冲突则把校验限定在力学 13 卷并在 design 记录例外。
- **一题多挂是补题量的低成本手段，但受 Jaccard ≤0.5 约束。** 缓解：力学各卷之间装置差异大，跨卷挂靠只用于「压强 ↔ 浮力」「杠杆 ↔ 滑轮」这类确实同源的题，且每卷挂靠题不超过 1 题。
- **单卷上限 12 与 Jaccard 校验可能同时触发。** 缓解：一题多挂时优先保证各卷题目集合差异，上限只在确实超量时触发。