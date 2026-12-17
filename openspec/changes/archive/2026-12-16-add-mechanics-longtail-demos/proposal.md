# Proposal

## Why

现有 9 个力学页覆盖的是「概念演示」，但搜索里体量更大的是题型级查询：受力分析怎么画、摩擦力方向怎么判断、冰块融化后液面怎么变、托里拆利实验怎么做、柱形容器切割叠加怎么算、杠杆最小动力怎么找、滑轮组怎么绕、斜面机械效率怎么算。这类查询需要「装置 + 步骤 + 可拖动」，静态图文很难讲清，正是本站唯一的护城河。

同时 3 个既有演示接不住同一装置的不同问法：`lever-balance` 只有平衡条件、没有最小动力；`pulley` 的绳段数由装置类型写死，不能自定义绕法；`work-energy` 的斜面只算功与能量，不算机械效率。

## What Changes

- 新增 5 个演示（各自含组件、`demos.json` 条目、正文模块、spec、OG 图与 sitemap 派生）：
  - `force-diagram`：受力分析作图，可逐个添加/删除力，错误示范与正确画法对照。
  - `friction-factors`：水平面上拉动物体，观察滑动摩擦力随压力与接触面粗糙程度的变化，含摩擦力方向判断。
  - `ice-melting-level`：冰块在液体中融化后液面升降的几何推理动画，一页一题型。
  - `atmospheric-pressure`：托里拆利实验 + 连通器 + 流体压强与流速三个场景共用一套 p=ρgh 骨架。
  - `pressure-cutting`：柱形容器切割与叠加后的压力、压强对比。
- 扩展 3 个既有演示（同一 URL 增加场景，不新增页面）：
  - `lever-balance` 新增「最小动力」场景（力臂最大 → 动力最小），并补建该演示此前缺失的 spec。
  - `pulley` 新增自定义绳段数 n=2/3/4 与绕线方向提示。
  - `work-energy` 新增斜面机械效率 η = Gh/(Fs) 场景，并给出额外功来源。
- 内链按「题型簇」手工指定：受力分析 ↔ 摩擦力 ↔ 运动图像；压强 ↔ 浮力 ↔ 大气压；杠杆 ↔ 滑轮 ↔ 功与机械效率。
- 关键词归属随簇表同步落地：更新 `scripts/seo-check.js` 的 `MECHANICS_CLUSTER` 与 `KEYWORD_OWNERS`，为 5 个新页划出专属词，并守住三条边界（`force-diagram` 不碰「受力分析」、`friction-factors` 不碰「斜面摩擦」、`atmospheric-pressure` 不碰「液体压强」「深度与压强」「p=ρgh」）。

非目标：不为长尾词新建薄内容页；不做「公式大全」聚合文章（该职责交给 `upgrade-topic-hubs`）。

## Capabilities

### New Capabilities

- `force-diagram`: 受力分析作图演示的行为契约：研究对象选择、逐力添加与删除、力的方向与作用点、错误画法对照。
- `friction-factors`: 摩擦力演示的行为契约：滑动摩擦力随压力与接触面变化、静摩擦与滑动摩擦的区分、摩擦力方向判定。
- `ice-melting-level`: 冰块融化液面变化演示的行为契约：浮力与排开体积的联动、液面升降结论与推理依据。
- `atmospheric-pressure`: 大气压演示的行为契约：托里拆利实验、连通器与流速场景共用 p=ρgh 读数与结论。
- `pressure-cutting`: 柱形容器切割叠加演示的行为契约：切割与叠加后压力、压强、密度的对比计算。
- `lever-balance`: 杠杆演示的行为契约（该演示此前没有 spec）：力臂可视化、平衡条件、三类杠杆判定，以及新增的最小动力场景。

### Modified Capabilities

- `pulley`: 绳段数不再由装置类型写死，新增自定义绕法与绕线方向提示。
- `work-energy`: 新增斜面机械效率场景，功与能量场景的读数需与该场景共存。

## Impact

- `src/lib/demos.json`：新增 5 条、修改 3 条的 `topic`/`keywords`/`description`（`title` 与 `stage` 由 `optimize-mechanics-metadata` 的规则产出，本 change 需按该规则书写）
- `src/demos/`：新增 5 个演示组件，修改 `LeverBalance.tsx`、`Pulley.tsx`、`WorkEnergy.tsx`
- `src/App.tsx`：注册 5 条新路由与 `demoComponents` 映射
- `src/lib/demoIcons.tsx`：新增 5 个图标映射
- `src/lib/content/`：新增 5 个正文模块并注册进 `content/index.ts`，修改 3 个既有模块
- `src/lib/relatedDemos.ts`：新增题型簇的手工指定能力
- 派生链路：`public/sitemap.xml`、`public/og-*.jpg`、`dist/{slug}/index.html` 自动纳入 5 个新页
- `topics.json` 力学 hub 成员自动从 9 增至 14，`/topic/mechanics/` 成员列表与成员数文案随之变化
- 题库：`add-mechanics-papers` 依赖本 change 的 `force-diagram` slug