# 中小学理科学习站点 Roadmap

> 单一事实来源：本站「要做什么、优先级如何、什么时候做完、覆盖到哪」都记录在本文件。
> README 只回答「如何新增一个 demo」，本文件回答「下一个该做什么、目标日期是哪天」。
> 新增 demo 后：勾选下方条目、补上 slug 与路由，并同步 `src/lib/demos.json`。

**站点定位：** 面向小学、初中、高中的交互式理科演示平台。
**覆盖学科：** 数学 / 物理 / 化学 / 地理 / 生物。
**当前状态：** 已上线的 38 个 demo 中，物理 29 个、化学 5 个、生物 2 个、数学 2 个；地理仍未开工。

## 优先级约定

**先学段、后学科：初中 > 小学 > 高中。** 同一学段内按考试出现频率排序；跨学科并列时，优先「缺口最大 + 实现成本最低」的一条。

| 级别 | 含义 |
| --- | --- |
| P0 | 最高优先级，初中段核心考点，且有明确覆盖缺口 |
| P1 | 次高，小学或初中段考点，或两段共享 |
| P2 | 高中段高频考点 |
| P3 | 高中段低频，或优先级较低的补充 |

> 注意：优先级排序的是「学段」，不是「学科」。因此初中化学的一个 P0 条目，优先级高于高中物理的一个 P2 条目，也高于小学阶段的 P1 条目。

---

## 0. 初中阶段排期（2026-11-30 → 2026-12-15）

> 本节是**目标日期的单一事实源**。下方各学科表格只记录「做什么 / 是否完成」，日期一律回指本节，不在学科表内重复。

### 0.1 排期前提

1. **自然日连续推进**：窗口为 2026-11-30（周一）至 2026-12-14（周一），共 15 个自然日；2026-12-15 只做回归，不排新条目。周末照常交付——若只按工作日（11 天）推进，无法覆盖 31 条。容量核算：14 天 × 2 条 + 12-14 的 3 条 = 31。
2. **按学科族打包 change**：31 个 demo 合并为 9 个 change，同族共用画布骨架与参数面板，避免 31 份独立 proposal / specs / design / tasks 挤占窗口。
3. **止损规则**：全表仅两条非 P0 / P1 —— `climate-zones`（P2）与 `spherical-mirror`（P3）。若 2026-12-12 时进度落后超过 1 天，直接砍掉这两条，其余 29 条不受影响。
4. **单日上限**：除 2026-12-14（3 条轻量光学）外，每日不超过 2 条；12-14 的三条在 4.2 节中均为「成本 低」，且复用既有折射 / 镜面对称骨架。

### 0.2 里程碑

| 里程碑日期 | 达成标志 |
| --- | --- |
| 2026-12-02 | 初中电学闭合，物理最大空洞（电学整段 0 覆盖）清零 |
| 2026-12-04 | 初中力学闭合（压强 / 浮力 / 功和机械能 / 滑轮组 / 机械运动） |
| 2026-12-07 | 初中数学闭合 |
| 2026-12-09 | 初中化学闭合 |
| 2026-12-10 | 初中生物闭合 |
| 2026-12-12 | 地理开科并闭合（侧栏「地理」分组上线） |
| 2026-12-13 | 声学与热学闭合 |
| 2026-12-14 | 初中清单全绿（31 条全部上线） |
| 2026-12-15 | 全站回归收口（`sitemap:check` / `og:image` / `verify-layout` / `build:prerender` / 计数与勾选同步） |

### 0.3 条目排期表

| 目标日期 | 学科·主题 | 条目 | slug | 优先级 | 所属 change |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30 | 工程 | 归档 `optimize-friction-inclined-plane`（已完成）、写入本节排期（已完成）、预埋地理分组 | — | — | — |
| 2026-11-30 | 物理·电学 | 串并联电路与电流规律 | `series-parallel-circuits` | P0 | `add-middle-school-electricity` |
| 2026-11-30 | 物理·电学 | 欧姆定律与伏安法测电阻 | `ohm-law` | P0 | 同上 |
| 2026-12-01 | 物理·电学 | 电功率与焦耳定律 | `electric-power` | P0 | 同上 |
| 2026-12-01 | 物理·电学 | 家庭电路与安全用电 | `household-circuit` | P1 | 同上 |
| 2026-12-02 | 物理·电学 | 电流的磁效应与电磁铁 | `electromagnet` | P1 | 同上 |
| 2026-12-02 | 物理·力学 | 压强（固体 / 液体） | `pressure` | P0 | `add-middle-school-mechanics` |
| 2026-12-03 | 物理·力学 | 浮力与阿基米德原理 | `buoyancy` | P0 | 同上 |
| 2026-12-03 | 物理·力学 | 功和机械能 | `work-energy` | P1 | 同上 |
| 2026-12-04 | 物理·力学 | 滑轮组与机械效率 | `pulley` | P1 | 同上 |
| 2026-12-04 | 物理·力学 | 机械运动与速度图像 | `motion-graph` | P1 | 同上 |
| 2026-12-05 | 数学·函数 | 一次函数图像与 k / b 的意义 | `linear-function` | P0 | `add-middle-school-math-2` |
| 2026-12-05 | 数学·几何 | 勾股定理与图形拼接证明 | `pythagorean` | P1 | 同上 |
| 2026-12-06 | 数学·几何 | 相似三角形与比例 | `similar-triangles` | P1 | 同上 |
| 2026-12-06 | 数学·几何 | 圆的性质（圆周角、切线） | `circle-properties` | P1 | 同上 |
| 2026-12-07 | 数学·统计 | 概率初步与频率稳定性 | `probability` | P1 | 同上 |
| 2026-12-07 | 化学 | 化学方程式配平与质量守恒 | `balancing-equations` | P1 | `add-middle-school-chemistry` |
| 2026-12-08 | 化学 | 酸碱中和与 pH 曲线 | `acid-base-ph` | P1 | 同上 |
| 2026-12-08 | 化学 | 分子原子模型与化学变化的微观本质 | `particle-model` | P1 | 同上 |
| 2026-12-09 | 化学 | 金属活动性顺序 | `metal-activity` | P1 | 同上 |
| 2026-12-09 | 生物 | 显微镜使用与细胞结构 | `microscope-cell` | P1 | `add-middle-school-biology-2` |
| 2026-12-10 | 生物 | 人体系统（血液循环 / 消化） | `human-systems` | P1 | 同上 |
| 2026-12-10 | 生物 | 生态系统与食物链 | `ecosystem` | P1 | 同上 |
| 2026-12-11 | 地理 | 等高线地形图（**地理开科**） | `contour-map` | P1 | `add-middle-school-geography` |
| 2026-12-11 | 地理 | 地球自转公转与太阳高度 | `earth-motion` | P1 | 同上 |
| 2026-12-12 | 地理 | 气候类型分布 | `climate-zones` | P2 | 同上 |
| 2026-12-12 | 物理·声学 | 声现象（音调 / 响度 / 音色） | `sound` | P1 | `add-middle-school-sound-heat` |
| 2026-12-13 | 物理·热学 | 物态变化（熔化 / 汽化 / 升华） | `state-change` | P1 | 同上 |
| 2026-12-13 | 物理·热学 | 热传导 | `heat-conduction` | P2 | 同上 |
| 2026-12-14 | 物理·光学 | 光的色散 / 三棱镜 | `dispersion-prism` | P1 | `add-middle-school-optics-2` |
| 2026-12-14 | 物理·光学 | 小孔成像 | `pinhole` | P1 | 同上 |
| 2026-12-14 | 物理·光学 | 球面镜（凹面 / 凸面） | `spherical-mirror` | P3 | 同上 |
| 2026-12-15 | 回归 | 全站回归与收口（不排新条目） | — | — | — |

> **窗口外补强（不占本窗口）**：`vision-correction`（近视眼与老花眼的光学机制）是初中光学必考点的补强条目，但 0.1 节的 31 条容量已排满，故不进入 2026-11-30 → 12-15 窗口，待 12-15 收口后单独排期；优先级与成本见 4.2，落地方式见 4.3 第四批。

### 0.4 依赖与风险

1. **地理开科三件套（2026-12-11 当天必须同步完成）**：`src/lib/demos.json` 写 `category: "geography"`；`src/components/Layout.tsx` 的 `menuGroups` 补「地理」分组；`src/components/Dashboard.tsx` 与 `src/lib/Meta.tsx` 的文案、学科计数同步。OG 图与 sitemap 由脚本自动派生，不占人工。
2. **小学科学归属须在 2026-12-13 前定案**：`state-change` 本次按学科归入「物理·热学」，需与 3.5 节的归属规则一并落定，否则 `category` 无处可写。
3. **12-14 是全表唯一 3 条日**：若前面任何一天滑期，这里是最先被吃掉的位置，届时按 0.1 第 3 条止损规则处理。

---

## 进行中的 change

| change | 对应方向 | 规划状态 | 实施状态 |
| --- | --- | --- | --- |
| `add-middle-school-electricity` | 物理·电学 P0/P1：串并联、欧姆定律、电功率、家庭电路、电磁铁 | 已完成（proposal / 5 specs / design / tasks） | 已完成 |
| `add-photosynthesis-respiration` | 生物·代谢 P0：光合作用与呼吸作用（速率对比） | 已完成（proposal / specs / design / tasks） | 已完成 |
| `add-mendel-inheritance` | 生物·遗传 P0：孟德尔遗传（一对相对性状） | 已完成（proposal / specs / design / tasks） | 已完成 |
| `add-quadratic-function-graph` | 数学·函数 P0：二次函数图像与参数（纯滑块参数驱动） | 已完成（proposal / specs / design / tasks） | 已完成 |
| `add-middle-school-mechanics` | 物理·力学 P0/P1：压强、浮力、功和机械能、滑轮组、机械运动 | 已完成（proposal / 5 specs / design / tasks） | 已完成 |
| `add-middle-school-chemistry` | 化学 P0/P1：配平与质量守恒、酸碱中和与 pH、金属活动性顺序、分子原子模型 | 已完成（proposal / 4 specs / design / tasks） | 已完成 |
| `add-contact-qr` | 联系渠道：侧栏底部二维码缩略图 + 点击放大浮层 + 邮箱兜底（不公开微信号明文） | 已完成（proposal / 1 spec / design / 13 项 tasks） | 已完成并归档（2026-12-01） |
| `integrate-search-indexing` | 搜索推送：`demo-sources.js` / `seo-targets.js` / `seo-push.js` 三件套，IndexNow 与百度普通收录双引擎、`changed` / `full` / `probe` 三模式 | 已完成（proposal / 1 spec / design / 24 项 tasks） | 已完成并归档（2026-12-04），产物后续由 `question-bank-papers` 扩到试卷 URL |
| `fix-demo-engagement-blockers` | 参与度专项：`air-water-refraction` 参数同步与全反射闭环、`friction-inclined-plane` 默认态、两页元数据、布局验证视口与首屏可达性 | 已完成（proposal / 3 specs / design / 19 项 tasks） | 已完成并归档（2026-12-03，剩余项见第 7 节） |
| `grow-search-acquisition` | 搜索侧内容与内链：30 页正文 + FAQ 结构化数据、章节 hub 页、相关演示与三段面包屑、构建链路与校验扩展 | 已完成（proposal / 4 specs / design / 30 项 tasks） | 已完成并归档（遗留项见 8.1） |
| `improve-demo-retention` | 参与度专项：首屏折叠（原理区下沉 + 页头压缩）、三端埋点、收藏/分享/最近浏览、移动端 KPI 高度 | 已完成（proposal / 3 specs / design / 32 项 tasks） | 已完成并归档（遗留验收项见 7.3） |
| `split-topic-by-stage` | 学段拆分：运动图像与斜面摩擦各拆初中/高中两页、电磁学按学段重划、新增 3 项构建期断言 | 已完成（proposal / 2 specs / design / 46 项 tasks） | 已完成并归档（2026-12-15，全量验收通过） |
| `layer-nav-by-stage` | 学段导航分层：侧栏以学段为第一层的三层折叠（章节标签取裸标题）、首页按学段分节、相关推荐同学段优先、演示页学段徽标 | 已完成（proposal / 1 spec / design / 24 项 tasks） | 已完成并归档（2026-12-15，全量验收通过，2 条跨簇告警遗留） |
| `optimize-mechanics-metadata` | 元数据与正文：`title` 全部含学段词、关键词去泛词并在力学簇内归属唯一、`description` 前 80 字含主关键词、正文新增「典型例题」、`educationalLevel` 由 `stage` 派生 | 已完成（proposal / 1 spec / design / 28 项 tasks） | 已完成并归档（2026-12-15，六项元数据断言进 `seo:check`） |
| `question-bank-papers` | 题库与试卷：Markdown 题源 + 构建期 KaTeX 编译、`/papers/<slug>/` 网页版与 `/print/` 打印路由、构建期 PDF、A4 打印排版、演示页「本知识点练习」入口、sitemap 与推送集合纳入试卷 URL | 已完成（proposal / 5 specs / design / 30 项 tasks） | 已完成并归档（2026-12-15） |
| `linear-function-graph` | 数学·函数 P0：一次函数图像与 k / b 的意义（等比方格纸、平行参考线、rise/run 探针） | 已完成（proposal / 1 spec / design / 15 项 tasks） | 已完成并归档（2026-12-15），数学 demo 1→2 |
| `add-mechanics-longtail-demos` | 物理·力学长尾：受力分析作图、滑动摩擦力影响因素、大气压与托里拆利、冰块融化液面变化、柱体切割与叠加 | 已完成（proposal / 8 specs / design / 38 项 tasks） | 已完成并归档（2026-12-16），`mechanics` 成员 8→13 |
| `add-mechanics-papers` | 力学出卷：`mechanics` 13 个初中成员各一卷、单卷题量上限与题型矩阵校验、卷首「返回演示」与考点清单 | 规划已完成（proposal / 2 specs / design / 36 项 tasks，均未勾选） | **未开始**（前置 `add-mechanics-longtail-demos` 已归档，可直接开工） |
| `upgrade-topic-hubs` | 章节页正文：hub 公式速查 / 考点清单 / 学习顺序、化学跨 topic 归组出页、练习卷聚合区、标题与描述升级 | 规划已完成（proposal / 2 specs / design / 27 项 tasks，均未勾选） | **未开始**（练习卷聚合依赖 `add-mechanics-papers` 的 13 卷） |

> `add-photosynthesis-respiration` 已实施并归档至 `openspec/changes/archive/2026-11-27-add-photosynthesis-respiration/`，主规格落在 `openspec/specs/photosynthesis-respiration/spec.md`；它把生物学科从「遗传」推进到「代谢」，以昼夜光照循环 + 光合/呼吸速率曲线讲清「净速率 = 光合 − 呼吸」与光补偿点。
> `add-mendel-inheritance` 已实施，主规格落在 `openspec/specs/mendel-inheritance/spec.md`（归档后生效）；它是生物学科的首个条目，同时验证了 `category: "biology"` 的归类链路与侧栏「生物」分组可用。
> `add-plane-mirror-imaging` 已实施并归档至 `openspec/changes/archive/2026-11-26-add-plane-mirror-imaging/`，主规格落在 `openspec/specs/plane-mirror-imaging/spec.md`；它是光学「光的反射」段的首个条目，补齐了平面镜成像（反射定律、虚像、作图）的缺失。
> `add-solubility-curve` 已实施并归档至 `openspec/changes/archive/2026-11-26-add-solubility-curve/`，主规格落在 `openspec/specs/solubility-curve/spec.md`；它是化学学科的首个条目，`category: "chemistry"` 的归类链路已验证可用。
> `add-quadratic-function-graph` 已实施并归档至 `openspec/changes/archive/2026-11-27-add-quadratic-function-graph/`，主规格落在 `openspec/specs/quadratic-function-graph/spec.md`；它是数学学科的首个条目，同时验证了 `category: "math"` 的归类链路与侧栏「数学」分组可用。
> `add-middle-school-electricity` 的 5 个演示（串并联电路、欧姆定律、电功率、家庭电路、电磁铁）已全部实施并通过站点登记、分享图、构建、布局校验、预渲染与 94 项端到端断言，已归档至 `openspec/changes/archive/2026-11-30-add-middle-school-electricity/`，主规格落在 `openspec/specs/` 下对应的 5 个目录；它把初中电学整段补齐，物理 demo 数由 12 增至 17。
> `add-middle-school-mechanics` 的 5 个演示（压强、浮力、功和机械能、滑轮组、机械运动与速度图像）已全部实施并通过站点登记、分享图、构建、布局校验、预渲染与 131 项端到端断言，主规格将落在 `openspec/specs/` 下对应的 5 个目录；它把初中力学整段补齐，物理 demo 数由 17 增至 22。
> `add-middle-school-chemistry` 的 4 个演示（配平与质量守恒、酸碱中和与 pH、金属活动性顺序、分子原子模型）已全部实施并通过站点登记、分享图、构建、布局校验、预渲染与端到端断言，已归档至 `openspec/changes/archive/2026-12-02-add-middle-school-chemistry/`，主规格落在 `openspec/specs/` 下对应的 4 个目录；它把初中化学由 1 个补到 5 个。
> `optimize-friction-inclined-plane` 的 12 项任务已全部完成（倾角与质量滑块、临界斜面幽灵板、四态状态机、初速度上滑、6 项 KPI、考点速查区），并已归档至 `openspec/changes/archive/2026-11-30-optimize-friction-inclined-plane/`，主规格落在 `openspec/specs/friction-inclined-plane/spec.md`（归档前已与 delta 逐字一致，无需再同步）。
> `fix-demo-engagement-blockers` 的 19 项任务已全部完成：物理层新增临界角与全反射判定，`air-water-refraction` 改用 ref 快照驱动重绘（修掉折射率闭包陈旧）、补齐全反射呈现与 5 项 KPI，`friction-inclined-plane` 默认倾角改为 24°，两页补齐 `title` 与关键词，布局验证脚本扩到 5 档视口并新增首屏可达性报告项。已归档至 `openspec/changes/archive/2026-12-03-fix-demo-engagement-blockers/`，主规格落在新建的 `openspec/specs/air-water-refraction/spec.md`，并向 `openspec/specs/friction-inclined-plane/spec.md` 与 `openspec/specs/demo-workspace-layout/spec.md` 合并了增量（`openspec validate --specs --strict` 29 项全通过）。该 change 未覆盖的参与度议题（首屏折叠、埋点、内链、其余页元数据）统一记入第 7 节。
> `add-mechanics-longtail-demos` 的 5 个演示（受力分析作图、滑动摩擦力影响因素、大气压与托里拆利实验、冰块融化液面变化、柱体切割与叠加）已全部实施，已归档至 `openspec/changes/archive/2026-12-16-add-mechanics-longtail-demos/`，主规格落在 `openspec/specs/` 下 8 个目录（含对 `lever-balance`、`pulley`、`work-energy` 三份既有规格的增量）；`mechanics` 成员由 8 增至 13。
> `optimize-mechanics-metadata` 的 28 项任务已全部完成，已归档至 `openspec/changes/archive/2026-12-15-optimize-mechanics-metadata/`，主规格落在 `openspec/specs/demo-page-seo/spec.md`；六项元数据断言并入 `npm run seo:check`，此后新增演示的元数据由构建期兜底。
> `question-bank-papers` 的 30 项任务已全部完成，已归档至 `openspec/changes/archive/2026-12-15-question-bank-papers/`，主规格落在 `openspec/specs/` 下 `question-bank-content`、`topic-paper-pages`、`paper-print-layout`、`paper-pdf-export` 4 个新目录，并向 `search-index-submission` 合并了「URL 事实源纳入试卷」的增量。
> `linear-function-graph` 的 15 项任务已全部完成，已归档至 `openspec/changes/archive/2026-12-15-linear-function-graph/`，主规格落在 `openspec/specs/linear-function-graph/spec.md`；数学 demo 由 1 增至 2。
>
> 上表已按 `openspec/changes/` 与 `openspec/changes/archive/` 的实际目录回填，覆盖 2026-12-01 起的全部 change（含当前两个 open 项）；`已完成并归档` 一律附归档日期。更早的 11-24～11-30 批次（平面镜成像、溶解度曲线、凸透镜与凹透镜成像、电磁感应、电磁铁、单摆、斜面摩擦优化等）见下方逐条说明。
>
> 当前仅 `add-mechanics-papers` 与 `upgrade-topic-hubs` 处于 open 状态且尚未动代码，其余均为已归档。两者的落地顺序为先出卷、再升级 hub，因为 hub 的练习卷聚合区直接读取 `add-mechanics-papers` 产出的 13 卷。

---

## 1. 学科 × 学段 覆盖总览

| 学科 | 小学 | 初中 | 高中 | 合计 |
| --- | --- | --- | --- | --- |
| 数学 | 0 | 2 | 0 | **2** |
| 物理 | 0 | 24 | 5 | **29** |
| 化学 | 0 | 5 | 0 | **5** |
| 地理 | 0 | 0 | 0 | **0** |
| 生物 | 0 | 2 | 0 | **2** |

change `split-topic-by-stage` 落地后，每个演示的 `stage` 只能是「初中」或「高中」，且必须与所属章节一致，因此分学段计数之和等于总数 38。此前的跨段条目已拆成独立页面或改为单学段口径：斜面摩擦拆为 `friction-inclined-plane`（初中）+ `inclined-plane-force-analysis`（高中），运动图像拆为 `motion-graph`（初中 s-t）+ `vt-graph`（高中 v-t），空气-水折射与磁铁插入线圈改登记为「高中」，电磁感应改登记为「初中」。`plane-mirror-imaging` 的 `stage` 为「初中」，小学仅是可读人群而非登记学段，故小学列计 0。

`acid-base-ph` 与 `acid-base-salt` 章节在 `layer-nav-by-stage` 之后又改判回「初中」：初中化学考纲里「酸碱中和与 pH」本就属初中内容，`split-topic-by-stage` 当初把它按「定量滴定曲线」的难度口径登记为高中，属于口径误判。改判后高中化学归零，侧栏「高中」只剩物理一个学科。

按「初中优先 + 缺口最大」两个条件，本轮先补**初中化学**（溶解度曲线，见 3.2 节），随后补**初中生物**（孟德尔遗传与光合作用-呼吸作用，见 3.4 节）与**初中数学**（二次函数图像与参数，见 3.1 节）。仅剩**地理**未开工，候选清单保留在 3.3 节以防遗漏。初中段剩余条目的目标日期统一见第 0 节。

---

## 2. 物理（现有 29 个 demo）

`[x]` 已完成　`[ ]` 未开始　括号内为学段

### 2.1 力学 16/20

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [x] | 球体落液（浮力/流体阻力） | 初中 | `falling-ball` |
| [x] | 斜面摩擦（摩擦力方向/影响因素/初速度上滑） | 初中 | `friction-inclined-plane` |
| [x] | 斜面受力分析与临界角（正交分解/tanθ=μ） | 高中 | `inclined-plane-force-analysis` |
| [x] | 杠杆力矩 | 初中 | `lever-balance` |
| [x] | 压强（固体 / 液体） | 初中 | `pressure` |
| [x] | 浮力与阿基米德原理 | 初中 | `buoyancy` |
| [x] | 功和机械能 | 初中 | `work-energy` |
| [x] | 滑轮组与机械效率 | 初中 | `pulley` |
| [x] | 机械运动与 s-t 图像 | 初中 | `motion-graph` |
| [x] | v-t 图像与加速度（斜率/面积/反向运动） | 高中 | `vt-graph` |
| [x] | 单摆/简谐振动 | 高中 | `pendulum-oscillation` |
| [x] | 受力分析作图（逐力添加/错误画法对照） | 初中 | `force-diagram` |
| [x] | 滑动摩擦力影响因素（压力/接触面/静摩擦临界） | 初中 | `friction-factors` |
| [x] | 大气压与托里拆利实验（水银柱/连通器/流速） | 初中 | `atmospheric-pressure` |
| [x] | 冰块融化液面变化（排开体积与液面升降） | 初中 | `ice-melting-level` |
| [x] | 柱体切割与叠加（压力/压强/密度对比） | 初中 | `pressure-cutting` |
| [ ] | 抛体运动 | 高中 | — |
| [ ] | 碰撞/动量守恒 | 高中 | — |
| [ ] | 弹簧振子 | 高中 | — |
| [ ] | 圆周运动 | 高中 | — |

> 2026-12-02 → 12-04 的 5 条初中力学条目（change `add-middle-school-mechanics`）已全部上线：压强（固体 / 液体）、浮力与阿基米德原理、功和机械能、滑轮组与机械效率、机械运动与速度图像。此前力学缺口不在「数量」而在「初中段覆盖」：压强与浮力只有 `falling-ball` 沾到浮力一角，功、机械能、滑轮组、机械运动整段空白；本轮补齐后初中力学核心考点闭合。

> 2026-12-16 的 5 条力学长尾条目（change `add-mechanics-longtail-demos`）已全部上线：受力分析作图、滑动摩擦力影响因素、大气压与托里拆利实验、冰块融化液面变化、柱体切割与叠加。`mechanics` 成员因此由 8 增至 13，本章节进度由 11/15 变为 16/20。

力学 16 页的页面标题清单（change `split-topic-by-stage` 落地后，与 `demos.json` 的 `title` 逐条一致；`stage` 取自同条目的 `stage` 字段）：

| slug | stage | title |
| --- | --- | --- |
| `falling-ball` | 初中 | 初中物理球体落入液体：重力、浮力与流体阻力（可调密度） |
| `friction-inclined-plane` | 初中 | 初中物理斜面摩擦实验：摩擦力方向与影响因素（可调倾角） |
| `inclined-plane-force-analysis` | 高中 | 高中物理斜面受力分析与临界角：tanθ=μ 判据与动摩擦因数（可调倾角） |
| `lever-balance` | 初中 | 初中物理杠杆平衡实验：力臂与杠杆平衡条件（可拖砝码） |
| `pendulum-oscillation` | 高中 | 高中物理单摆与简谐振动：周期公式 T=2π√(l/g)（可调摆长） |
| `pressure` | 初中 | 初中物理固体压强与液体压强：p=F/S 与 p=ρgh（可调深度） |
| `buoyancy` | 初中 | 初中物理浮力与阿基米德原理：称重法与浮沉条件（可调密度） |
| `work-energy` | 初中 | 初中物理功和机械能：W=Fs、P=W/t 与能量转化（场景切换） |
| `pulley` | 初中 | 初中物理滑轮与滑轮组：F=(G+G动)/n 与机械效率（可调绕法） |
| `motion-graph` | 初中 | 初中物理机械运动与速度图像：s-t 图像与速度计算（可调时间） |
| `vt-graph` | 高中 | 高中物理匀变速直线运动 v-t 图像：斜率与面积（可调加速度） |
| `force-diagram` | 初中 | 初中物理受力分析作图：逐力添加与错误画法对照（可拖动力方向） |
| `friction-factors` | 初中 | 初中物理滑动摩擦力影响因素：压力、接触面与静摩擦临界（可调砝码） |
| `atmospheric-pressure` | 初中 | 初中物理大气压与托里拆利实验：水银柱、连通器与流速（可调倾角） |
| `ice-melting-level` | 初中 | 初中物理冰块融化液面变化：排开体积与液面升降推理（可推进融化） |
| `pressure-cutting` | 初中 | 初中物理柱体切割与叠加：压力、压强与密度对比（三种操作） |

> 学段一致性：`pendulum-oscillation` 的正文与画布都在简谐振动层面（回复力、等时性、`T=2π√(l/g)`），登记为「高中」，已迁入 `mechanics-senior` 章节，因此它与章节标题的学段口径不再冲突——此前「高中页挂在初中力学 hub 下」的遗留问题已随本章节拆分消除。


### 2.2 光学 6 个 demo + 1 待建（专题详见第 4 节）

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [x] | 空气-水折射（斯涅尔/全反射/菲涅尔） | 高中 | `air-water-refraction` |
| [x] | 凸透镜成像规律（可拖动/动画演示） | 初中 | `convex-lens` |
| [x] | 凸透镜光具座实验（焦距可调/可拖光屏找清晰像/遮挡透镜） | 初中 | `convex-lens` |
| [x] | 凹透镜成像规律（虚焦点/三条特殊光线/光屏不可承接） | 初中 | `concave-lens` |
| [x] | 透镜成像规律对照表（五种物距/口诀/凹透镜对比） | 初中 | `lens-imaging-rules` |
| [x] | 人眼视觉调节（睫状肌调节晶状体） | 初中 | `eye-simulation` |
| [ ] | 近视眼与老花眼的光学机制（眼轴/折光异常、近点远点、配镜矫正） | 初中 | `vision-correction` |
| [x] | 平面镜成像（反射定律/虚像） | 初中 + 小学 | `plane-mirror-imaging` |

> 更正旧结论：README 曾标注「光学 4/6，已接近饱和，边际价值低」。该判断仅对「透镜 + 折射」这一段成立。反射（平面镜）整段缺失，波动光学（干涉/衍射/偏振）完全空白，光学仍是缺口最大的章节之一。
>
> 关于 `vision-correction`：`eye-simulation` 的实际实现只做了「物距 → 睫状肌调节晶状体 → 视网膜成像」这一层，没有建模眼轴长度与折光能力异常，也没有配镜矫正（`demos.json` 里「可视化近视与远视的成因及矫正方法」目前只是文案）。而「近视 / 远视的成因与矫正」是初中光学必考点，故单列一条。该条还须讲清一个易混点：**老花眼（老视）不等于远视**——老视是晶状体弹性下降、近点后移（看近不清、看远正常），远视是折光过弱或眼轴过短（远近皆不清、像落在视网膜后），两者矫正镜片同为凸透镜，但成因与机制完全不同。

### 2.3 电磁学 7/9

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [x] | 串并联电路与电流规律 | 初中 | `series-parallel-circuits` |
| [x] | 欧姆定律与伏安法测电阻 | 初中 | `ohm-law` |
| [x] | 电功率与焦耳定律 | 初中 | `electric-power` |
| [x] | 家庭电路与安全用电 | 初中 | `household-circuit` |
| [x] | 电流的磁效应与电磁铁 | 初中 | `electromagnet` |
| [x] | 电磁感应（导体棒切割磁感线） | 初中 | `electromagnetic-induction` |
| [x] | 磁铁插入/拔出线圈 | 高中 | `magnet-coil-induction` |
| [ ] | 库仑定律/电场 | 高中 | — |
| [ ] | 磁场/洛伦兹力 | 高中 | — |

> 本节曾是初中段**最大的覆盖空洞**：原有 2 个 demo 均为高中或跨段，初中电学（串并联、欧姆定律、电功率、家庭电路、电生磁）整段为 0。change `add-middle-school-electricity` 已一次补足 5 条，初中电学从 0 覆盖推进到整段闭合，剩余 2 条为高中段（库仑定律/电场、磁场/洛伦兹力）。

### 2.4 波动 0/2（均为高中段，只保留纯机械波）

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [ ] | 多普勒效应 | 高中 | — |
| [ ] | 驻波 | 高中 | — |

> 干涉、衍射、偏振已按「方案 A」归入光学章节（见第 4.1 节的波动光学部分），本表不再重复列出。

### 2.5 热学 0/3

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [ ] | 物态变化（熔化 / 汽化 / 升华） | 初中 | `state-change` |
| [ ] | 热传导 | 初中 | `heat-conduction` |
| [ ] | 理想气体状态方程 | 高中 | — |

> 说明：`state-change` 原在 3.2 节标为「小学（科学）」并挂第 5 节未决项；本次按学科归入「物理·热学」（初中物理本就含物态变化），归属规则须在 2026-12-13 前随 3.5 节一并落定，否则 `category` 无处可写。两条初中热学条目的目标日期见第 0 节。

### 2.6 声学 0/1

| 状态 | 条目 | 学段 | slug |
| --- | --- | --- | --- |
| [ ] | 声现象（音调 / 响度 / 音色） | 初中 | `sound` |

> 新增章节。声现象是初中物理必考但此前完全空白的一段（音调与频率、响度与振幅、音色的区别），2026-12-12 落地，目标日期见第 0 节。

### 2.7 章节页（hub）清单

`MIN_HUB_MEMBERS = 3`：成员数 ≥3 的章节才产出 `/topic/<slug>/` 页并进入 sitemap，不足 3 的只作为 `topicSlug` 的登记项存在。change `split-topic-by-stage` 落地后的实际分布：

| 章节 slug | title | stage | 成员数 | hub 页 |
| --- | --- | --- | --- | --- |
| `mechanics` | 力学 | 初中 | 13 | 有 |
| `mechanics-senior` | 力学 | 高中 | 3 | 有（恰好达到门槛线） |
| `optics` | 光学 | 初中 | 5 | 有 |
| `electromagnetism` | 电磁学 | 初中 | 6 | 有 |
| `optics-senior` | 光学 | 高中 | 1 | 无 |
| `electromagnetism-senior` | 电磁学 | 高中 | 1 | 无 |

物理章节 6 个 → 4 个有页 + 2 个无页。化学、生物、数学的 8 个章节（`solution`、`chemical-formula`、`acid-base-salt`、`particle-model`、`metal-replacement`、`genetics`、`metabolism`、`function`）成员数均 ≤2，同样不产出页面。

> 力学拆分结果：原 `mechanics` 的 9 个成员中，`pendulum-oscillation`（高中）迁入 `mechanics-senior`，`friction-inclined-plane` 与 `motion-graph` 改为初中单学段口径；新增的 `inclined-plane-force-analysis` 与 `vt-graph`（高中）补入 `mechanics-senior`。拆分当时 `mechanics` 为 8 成员、`mechanics-senior` 为 3 成员。
>
> 后续 `add-mechanics-longtail-demos`（2026-12-16 归档）新增 5 个初中力学演示（`force-diagram`、`friction-factors`、`atmospheric-pressure`、`ice-melting-level`、`pressure-cutting`），`mechanics` 由 8 增至 13；`mechanics-senior` 仍为 3。上表成员数已按归档后的实际值回填。
>
> `mechanics-senior` 恰好卡在最小成员数门槛线上（3/3）：再删一条就会退回「有章节、无页面」的状态，且 sitemap 会同步少一条 URL。后续若调整成员归属，必须同时复核 `npm run sitemap` 的条数与 hub 页清单，不能只看 `demos.json`。
>
> 计划偏差记录：`tasks.md` 7.5 原写「sitemap 由 37 增至 39」、7.7 原写「4 个章节页 + 3 个无页章节」，两者都按「`mechanics-senior` 仍不足 3 成员」估算。实际拆分给 `mechanics-senior` 补了 2 条高中页，成员数达到 3，因此它产出 hub 页，sitemap 实际为 40 条、无页高中章节为 2 个。以本条记录为准。

拆分带出的三条待办（本 change 不处理，须在对应 change 开工前先定口径）：

1. `add-mechanics-longtail-demos`（抛体、碰撞/动量守恒、弹簧振子、圆周运动）：关键词边界需重新确定——这些条目全部是高中段，应直接进 `mechanics-senior`，其关键词不得与 `vt-graph` / `inclined-plane-force-analysis` / `pendulum-oscillation` 在力学簇内重复，且不能再借用初中版已占用的词。
2. `add-mechanics-papers`（力学出卷）：出卷口径需按拆分后确认——初中卷只能从 `mechanics` 的 13 个成员取题（`pendulum-oscillation` 已属高中，不在其中），高中卷从 `mechanics-senior` 取题，跨段共用页（拆分前的那种）已不存在，卷内题源不能混学段。
3. `upgrade-topic-hubs`（章节页正文）：力学章节内容需拆成两份——`mechanics` 与 `mechanics-senior` 同名「力学」但学段不同，`intro` 与正文必须各写一份，不能共用同一段文案。

### 2.8 首页学段分节的内容量落差

change `layer-nav-by-stage` 落地后，首页的章节入口与演示卡片各拆成「初中」「高中」两节。`acid-base-ph` 改判回初中后，实际读数是 **初中 28 : 高中 5**（章节入口 3 : 1），比 `layer-nav-by-stage` 的 proposal/design 里估的「24 : 9」落差更大——高中条目实为 5 条：`inclined-plane-force-analysis`、`pendulum-oscillation`、`vt-graph`、`air-water-refraction`、`magnet-coil-induction`。

`add-mechanics-longtail-demos` 归档后，5 个新演示全部登记为「初中」，落差扩大到 **初中 33 : 高中 5**（章节入口仍为 3 : 1，因为 `mechanics` 只是成员数从 8 增至 13，没有新增章节）。下表按归档后的实际值记录。

| 分节 | 演示卡片 | 章节入口 |
| --- | --- | --- |
| 初中 | 33 | 3（`mechanics`、`optics`、`electromagnetism`） |
| 高中 | 5 | 1（`mechanics-senior`） |

视觉后果：高中节只占一行卡片，读者一眼就能看出「高中内容明显偏少」。这不是布局问题，是内容缺口的真实反映，本 change 有意不用筛选器或折叠掩盖它（折叠会让本就不多的高中内容更看不见）。补内容方向：

- 力学高中段（`add-mechanics-longtail-demos`）：抛体运动、碰撞/动量守恒、弹簧振子、圆周运动——这 4 条全部进 `mechanics-senior`，同时把该章节从「恰好 3 成员」推离门槛线。
- 电磁学高中段：库仑定律/电场、磁场/洛伦兹力——先补到 3 成员，`electromagnetism-senior` 才会产出 hub 页。
- 光学高中段：目前 `optics-senior` 只有 `air-water-refraction` 1 条，波动光学（干涉/衍射/偏振）任一条落地都能把它推近门槛。
- 化学高中段：改判后为 0。盐类水解、弱电解质电离平衡、沉淀溶解平衡等真正的高中口径条目落地后才能重建「高中 → 化学」分支。
- 数学与生物的高中段目前为 0，属长线；数学侧已有三角函数图像变换、圆锥曲线、导数与切线三条候选（见 3.1）。

> `acid-base-ph` 的学段登记已复核并改判为「初中」（`acid-base-salt` 章节随之改判），首页落差因此从 27 : 6 变为 28 : 5，侧栏「高中」下的化学分支消失、只剩物理 5 条。改判理由是初中化学考纲里「酸碱中和与 pH」属初中内容，`split-topic-by-stage` 当时按「定量滴定曲线」的难度口径登记为高中属于误判；副作用是高中内容缺口更明显，需靠上面列出的高中化学条目补回。

### 2.9 侧栏的三层结构

`layer-nav-by-stage` 实施中侧栏方案发生过两次调整。

**第一次是层级反转**：最初保持「学科 → 章节 → 演示」两级、在跨学段同名时给章节标签加「初中/高中」前缀，随后改为「学段 → 学科 → 章节 → 演示」三层，学段成为第一层分组，章节标签回到裸标题。理由是标签前缀把学段信息压进章节名，侧栏会出现一排以学段词开头的标题，读者要先读前缀才知道自己在哪个学段；而且同一学科下初高中章节仍是并排兄弟，学段没有成为可折叠的组织维度。

**第二次是学段层改手风琴且不参与缩进**：学段不是一棵树的层级，而是「分组头 + 手风琴」。同时只展开一个学段（默认初中），它的子级（学科）与分组头左对齐，缩进从学科这一层开始算——即学科 → 章节 → 演示仍是原来的三级缩进，学段没有额外增加一级缩进宽度。这样既保留了「学段是第一层选择」的组织方式，又不会因为多一层嵌套把演示名挤窄。

折叠状态：学段是互斥的单个 `openStage`（默认 `stageOrder[0]`，即初中；再点已展开的学段会收起），学科键 `${stage}:${category}`、章节键 `${stage}:${category}:${topicSlug}` 各自独立。进入演示页时自动把 `openStage` 设为该页学段，并展开对应学科与章节。空分组整层不渲染——高中目前只有物理（5），数学、化学、生物都不会出现空分支。

代价是同一时刻只有一个学段可见，高中内容在侧栏默认不可见（点一下「高中」才展开）。这是手风琴的固有取舍：换来的是侧栏高度从「两段全展开」的 40 余行降到只渲染一段，`npm run verify:layout` 全路由通过。首页的演示卡片区仍是两段全列，高中内容在首页可见。

学段顺序的唯一来源是 `src/lib/site.ts` 的 `stageOrder`，侧栏与首页分节共用；新增学段只需改这一处，否则侧栏会静默丢掉不在 `stageOrder` 里的学段（`seo:check` 已加一条断言兜住这种数据错配）。

---

## 3. 各学科候选清单（数学 / 化学 / 地理 / 生物）

数学、化学、生物各有条目落地，地理仍为 0 覆盖；剩余候选继续按「学段 × 题材」记录，用于后续排序。地理尚未细化到可开工的粒度。

### 3.1 数学（2 个 demo）

`[x]` 已完成　`[ ]` 未开始

| 状态 | 条目 | 学段 | 优先级 | 备注 |
| --- | --- | --- | --- | --- |
| [x] | 二次函数图像与参数（纯滑块参数驱动） | 初中 | P0 | `quadratic-function-graph`，change `add-quadratic-function-graph` 已实施并归档 |
| [x] | 一次函数图像与 k / b 的意义 | 初中 | P0 | `linear-function-graph`，change `linear-function-graph` 已实施并归档；与二次函数共用「参数 → 图像」骨架 |
| [ ] | 勾股定理与图形拼接证明 | 初中 | P1 | `pythagorean`，面积重排动画，交互收益高；见第 0 节 |
| [ ] | 相似三角形与比例 | 初中 | P1 | `similar-triangles`，拖拽缩放，需另一套骨架；见第 0 节 |
| [ ] | 圆的性质（圆周角、切线） | 初中 | P1 | `circle-properties`，见第 0 节 |
| [ ] | 概率初步与频率稳定性 | 初中 | P1 | `probability`，随机采样，属统计类；见第 0 节 |
| [ ] | 三角函数图像变换 | 高中 | P2 | 可复用参数驱动骨架（A / ω / φ） |
| [ ] | 圆锥曲线 | 高中 | P2 | 同上 |
| [ ] | 导数与切线 | 高中 | P2 | 割线趋近切线，可做极限感 |
| [ ] | 平面向量运算 | 高中 | P3 | — |

| 学段 | 尚未细化的候选题材 | 交互价值 |
| --- | --- | --- |
| 小学 | 分数与小数的意义、周长与面积、因数与倍数 | 中（数形结合，静态图即可解释） |
| 高中 | 空间向量与立体几何 | 中高 |

### 3.2 化学（5 个 demo）

`[x]` 已完成　`[ ]` 未开始　「进行中」表示已有 change 但尚未实施

| 状态 | 条目 | 学段 | 优先级 | 备注 |
| --- | --- | --- | --- | --- |
| [x] | 溶解度曲线与饱和溶液（含降温结晶） | 初中 | P0 | `solubility-curve`，change `add-solubility-curve` 已实施 |
| [x] | 化学方程式配平与质量守恒 | 初中 | P1 | `balancing-equations`，天平 + 微粒计数，change `add-middle-school-chemistry` 已实施 |
| [x] | 酸碱中和与 pH 曲线 | 初中 | P1 | `acid-base-ph`，滴定曲线，复用曲线式骨架；同上 |
| [x] | 分子原子模型与化学变化的微观本质 | 初中 | P1 | `particle-model`，前后对照 + 原子守恒；同上 |
| [x] | 金属活动性顺序 | 初中 | P1 | `metal-activity`，置换反应序列；同上 |
| [ ] | 物态变化与混合物分离 | 初中 | P1 | 「物态变化」已拆出至 2.5 热学（`state-change`），「混合物分离」保留在此；归属规则见 3.5 |
| [ ] | 元素周期律 | 高中 | P2 | — |
| [ ] | 化学平衡移动（勒夏特列原理） | 高中 | P2 | — |
| [ ] | 电化学（原电池/电解） | 高中 | P2 | — |
| [ ] | 有机结构与同分异构 | 高中 | P3 | — |

> 说明：本表按「初中 > 小学 > 高中」排序。原标为「小学（科学）」的物态变化已按学科拆分——物态变化归入物理·热学（见 2.5 节），混合物分离留在本表。初中 4 条化学条目于 2026-12-07 → 12-09 由 change `add-middle-school-chemistry` 落地，目标日期见第 0 节。

### 3.3 地理 0

`[x]` 已完成　`[ ]` 未开始

| 状态 | 条目 | 学段 | 优先级 | 备注 |
| --- | --- | --- | --- | --- |
| [ ] | 等高线地形图 | 初中 | P1 | `contour-map`，**地理开科条目**，2026-12-11，见第 0 节 |
| [ ] | 地球自转公转与太阳高度 | 初中 | P1 | `earth-motion`，2026-12-11，三维转动与太阳高度角很难用纸面讲清 |
| [ ] | 气候类型分布 | 初中 | P2 | `climate-zones`，2026-12-12，**止损项** |
| [ ] | 地球与地图、昼夜与四季 | 小学 | P1 | 待细化到可开工粒度 |
| [ ] | 大气环流与洋流、地质构造 | 高中 | P2 | 待细化到可开工粒度 |

> 地理是全站唯一 0 覆盖学科，且侧栏「地理」分组尚未建立。开科三件套（`demos.json` 的 `category: "geography"`、`Layout.tsx` 的 `menuGroups` 分组、Dashboard / Meta 文案与计数）必须在 2026-12-11 当天同步完成，详见第 0.4 节。

### 3.4 生物（2 个 demo）

`[x]` 已完成　`[ ]` 未开始

| 状态 | 条目 | 学段 | 优先级 | 备注 |
| --- | --- | --- | --- | --- |
| [x] | 孟德尔遗传（一对相对性状、棋盘法、3 : 1 分离比） | 初中 | P0 | `mendel-inheritance`，change `add-mendel-inheritance` 已实施 |
| [x] | 光合作用与呼吸作用（净速率、光补偿点） | 初中 | P0 | `photosynthesis-respiration`，change `add-photosynthesis-respiration` 已实施 |
| [ ] | 显微镜使用与细胞结构 | 初中 | P1 | `microscope-cell`，结构辨认类，交互价值中等；见第 0 节 |
| [ ] | 人体系统（血液循环 / 消化） | 初中 | P1 | `human-systems`，流程类知识，适合动态演示；见第 0 节 |
| [ ] | 生态系统与食物链 | 初中 | P1 | `ecosystem`，食物链与能量传递，见第 0 节 |
| [ ] | 减数分裂 | 高中 | P2 | — |
| [ ] | DNA 复制与转录翻译 | 高中 | P2 | — |
| [ ] | 遗传定律计算（自由组合定律） | 高中 | P2 | 可与单因子条目共用棋盘骨架 |
| [ ] | 生态系统能量流动 | 高中 | P3 | — |

> 说明：生物已有「孟德尔遗传实验」与「光合作用与呼吸作用」两个条目落地，`category: "biology"` 与侧栏「生物」分组的归类链路已验证可用；后者以昼夜光照循环驱动光合/呼吸速率曲线，讲清「净速率 = 光合 − 呼吸」与光补偿点，是代谢类知识的第一条。高中段的自由组合定律（9 : 3 : 3 : 1）可复用孟德尔条目的棋盘与抽样骨架，但属于双因子范围，不在该条内实现。

### 3.5 跨学科候选（小学科学）

小学阶段的「科学」常把物理、化学、地理、生物混编，例如物态变化、昼夜四季、植物生长。这类条目在归属上需要先定规则：是按学科归入对应分组，还是单设「小学科学」分组。`state-change`（物态变化）已作为第一个判例先行按学科归入物理·热学（见 2.5 节），其余条目须在 2026-12-13 前按同一条规则定案。

---

## 4. 物理·光学专题（已按新优先级重排）

### 4.1 考纲地图

```
光学
├─ 几何光学
│   ├─ 光沿直线传播 ── 影子 / 小孔成像 ................ [ 空 ]  小学+初中
│   ├─ 光的反射 ────── 反射定律 / 平面镜成像 / 潜望镜 ... [ x ]  平面镜成像
│   ├─ 光的折射 ────── 斯涅尔定律 / 全反射 ............. [ x ]  空气-水折射
│   │                  视深 / 色散(三棱镜) ............. [ 空 ]  初中+小学
│   ├─ 透镜 ────────── 凸透镜成像 ...................... [ x ]  光具座实验/光屏承接
│   │                  凹透镜 / 人眼 ................... [ x ] [ x ]  凹透镜：虚焦点/三条特殊光线
│   │                  近视 / 老花眼与矫正 ............. [ 空 ]  初中（含拓展）
│   └─ 球面镜 ──────── 凹面镜 / 凸面镜 ................. [ 空 ]  初中(低频)
├─ 波动光学（高中）
│   ├─ 干涉 ────────── 双缝 / 薄膜(增透膜) ............. [ 空 ]
│   ├─ 衍射 ────────── 单缝 / 圆孔 ..................... [ 空 ]
│   └─ 偏振 ────────── 自然光 / 偏振片 ................. [ 空 ]
└─ 边界外（近代物理，建议单列）
    └─ 光电效应 / 波粒二象性 ........................... [ 空 ]  高中
```

### 4.2 优先级表

| 优先级 | 方向 | 学段 | 考频 | 现有覆盖 | 交互增益 | 成本 | 依赖 / 备注 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | 平面镜成像（反射定律、虚像、作图） | 初中 + 小学 | ★★★★★ | 已覆盖 | 拖动物体看像与物关于镜面对称、虚像反向延长线 | 低 | 已完成：change `add-plane-mirror-imaging` |
| P1 | 光的色散 / 三棱镜 | 初中 + 小学 | ★★★☆ | 无 | 白光经棱镜分色，n 随 λ 变化 | 低 | `dispersion-prism`，可与 `air-water-refraction` 共用折射计算；2026-12-14 |
| P1 | 光沿直线传播 / 小孔成像 | 小学 + 初中 | ★★★ | 无 | 孔大小 → 像的清晰度与亮度权衡 | 低 | `pinhole`，2026-12-14 |
| P1 | 近视 / 老花眼成因与矫正（凹 / 凸透镜配镜） | 初中 | ★★★★☆ | 部分 | 眼轴 / 折光异常 → 像落在视网膜前或后，换镜片实时拉回视网膜 | 低 | `vision-correction`，复用 `eye-simulation` 眼球骨架；窗口外补强，见 4.3 |
| P2 | 双缝干涉（Δx = Lλ/d） | 高中 | ★★★★★ | 无 | 调 λ/d/L 实时看条纹疏密，纸面插图做不出 | 中 | 条纹渲染可被衍射复用 |
| P2 | 薄膜干涉 / 增透膜 | 高中 | ★★★★ | 无 | 膜厚变化 → 明暗交替，解释镜头镀膜 | 中 | 与双缝共用渲染 |
| P2 | 单缝衍射（与双缝对比） | 高中 | ★★★☆ | 无 | 缝宽变化 → 条纹宽窄与明暗分布 | 中 | 复用双缝渲染 |
| P2 | 偏振 | 高中 | ★★★ | 无 | 旋转偏振片 → 透射光强变化 | 低 | 独立实现，最简单的一个 |
| P2 | 全反射应用 / 光导纤维 | 高中 | ★★★ | 部分 | 在现有折射 demo 内增加「光纤」模式 | 中 | 并入 `air-water-refraction`，不新建页面 |
| P3 | 球面镜（凹面/凸面） | 初中 | ★★ | 无 | 焦点、成像位置 | 低 | `spherical-mirror`，与平面镜成像同批做更省事；2026-12-14，**止损项** |
| P3 | 光电效应 | 高中（近代） | ★★★★ | 无 | 光强/频率 → 光电流、遏止电压 | 中 | 不属「光」章，建议单列为独立 change |

### 4.3 建议的落地顺序

```
第一批（初中优先）   平面镜成像  ──►  色散/三棱镜  ──►  小孔成像
                          │
                          └─ 三者均为低成本、纯几何/光学作图，构成完整的几何光学链路

第二批（高中）       双缝干涉  ──►  薄膜干涉  ──►  单缝衍射  ──►  偏振
                          │
                          └─ 共享「条纹渲染」基础设施，建议一个 change 内打包

第三批（补充）       全反射光纤模式（并入现有 demo）、球面镜、光电效应（单列）
第四批（窗口外）     近视 / 老花眼成因与矫正（`vision-correction`），复用 `eye-simulation` 眼球骨架
```

> 排期已收敛：第一批（色散 / 小孔成像）与球面镜合并到 2026-12-14 的 change `add-middle-school-optics-2`，共 3 条轻量条目；第二批（波动光学）与第三批（光电效应）仍为高中段，不进入第 0 节的初中窗口；第四批（`vision-correction`）虽属初中段，但 0.1 节的 31 条容量已排满，顺延至 12-15 收口后单独排期（见 0.3 表后的说明）。

---

## 5. 已决定的事项与未决问题

### 已决定

1. **站点范围：小学 / 初中 / 高中的 数学、物理、化学、地理、生物 五科。** 当前物理 22 个 demo、化学 1 个 demo、生物 2 个 demo、数学 1 个 demo，地理待建。
2. **优先级：先学段、后学科 —— 初中 > 小学 > 高中。**
3. **干涉 / 衍射 / 偏振 归入「物理·光学」**（方案 A）。
   - 在光学章节内新增「波动光学」子系列，波动章节只保留多普勒、驻波等纯机械波内容。
   - 理由：干涉、衍射、偏振在考纲中本就属于「光」这一章，机械波章节则更适合用多普勒与驻波。
   - 已按此方案调整：第 4.1 节考纲地图、第 2.4 节波动表（0/3 → 0/2）。

### 未决

1. **化学已定为第一个补的学科**，首个条目「溶解度曲线与饱和溶液」已实施并归档（`solubility-curve`）。化学剩余候选见 3.2 节，均未开工。
2. **初中段排期已定：2026-11-30 → 2026-12-14 完成初中全部 31 条，12-15 只做回归**（详见第 0 节）。学科顺序为电学 → 力学 → 数学 → 化学 → 生物 → 地理 → 声热 → 光学；地理于 2026-12-11 开科（`contour-map` + `earth-motion`），因此「地理为 0 覆盖」这一状态在 12-11 当天终结。开科三件套见第 0.4 节第 1 条，必须在同一天同步完成。
3. **小学「科学」的归属规则**（见 3.5）：按学科归组，还是单设分组。**须在 2026-12-13 前定案**，因为 `state-change` 本次按学科归入物理·热学，`category` 取值依赖此规则（见第 0.4 节第 2 条）。
4. **壳层待改（均未开 change）**：
   - `src/components/Layout.tsx` 的 `menuGroups` 已扩充为「数学 / 物理 / 化学 / 生物」四组，**仍缺「地理」**。各分组按 `category` 过滤，因此新增条目只要 `category` 取对应学科值即可自动归类。
   - `src/components/Dashboard.tsx` 的 SEO title/description 与首页大标题已改为覆盖四科的表述（「理科演示平台」），并补充了 `ItemList` 结构化数据与各学科数量摘要。
   - `src/lib/demos.json` 的 `category` 原全为 `physics`；`add-solubility-curve` 已首次写入 `chemistry`，`add-mendel-inheritance` 与 `add-photosynthesis-respiration` 已写入 `biology`，`add-quadratic-function-graph` 已写入 `math`，地理开科时需同步约定其 `category` 取值。
5. **SEO 元数据已收敛为单一事实源**（2026-11-27）：
   - `src/lib/Meta.tsx` 新增 `siteName`、`categoryLabels`、`getDemoBySlug`、`buildDemoSEO`，由 `demos.json` 派生 title 模板、description、keywords、canonical、ogImage 与页面级 `BreadcrumbList` JSON-LD；15 个 demo 页面统一调用 `useSEO(buildDemoSEO(SLUG))`，不再各自硬编码。
   - `src/lib/demos.json` 每条新增 `topic` 字段（力学 / 光学 / 电磁学 / 溶液 / 遗传 / 代谢 / 函数），用于拼装「学科 + 主题」的 title。
   - `index.html` 站点级 title/description/keywords 已改为覆盖数学、物理、化学、生物四科，JSON-LD 改为 `WebSite` + `EducationalOrganization` 的 `@graph`。
   - `public/manifest.json` 与 `public/404.html` 的站点名称同步更新为「理科演示平台」。
   - 待办：`src/components/Layout.tsx` 的 `menuGroups` 仍缺「地理」分组，地理开科时补。
6. **README 与 ROADMAP 的分工已固化**：README 只写「如何新增 demo」，本文件写「做什么、优先级如何」，新增 demo 时只更新本文件。
7. **SEO 硬约束（不可省略，针对 Google Search Console 的两类问题：已抓取未编入索引 / 规范网址配置错误）**。以下七条对所有页面（含首页与新增 demo）永久生效，任何新增或改动页面都必须同时满足：
   - **分享图必须存在**：每个路由都要有 `public/og-{slug}.jpg`（1200×630）。`scripts/gen-og-image.js` 的 routes 由 `demos.json` 自动派生并内置首页（slug `dashboard`），**不要手写路由列表**；生成后脚本会自检缺图并报错。禁止再引用 `og-image.jpg` / `twitter-image.jpg` 这类不存在的旧文件名。
   - **canonical 必须自引用**：页面 canonical 必须与 sitemap 里该页的 URL 完全一致（含结尾斜杠）。首页统一为 `${siteUrl}/`，demo 页统一为 `${siteUrl}/{slug}/`，不得出现无斜杠、测试域名或带追踪参数的写法。
   - **品牌名唯一且不限于物理**：全站（页面 title、`index.html`、`manifest.json`、`404.html`、JSON-LD、`robots.txt` 注释）统一用「理科演示平台」。`src/lib/Meta.tsx` 的 `siteName` 是唯一事实源，`buildDemoSEO` 会自动为每个 demo 标题追加 ` | 理科演示平台`，因此 **`demos.json` 的 `title` 里不要再写品牌名**。站点覆盖数学 / 物理 / 化学 / 生物四科，不得再出现 `Physics Learn` 这类把范围说窄的英文品牌（仓库名用 `letslearn`）。
   - **robots.txt 只保留必要内容**：`User-agent: * / Allow: /` + `Sitemap` 声明。**不要加 `Crawl-delay`**（Bing / Yandex 会真的降速），**不要 `Disallow` 不存在或需要被索引的路径**。
   - **sitemap lastmod 按页计算**：`scripts/gen-sitemap.js` 取每个 demo 自己 `src/demos/<File>.tsx` 的最近提交时间；首页取 `demos.json` + `index.html` + `App.tsx` + `Dashboard.tsx`。**不要把 `demos.json` 混进 demo 页的路径集合**——否则新增任意 demo 会刷新全部页面 lastmod，Google 会判定 lastmod 不可靠而整体忽略。
   - **结构化数据引用的资源必须真实存在**：`index.html` 中 `EducationalOrganization.logo` 指向 `icon-512.png`（`public/` 内已有）。新增 JSON-LD 时不要引用未产出的文件名。
   - **推送凭据文件必须常驻 `public/`**：IndexNow 归属文件 `public/<32 位 hex>.txt`（内容与文件名逐字一致、无尾随换行）与百度验证文件 `public/baidu_verify*.html` 必须留在 `public/` 且不被 `.gitignore` 忽略。缺任一文件时 IndexNow 提交会因服务端抓取失败而 403、百度会撤销站点验证，且 `npm run seo:check` 会直接失败；轮换 key 的正确做法是「删旧文件、加新文件」，代码里没有第二处 key 常量。
   - 校验方式：`npm run seo:check` + `npm run sitemap:check` + `npm run og:image` + 构建后抽查 `dist/` 下各页 `canonical` 与 `og:image` 是否一一对应且返回 200。推送本身由 CI 在 `deploy-pages` 之后执行 `npm run seo:push -- --mode=changed`（IndexNow + 百度普通收录），失败只打 `::warning::`，不阻断部署。该步骤按提交区间判定，只有 `src/demos/*.tsx` 或 `demos.json` 的 SEO 字段、首页源文件发生改动时才提交，纯脚本/文档改动会输出「无需推送」；因此**首次上线（或归属文件刚部署生效）时需手动跑一次 `npm run seo:push -- --mode=full`**：IndexNow 会提交全部 31 条，百度因**每日配额只有 5 条**只提交前 5 条（首页 + 4 个 demo），其余交给 sitemap 自然抓取——百度对超出剩余配额的请求是整体拒绝（`error:400`），不截断就一条都推不进去。百度日志里出现「已回退到官方文档的 http 端点，token 在链路上为明文」属预期——`data.zz.baidu.com` 的证书只签了 `*.baidu.com`，不覆盖两级子域名，脚本先试 https 再回退，不要当成故障；若哪天该域名补齐证书，回退会自动消失。

---

## 6. 新增 demo 的落地清单

具体操作步骤见 [README.md](./README.md) 的「How to add a new demo」一节，此处只列检查项：

- [ ] 新建 `src/demos/<Name>.tsx`
- [ ] 在 `src/lib/demos.json` 追加元数据（slug / name / category / path / description / keywords），`category` 需取对应学科
- [ ] 在 `src/lib/demoIcons.tsx` 增加 slug 的图标映射
- [ ] 在 `src/App.tsx` 的 `demoComponents` 注册组件
- [ ] 在 `src/lib/content/<slug>.ts` 写正文并在 `src/lib/content/index.ts` 注册：中文字符数 800–1500、主关键词密度 ≤5/千字、FAQ ≥3 条（`npm run seo:check` 会逐条断言）
- [ ] 确认该 slug 的 `topic` 已在 `src/lib/topics.json` 中登记：成员数 ≥3 的 topic 会自动产出 `/topic/<slug>/` hub 页并反向挂到本页内链，无需手工加路由
- [ ] 运行 `npm run sitemap` 重新生成站点地图（`npm run sitemap:check` 校验同步，hub 路由一并派生）
- [ ] 运行 `npm run og:image` 生成该页分享图（`og:image` 会自动覆盖新 slug，缺图会报错）
- [ ] 运行 `npm run seo:check` 确认 IndexNow 归属文件、百度验证文件与推送集合仍与 sitemap 一致
- [ ] 合并后在 CI 日志确认 `Push to search engines` 步骤已推送该 slug（百度通道需仓库已配置 `BAIDU_TOKEN`）
- [ ] 核对 SEO 硬约束（第 5 节第 7 条）：canonical 带尾斜杠、`og:image` 可访问、品牌名统一、robots.txt 无新增禁用项
- [ ] 核对交互闭环：拖动 / 键盘调整任一参数时画布与 KPI 必须逐格同步重绘（重绘回调不得依赖会被闭包锁死的 state 值，改用 ref 快照承载参数）
- [ ] 回到本文件勾选对应条目，补上 slug，并更新第 1 节的学科 × 学段计数

---

## 7. 演示参与度（engagement）专项

本节记录 GA4 engagement 数据的判读结论、已落地的改动，以及 change `fix-demo-engagement-blockers` 未覆盖、仍需单独排期的剩余项。

### 7.1 数据基线

GA4 的 engagement rate 是「非跳出会话占比」，样本小的页面噪声极大（会话数不足 100 时，单条会话就能让读数跳动 1 个百分点以上），因此只把明显偏离的页面当作线索，不当作结论。

| 路由 | 读数 | 判读 |
| --- | --- | --- |
| `convex-lens` | 高（对照） | 拖动光源 / 光屏后画布即时响应，现象与预期一致，交互闭环完整 |
| `air-water-refraction` | 偏低 | 折射率滑块改了画布不响应（闭包陈旧），且调到临界条件后画布没有任何「全反射」反馈 |
| `friction-inclined-plane` | 偏低 | 默认倾角 0°，首屏 KPI 全是 0，页面看起来像「还没加载完」 |

> 内链已落地后，单页读数不再只由页面自身解释：页面底部的「相关演示」与三段面包屑提供了稳定出口，`convex-lens` 这类高参与页可以把流量导向同 topic 的折射 / 平面镜页，hub 页也会把成员页聚成一组。因此后续再读 engagement 时，须先区分「页面本身留不住人」与「页面之间导不出去」两种情况，再决定改哪一处。

### 7.2 已落地（change `fix-demo-engagement-blockers`）

1. 物理层补齐全反射判定：`snellFresnel` 返回 `criticalAngle` 与 `isTIR`，全反射时 `R = 1 / T = 0`（[refraction.ts](src/lib/physics/refraction.ts)）。
2. `air-water-refraction` 改为 ref 快照驱动重绘，滑块先写 ref 再重绘，修掉折射率闭包陈旧（[AirWaterRefraction.tsx](src/demos/AirWaterRefraction.tsx)）。
3. 全反射的视觉闭环：隐藏折射光与折射角标注、画布内给出「全反射：无折射光」提示、KPI 增到 5 项并常驻临界角读数。
4. 能量分配改由亮度编码：三条光线线宽统一为 4px，反射光与折射光的不透明度分别取 `0.25 + 0.75 * R` 与 `0.25 + 0.75 * T`，修掉原 `2 + 8 * R` / `2 + 8 * T` 让折射光比入射光粗 2.4 倍、且全反射时反射光比入射光粗 2.5 倍的问题。
5. `friction-inclined-plane` 默认倾角改为 24°（低于 μ=0.5 对应的 26.6°），首屏即处于自洽的静止态：Gx = f = 39.9 N、`f / f_max = 89%`。
6. 两页补齐 `title` 与关键词（9 / 10 条，均高于全站均值 8.87），预渲染标题与 `og:title` 同步。
7. 布局验证脚本扩到 5 档视口（含 390×844 与 768×1024），并新增「未滚动时的画布首屏可达性」报告项（只报告、不影响退出码）。
8. 全站 30 条演示补齐可索引正文（[content/](src/lib/content/index.ts)）：每页导语 + 3–5 段讲解 + 1 道例题 + 2–3 条误区，中文字符数 800–1500、主关键词密度 ≤5/千字，正文位于 `data-demo-row` 之后、标题从 `h2` 起，不占画布同屏高度。
9. FAQ 结构化数据：每页正文 FAQ ≥3 条，`Meta.tsx` 追加 `FAQPage` 节点、`mainEntity` 由正文 FAQ 逐条映射，与既有 `LearningResource` / `BreadcrumbList` 并存。
10. 内链体系：页面底部「相关演示」按同 topic 优先 + 同 category 补齐派生 3 条，面包屑升级为「首页 → 章节 → 当前」三段可点击，成员数 ≥3 的 topic 自动产出 `/topic/<slug>/` hub 页并与成员页双向互链。

### 7.3 剩余项（按优先级）

已随 change `improve-demo-retention` 落地、不再排期的三项：首屏折叠（原理区下沉 + 页头压缩，断言进 `verify:layout`）、交互埋点（`slider_change` / `play_click` / `tir_reached` / `hub_click`，GA4 事件真值 + Clarity 可达性参照 + 百度仅页面级 PV）、移动端 KPI 高度（窄屏两行网格）。

三端计数基线记录方式（待线上部署满 7 天后填入实测值）：

- 三端绝对值不可相加，也不能直接相减：GA4、Clarity 与百度统计的采样、去重与会话切分规则不同，同一用户在三端的计数天然不一致；百度的 PV 更不能与任何事件数相比。
- 唯一可用的事件级比对口径是「同一事件名 + 同一 slug」的 **GA4 : Clarity 比值**，例如 `clarity(slider_change) / ga4(slider_change)`（Clarity 侧 slug 取自会话标签，不保证与 GA4 逐事件对齐）。两端都境外，但 Clarity 国内未被阻断、GA4 常被阻断，因此该比值应读作 **GA4 的可达率 / 丢失率**，而非「两端覆盖度对比」：比值稳定说明 GA4 可达率稳定，比值升高说明更多访客只能被 Clarity 记录。
- 百度统计只作访问量级参考，单列记录 PV/UV，不与事件数相比。
- 基线表按事件逐行填写，每行只记比值与样本量（两端各自的事件计数），不记「合计」。

| 事件名 | slug 口径 | GA4 计数 | Clarity 计数 | 比值（Clarity/GA4） | 记录日期 |
| --- | --- | --- | --- | --- | --- |
| `slider_change` | GA4 按 demo slug；Clarity 按会话标签 | 待填 | 待填 | 待填 | 待填 |
| `play_click` | 同上 | 待填 | 待填 | 待填 | 待填 |
| `tir_reached` | 仅光学演示 | 待填 | 待填 | 待填 | 待填 |
| `hub_click` | GA4 记来源 → 目标；Clarity 只记事件名 | 待填 | 待填 | 待填 | 待填 |

| 指标 | 口径 | 数值 | 记录日期 |
| --- | --- | --- | --- |
| 百度统计 PV | 全站页面浏览，仅作访问量级参考 | 待填 | 待填 |

| 优先级 | 议题 | 现状与依据 | 建议做法 | 建议 change |
| --- | --- | --- | --- | --- |
| P1 | 全站元数据补齐 | 已随 change `optimize-mechanics-metadata` 收口（当时 31 条）；`add-mechanics-longtail-demos` 新增 5 条后实测 38 条全部有 `title`，关键词共 381 个、均值 10.03，无一条低于 8，泛词黑名单（11 个）零命中 | 已落地；后续新增 demo 由 `npm run seo:check` 的六项元数据断言兜底 | 已完成 |
| P2 | 跨簇重复关键词 | change `split-topic-by-stage` 已清掉电磁学三条（`电磁感应` / `法拉第定律` / `楞次定律`）：初中页改声明「电磁感应现象、导体棒切割磁感线、右手定则、发电机原理」，高中页改声明「法拉第电磁感应定律、楞次定律、磁通量变化率」。仍余 2 条：`函数图像` 被 `quadratic-function-graph` 与 `linear-function-graph` 共用；`化学方程式` 被 `balancing-equations` 与 `metal-activity` 共用。`npm run seo:check` 对这两条只打印告警 | 由后续内容梳理统一改写，按「一个词只由一页承接」重新分配；不跨学科顺手改，避免改动面扩散到非本 change 的页面 | 待排期 |
| P2 | 重绘范式回归 | 全站 30 个演示的重绘范式已普查完毕，仅 `air-water-refraction` 存在混合写法导致的闭包陈旧，其余均为单一范式 | 保留第 6 节新增的「交互闭环」检查项，新增 demo 时逐条核对 | 流程项，不单开 change |

> 「页面内链与推荐位」（原 P1，建议 change `add-related-demos`）已随 `grow-search-acquisition` 落地，不再排期：每页底部「相关演示」按同 topic 优先派生 3 条，面包屑升级为三段可点击，成员数 ≥3 的 topic 自动产出 hub 页并双向互链。

#### 来自已归档 change `improve-demo-retention` 的遗留验收项

该 change 的功能项已全部落地并归档，以下 7 项是归档时未勾掉的验收/运营动作，按「能否离线做」分成两类，不再占用 change 生命周期：

| 原任务号 | 议题 | 现状 | 建议做法 |
| --- | --- | --- | --- |
| 2.9 | 本地零请求验收（可离线） | 代码已按线上域名守卫上报，但未实测 | `localhost` 与 `npm run build:prerender` 下确认对 `googletagmanager.com`、`clarity.ms`、`hm.baidu.com` 零请求，且静态 HTML 未新增脚本标签 |
| 2.10 | SDK 拦截降级验收（可离线） | 未实测 | 模拟 `clarity.ms` 拦截/超时，确认 GA4 仍收事件、页面无报错、`clarity.q` ≤ 20 条；再模拟 `hm.baidu.com` 拦截 |
| 2.13 | Clarity API 文档核对（可离线） | 未核对 | 确认事件名字符上限、每会话标签键数、自定义事件是否需面板预注册（本 change 只用 1 个 `slug` 键） |
| 2.1 | 百度站点域名与 Clarity 桩核对 | 需登录百度后台 | 核对域名是否为 `learn.letsdoit.today`，确认 Clarity project id `zj81ic7h4z` 的桩在 `index.html` 守卫内 |
| 2.12 | 线上三端事件验证 | 需线上部署 | 4 个事件出现在 GA4 实时报告与 Clarity Events 面板，Clarity 会话带 `slug` 标签，百度侧只新增 PV |
| 2.14 | 百度 PV 未归零 | 需线上部署 | 已移除 `window._hmt = window._hmt || []`，确认 PV 仍在增长；若归零则恢复该行（不影响 GA4 / Clarity） |
| 4.6 | GA4 : Clarity 基线回填 | 口径与空表已在本节上方 | 线上流量满 7 天后按事件逐行填实测比值 |

### 7.4 判读纪律

- engagement 只作线索：先用「交互闭环是否完整」与「首屏是否看到画布」这两条可验证的机制解释读数差异，再决定是否改动页面；不要为提升读数去堆砌文案。
- 任何改动的验收都以脚本为准：`npm run verify:layout` 的首屏可达性行、`npm run build`、`npm run seo:check`、`npm run build:prerender` 四项全绿才算完成。

---

## 8. 搜索侧指标周记录

本节记录 Search Console 与百度搜索资源平台的周度读数，用于判断「新增正文 + FAQ 结构化数据 + 内链 + hub 页」是否真的带来曝光与点击。**每周固定一天填一行，缺失的字段写「无数据」而不是留空**，否则无法区分「读数为 0」与「没取到数」。

取数口径：

- **曝光 / 点击 / CTR**：Search Console「效果」报告，按整站口径，时间范围取自然周（周一至周日）。CTR 由前两项相除得到，不单独取数。
- **已编入索引 / 已抓取未编入索引**：Search Console「网页」报告的两个计数，同一天取数，避免不同步。
- **百度口径**：百度搜索资源平台的「索引量」与「流量与关键词」，仅记总量，不与 GA4 或 Search Console 相加。
- 结构化的改动（新增正文、新增 FAQ、新增 hub 页）在表下「本周改动」一行注明，便于把读数变化与具体改动对齐。

| 周起始日期 | 曝光 | 点击 | CTR | 已编入索引 | 已抓取未编入索引 | 百度索引量 | 本周改动 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 待填 | 无数据 | 无数据 | 无数据 | 无数据 | 无数据 | 无数据 | 全站 30 页正文 + FAQPage 上线、hub 页与内链上线 |

> 判读纪律沿用 7.4：单周读数不构成结论。只有当「已编入索引」连续两周上升、且「已抓取未编入索引」同步下降时，才认定正文与结构化数据被有效收录；若曝光上升而点击不动，先查标题与描述，不要继续加正文。

### 8.1 来自已归档 change `grow-search-acquisition` 的遗留项

该 change 的功能项已全部落地并归档，主规格已并入 `openspec/specs/`（`content-depth`、`internal-linking`、`search-visibility`、`topic-hub-pages`）。以下 3 项是归档时未勾掉的外部/运营动作：

| 原任务号 | 议题 | 现状 | 建议做法 |
| --- | --- | --- | --- |
| 6.2 | GSC 验证文件 | 未落地：`public/` 中只有百度验证文件与 IndexNow key，无 GSC 文件 | 从 Search Console 后台下载验证文件放入 `public/`，确认 `npm run build` 后 `dist/` 保留且内容逐字一致 |
| 8.2 | `npm run seo:check` 全绿 | 四项新增校验中仅 GSC 验证文件一项未通过 | 依赖 6.2 |
| 5.4 | sitemap / OG 重生成与推送 | `public/sitemap.xml` 已含 4 条 `/topic/` 路由，但推送未执行 | 重跑 `npm run sitemap` + `npm run og:image`，再执行 `npm run seo:push` 推送新增 URL |

> `search-visibility` 的「验证文件常驻 public」与「seo:check 覆盖验证文件校验」两条 requirement 当前**未被代码满足**（缺 GSC 文件）。这两条是有意保留的契约，未按「代码未满足就删」处理；补齐 6.2 即自动满足。