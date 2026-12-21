# Tasks

## 1. 演示组件

- [x] 1.1 新建 `src/demos/PythagoreanFigure.tsx`，实现几何计算层：三正方形、垂足 `F`、两块长方形 `R_a` / `R_b` 的解析顶点，以及动态包围盒比例尺
- [x] 1.2 实现五步叙事（`squares` / `altitude` / `transformA` / `transformB` / `fill`）与分步高亮，切换步骤立即重绘
- [x] 1.3 实现三锚点线性插值的等积变换动画（`requestAnimationFrame`，约 600ms）与「重播变换」按钮
- [x] 1.4 接入 `KpiBar`（a、b、c、a²、b²、c²、a²+b²、R_a+R_b−c²）、`ParamSlider`（a、b 双滑块 + 预设）、`CanvasLegend`、`OperationHint`、`PrincipleCard`
- [x] 1.5 处理标注避让：屏幕边长小于阈值时隐藏对应面积标注

## 2. 正文与登记

- [x] 2.1 新建 `src/lib/content/pythagorean-figure.ts`，写明等积变换证明链、与弦图页的分工、误区与 FAQ，并在 `src/lib/content/index.ts` 注册
- [x] 2.2 `src/lib/demos.json` 新增 `pythagorean-figure` 条目（`topicSlug: pythagorean`、`cluster: pythagorean`、标题/描述/关键词）
- [x] 2.3 `src/App.tsx` 注册组件映射与路由
- [x] 2.4 `src/lib/demoIcons.tsx` 为新 slug 分配未占用图标
- [x] 2.5 `src/lib/topics.json` 更新 `pythagorean` 引言：三个演示改为四个，并写明两条证明路径的分工
- [x] 2.6 调整 `pythagorean-chord` 的 keywords（让出「毕达哥拉斯图」）与正文中对新页的内链表述

## 3. 回归

- [x] 3.1 `npm run og:image` 生成 `public/og-pythagorean-figure.jpg`
- [x] 3.2 `npm run build` 通过（含 `tsc`）
- [x] 3.3 `npm run verify:layout`：`/pythagorean-figure/` 在 5 个视口（390×844、768×1024、1024×768、1366×768、1920×1080）以及 1366×768 折叠导航、1920×1080 折叠导航下均通过；其余 48 项失败全部落在既有页面（`/quadratic-function-graph/`、`/acid-base-ph/`、`/force-diagram/`、`/pythagorean-shortest-path/` 等），本次未触碰这些页面，属历史遗留问题
- [x] 3.4 `npm run seo:check` 通过（含预渲染产物 FAQPage 校验；正文 1500 字上限内）