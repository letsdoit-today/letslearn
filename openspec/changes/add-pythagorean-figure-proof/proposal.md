# Proposal

## Why

`topics.json` 的「勾股定理」引言已经把两条证明路径并列写出来：赵爽弦图用「整体 = 部分和」，毕达哥拉斯图「直接把三个正方形挂在三边上，用面积相等说明平方关系」。但平台只有 `pythagorean-chord` 兑现了前者，后者没有任何页面承载——主题引言承诺了一个入口，站内却点不到。

更关键的是证明机制：如果新页只是把三个正方形挂上三边并标出 a²、b²、c² 的面积读数，那等于把待证结论当作前提展示，属于验证而非证明，教学价值低于已有的弦图页。要让这条路径真正成立，必须换一种与「拼图」不同的变换——欧几里得《几何原本》的等积剪切：从直角顶点作斜边垂线，用「底不变、高不变 ⇒ 面积不变」把 a²、b² 两个正方形分别剪成两块长方形，恰好铺满斜边正方形。这样既保住了「三个正方形挂三边」的毕达哥拉斯图形状，又把证明落在等积变换上，与弦图的拼图法形成互补而非重复。

## What Changes

- 新增演示 `pythagorean-figure`（路由 `/pythagorean-figure/`）：三正方形挂三边的毕达哥拉斯图 + 欧几里得等积剪切证明。
  - 画布左侧为直角三角形的三边正方形（a²、b²、c²），右侧为等积变换区：从直角顶点向斜边作垂线，把 c² 分成两块长方形，再把 a²、b² 剪切/拉伸成同底同高的长方形，逐块填入两块长方形。
  - 提供分步（挂正方形 → 作垂线 → 剪切 a² → 剪切 b² → 拼满 c²）与直角边滑块，任意 a、b 下证明都精确成立。
  - 保留平方和堆叠条以外的面积对照读数，但读数只作辅助，主体叙事是等积变换。
- 正文模块 `src/lib/content/pythagorean-figure.ts`：解释「为什么面积相等是证出来的而不是看出来的」，并显式区分与弦图（拼图法）的分工。
- 登记链路：`demos.json`、`App.tsx`、`demoIcons.tsx`、`topics.json`（主题引言由「三个演示」改为「四个演示」并补一条证明路径说明）。
- 关键词分工：新页占「毕达哥拉斯图 / 三个正方形 / 欧几里得证法 / 等积变换 / 剪切」，`pythagorean-chord` 保留「赵爽弦图 / 拼图证明 / 面积等式」并把「毕达哥拉斯图」从主关键词中让出。

非目标：不修改 `pythagorean-chord` 的交互与画布；不新增第四个证明页；不改 `MIN_HUB_MEMBERS` 与 hub 派生规则；不把流体/液体填充类演示引入本页。

## Capabilities

### New Capabilities

- `pythagorean-figure-proof`: 以毕达哥拉斯图（三边正方形）为图形载体、以欧几里得等积剪切为证明机制的演示契约——包括三正方形摆放、垂线与剪切步骤、任意 a/b 下两块长方形精确铺满 c²、分步高亮与读数口径。

### Modified Capabilities

（无）

## Impact

- `src/demos/PythagoreanFigure.tsx`（新增）
- `src/lib/content/pythagorean-figure.ts`（新增）、`src/lib/content/index.ts`（注册）
- `src/lib/demos.json`（新增条目，`topicSlug: pythagorean`、`cluster: pythagorean`）
- `src/App.tsx`（组件映射）
- `src/lib/demoIcons.tsx`（新图标，避开已占用的 Puzzle / Ruler / Box）
- `src/lib/topics.json`（pythagorean 引言更新）
- `src/lib/palette.ts`（若需新的剪切/填充语义色，优先复用 `geoSquareA/B/C`、`geoHypotenuse`、`geoRightAngle`）
- 派生链：`public/og-pythagorean-figure.jpg`（`npm run og:image`）、`sitemap.xml`、预渲染、`npm run verify:layout`
- 内链：`pythagorean` 簇内四个演示互链自动生效；`pythagorean-chord` 正文与 FAQ 需把「本页只用弦图」的说法与新的毕达哥拉斯图页对齐