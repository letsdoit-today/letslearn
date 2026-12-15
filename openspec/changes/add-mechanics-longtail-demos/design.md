# Design

## Context

现有演示统一走同一条链路：`src/demos/<X>.tsx` 提供画布与交互，`src/lib/demos.json` 提供元数据，`src/lib/content/<slug>.ts` 提供正文，`src/lib/Meta.tsx` 派生 SEO，`scripts/` 负责 sitemap、OG 图与预渲染。`DemoMain` 已把画布、控制区与 KPI 条约束在同一屏内，`verify:layout` 会校验这条约束。

既有演示的物理计算被抽到 `src/lib/physics/<slug>.ts`（如 `pulley` 的 `computePulley` 与 `PULLEY_PRESETS`），演示组件只负责绘制与交互。新演示沿用这一分层。

## Goals / Non-Goals

**Goals:**

- 5 个新页各自只回答一个题型，页内不做「知识点全家桶」。
- 3 个既有页在同一个 URL 内增加场景，避免同装置拆成多个 URL 造成自食。
- 内链按题型簇组织，而不是按 `topic` 机械派生。

**Non-Goals:**

- 不追求覆盖 Gemini 词表里的每一个词。
- 不为每个新页写「公式大全」正文（公式表由 `upgrade-topic-hubs` 在章节页承担）。
- 不引入新的可视化依赖，继续用 `@svgdotjs/svg.js` 手绘。

## Decisions

### 1. 新页复用既有骨架，而不是每页从零设计

- `friction-factors` 复用 `FrictionInclinedPlane` 的「斜面 + 受力分解 + 临界虚线」骨架，把倾角改为 0° 并增加砝码与接触面切换。
- `atmospheric-pressure` 复用 `Pressure` 的液体压强场景（`p = ρgh`、深度滑块、p-h 直线），叠加托里拆利与连通器两种装置形态。
- `ice-melting-level` 复用 `Buoyancy` 的「排开体积 + 液面上升」几何，增加「融化后体积」的第二组读数。
- `pressure-cutting` 复用 `Pressure` 的固体压强场景（`p = F/S`、受力面积对比条），增加切割/叠加两个操作。
- `force-diagram` 没有可复用骨架，是唯一需要从零搭建画布的页面（箭头对象、拖拽手柄、错误对照）。

理由：骨架复用的页面能在一到两天内完成，从零搭建的页面需要更长时间，先做能复用的是排期上的必然选择。

### 2. 既有页用「场景切换」而不是新增 URL

`lever-balance`、`pulley`、`work-energy` 都已有 `scenes` 或等价机制。最小动力、自定义绳段数、斜面机械效率都是同一装置的另一种问法，放进同一 URL 既不会产生薄页，也能让同一批关键词集中到一页。

代价是页面变长、控制区变密。缓解：每个场景只保留该场景需要的控件，切换场景时隐藏无关控件，`verify:layout` 保证同屏约束不被破坏。

### 3. 内链簇与关键词归属用同一张簇表

现有 `getRelatedDemos` 按同 `topic` 取前 3 条，语义上与题型无关。新增一个可选的 `cluster` 字段（写在 `demos.json`），`getRelatedDemos` 优先取同 `cluster` 的成员，不足时再回落到同 `topic`。

簇划分：
- 受力簇：`force-diagram`、`friction-factors`、`friction-inclined-plane`、`motion-graph`
- 压强簇：`pressure`、`buoyancy`、`atmospheric-pressure`、`pressure-cutting`、`ice-melting-level`
- 功与机械簇：`lever-balance`、`pulley`、`work-energy`

理由：簇内互链把「同一题型的不同问法」连成一条路径，簇间链接留给 hub 页。备选方案是继续按 `topic` 派生，被否决——力学 14 个成员里同 topic 取前 3 条会让每个页面都链到同样三个邻居。

**簇同时决定关键词归属。** 簇内成员互相链接意味着它们共享同一批查询意图，如果不划词，簇内自食会比跨 topic 更严重。因此本 change 必须同步更新 `optimize-mechanics-metadata` 引入的 `MECHANICS_CLUSTER` 与 `KEYWORD_OWNERS`，并按下表分配新增词（已有页的词不改，只新增）：

| 词 | 唯一承接页 |
|---|---|
| 受力分析作图、受力图、力的示意图、力的作用点、漏力与多力 | `force-diagram` |
| 滑动摩擦力、静摩擦力、摩擦因数、接触面粗糙程度 | `friction-factors` |
| 斜面摩擦、临界角、tanθ=μ、受力分析 | `friction-inclined-plane`（既有归属不变） |
| 冰块融化液面、排开体积、浮力与液面升降 | `ice-melting-level` |
| 大气压、托里拆利实验、水银柱、连通器、流体压强与流速 | `atmospheric-pressure` |
| 柱体切割、柱体叠加、切割后压强、压强与受力面积 | `pressure-cutting` |
| 压力、压强、p=F/S、p=ρgh、深度与压强、液体压强 | `pressure`（既有归属不变） |
| 浮力、阿基米德原理、排开液体、浮沉条件 | `buoyancy`（既有归属不变） |

三处必须守住边界：

1. `force-diagram` MUST NOT 声明「受力分析」——该词归 `friction-inclined-plane`。`force-diagram` 的差异化在「作图过程」（逐力添加、错误画法对照），不在「受力分析」这个词本身。
2. `friction-factors` MUST NOT 声明「斜面摩擦」「临界角」，`friction-inclined-plane` MUST NOT 声明「滑动摩擦力」。
3. `atmospheric-pressure` MUST NOT 声明「液体压强」「深度与压强」「p=ρgh」，这三个词归 `pressure`。

### 3a. 为什么 `atmospheric-pressure` 独立成页，而不是并入 `pressure`

备选方案是把它做成 `pressure` 的第三个场景（不新增 URL），彻底消除与 `pressure` 争词的可能。否决理由有三条：

- `pressure` 现有 spec 已覆盖「固体压强」与「液体压强」两个场景，再叠加托里拆利、连通器、流速三个装置，同页会出现五套控件，`DemoMain` 的同屏约束（`verify:layout` 校验）很难守住。
- 「托里拆利实验」「连通器」「流体压强与流速」是三个独立的装置级查询，各有自己的解法；合并成一页后这些词只能挤在同一个标题里，标题必然变长且意图混杂。
- 三者的共同点只有 `p=ρgh` 这一个公式，而该词已归 `pressure`；合并后 `pressure` 会同时承接「固体压强计算」与「大气压实验」两类意图，反而降低单页的主题聚焦度。

代价是必须靠关键词归属表守住边界（见上表第 3 条），一旦漏写就会两页争词。这是本 change 里最需要人工核对的一处。

### 4. 一页一题型，正文结构固定

新页正文沿用既有 `DemoContent` 结构（intro + 3–5 段 + 误区 + FAQ≥3），但内容口径改为「题型三步」：这道题问什么 → 用什么判据 → 怎么算。不写「本章概述」这类与页内装置无关的段落。

### 5. 排期按「可复用骨架」优先

顺序：`friction-factors` → `atmospheric-pressure` → `ice-melting-level` → `pressure-cutting` → `force-diagram`；3 个既有页的扩展与 `friction-factors` 同期完成，因为它们共用骨架与数据层。

理由：先上线的页面能更早进入收录周期，而 `force-diagram` 成本最高、但对「受力分析」整簇的内链价值也最大，放在最后但仍须在本轮完成。

## Risks / Trade-offs

- **5 个新页同时上线，正文与题目质量容易被摊薄。** 缓解：每页正文必须包含该题型的完整三步与 1 道例题（`optimize-mechanics-metadata` 定义的 `example` 字段），缺例题不许上线。
- **`force-diagram` 的拖拽箭头交互复杂，容易破坏同屏约束。** 缓解：先做静态三种情形 + 单箭头拖动，验证 `verify:layout` 通过后再扩到多箭头。
- **`pulley` 改成直接选 n 会改变既有预设行为。** 缓解：保留原 4 个预设（映射到 n=1/2/2/4），只把「装置类型」控件替换为「绳段数」控件，避免预设失效。
- **`work-energy` 增加第三个场景会让控制区过密。** 缓解：按场景隐藏控件，机械效率场景只保留质量、高度、倾角、摩擦因数四项。
- **`cluster` 字段会扩大 `demos.json` 的派生面。** 缓解：`cluster` 不参与 URL 与 sitemap 派生，只影响内链；`seo-targets.js` 的 `SEO_FIELDS` 不加入该字段，避免无意义的全量推送。