# Proposal

## Why

题库链路已经跑通（`question-bank-papers` 已完成），但 `src/questions/` 目前只有 `convex-lens` 与 `air-water-refraction` 两卷，**力学页一卷都没有**。这造成两个实际损失：

1. 演示页的「本知识点练习」入口全部不展示——现有 spec 规定题量不足成卷门槛时不渲染入口，于是力学页既拿不到练习页的收录，也拿不到「概念 → 练习」的转化。
2. 计算类查询（压强计算、机械效率计算、浮力计算、杠杆平衡计算、速度图像分析）在站内完全没有承接页面，而这类查询是初中物理搜索量最稳定的一块。

`mechanics` 章节的 13 个初中演示装置与公式都已固定（`add-mechanics-longtail-demos` 已归档，`force-diagram` 等 5 个新演示已在库），补题是纯内容工作，边际成本低、可增量上线，且能直接复用现成的 KaTeX 编译、答案折叠、打印视图与 PDF 导出链路。

本 change 只覆盖 `mechanics` 的 13 个初中成员：`mechanics-senior` 的 3 个高中演示（`inclined-plane-force-analysis`、`pendulum-oscillation`、`vt-graph`）不在本套卷范围内。这样 `mechanics` hub 的练习入口不会出现「有演示、无练习」的空窗，`upgrade-topic-hubs` 的练习卷聚合区也能一次覆盖该 hub 的全部成员。

## What Changes

- 为 13 个力学页各建一个题目目录，每卷 5–12 题，全部走现有 Markdown + frontmatter 格式：
  - 既有 8 卷：`friction-inclined-plane`、`pressure`、`buoyancy`、`lever-balance`、`pulley`、`work-energy`、`motion-graph`、`falling-ball`。
  - 新增 5 卷（`add-mechanics-longtail-demos` 已归档，演示已在库）：`force-diagram`、`friction-factors`、`ice-melting-level`、`atmospheric-pressure`、`pressure-cutting`。
- `pendulum-oscillation` **不建卷**：该演示的正文与画布都在简谐振动层面（回复力、等时性、`T=2π√(l/g)`），属高中内容。`split-topic-by-stage` 已把它迁入 `mechanics-senior`（高中），因此它本就不在本套初中卷的 13 个成员内；`PAPER_EXCLUDED_SLUGS` 守卫仍保留，防止执行时顺手把高中演示补进初中卷。若后续需要高中卷，应另立 change。
- 每卷满足题型矩阵与组内难度递进：至少覆盖 3 种题型（单选 / 多选 / 判断 / 填空 / 计算），同一题型组内难度按 1→3 递增（试卷页按题型分组编号，全卷难度递增在此结构下不可行，见 design）。
- 需要装置的题目统一使用 `figure` 字段指向 `public/figures/<slug>/`，图形随构建校验存在性，网页版与 PDF 共用同一份图形。
- 试卷页新增「返回对应演示」入口，卷首说明（`intro.md`）补上本卷考点清单，把「练习 → 概念」的回流补上。
- 补充重复内容守卫口径：单卷题量上限 12 题，避免单卷过长导致 PDF 分页失控。

非目标：不改题库编译的既有规则（一题多挂、Jaccard 去重、KaTeX 编译），不改 PDF 排版模板，不为化学/生物/数学补卷。

## Capabilities

### New Capabilities

- `mechanics-paper-set`: 力学 13 卷的内容规格：成卷题量区间、题型矩阵、组内难度递进、配图题规范与卷内考点不重复。

### Modified Capabilities

- `topic-paper-pages`: 试卷页需提供返回演示页的入口，卷首说明需包含考点清单；重复内容守卫增加单卷题量上限。

## Impact

- `src/questions/`：新增 13 个目录、约 78–156 个题目文件
- `src/questions/*/intro.md`：13 份卷首说明（含考点清单）
- `public/figures/`：新增装置图与受力图（`friction-inclined-plane`、`pressure`、`buoyancy`、`lever-balance`、`pulley`、`falling-ball`、`force-diagram`、`friction-factors`、`ice-melting-level`、`atmospheric-pressure`、`pressure-cutting` 需要）
- `src/components/paper/PaperPage.tsx`：新增返回演示页入口（仅 web，打印视图不渲染）
- `scripts/lib/questions.js`：新增题型矩阵、组内难度递进与单卷题量上限断言
- 构建产物：13 条 `/papers/<slug>/` 路由、13 份 `dist/papers/<slug>.pdf`、`public/sitemap.xml` 新增 13 条
- 演示页：13 个力学页开始展示「本知识点练习」入口，题目数量与 PDF 链接随题量自动变化