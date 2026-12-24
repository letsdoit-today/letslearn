---
name: "create-demo-page"
description: "在理科演示平台新建一个互动 demo 页：注册 demos.json、编写 React 组件与正文、接入图标/路由/模拟逻辑，并生成 OG 图与 sitemap。当用户要新增演示页、知识点交互演示时调用。"
---

# 新建 Demo 页

本 skill 把「在这个理科演示平台（React + Vite + Tailwind + @svgdotjs/svg.js）里新建一个互动演示页」的完整流程固化下来。目标是：拿到一个知识点，就能按既有约定一次性把页面跑通，不遗漏任何注册点。

## 项目结构总览

一个 demo 页由「元数据 + 组件 + 正文 + 模拟逻辑」四层组成，各自落在不同文件里：

| 层 | 文件 | 作用 |
|---|---|---|
| 元数据 | `src/lib/demos.json` | slug、标题、描述、关键词、章节归属，驱动首页/路由/SEO/sitemap |
| 组件 | `src/demos/<Name>.tsx` | React 组件，画 SVG 场景、控状态、拼 UI |
| 正文 | `src/lib/content/<slug>.ts` | 讲解段落、误区、FAQ，驱动页面正文与 FAQ 结构化数据 |
| 模拟逻辑 | `src/lib/<category>/<name>.ts` | 纯计算：常量、输入类型、求解函数，与 UI 解耦 |

此外还有三个注册表需要同步维护：`src/lib/content/index.ts`（正文注册）、`src/App.tsx`（路由注册）、`src/lib/demoIcons.tsx`（图标映射）。

## 核心约定（务必遵守，脚本与 SEO 都依赖它们）

1. **slug 是全局唯一标识**，全小写 kebab-case，如 `ohm-law`、`convex-lens`。
2. **path 必须等于 `/<slug>/`**。`scripts/demo-sources.js` 的 `readDemos()` 会校验 `path.replace(/^\/+|\/+$/g,'') === slug`，不一致直接报错。
3. **每个 demo 必须有正文模块**。`src/lib/Meta.tsx` 的 `buildDemoSEOUncached` 无条件调用 `getDemoContent(slug)`，正文缺失会在 SEO 构建/OG 生成时抛错。
4. **组件文件必须含 `const SLUG = '...'`**。`scripts/gen-sitemap.js` 与 `scripts/gen-og-image.js` 都用正则 `/const SLUG = '([^']+)'/` 从 `src/demos/*.tsx` 反查源文件，用于计算按页的 `lastmod` 与 OG 截图指纹。漏写会导致该页 lastmod 退化、OG 图指纹缺失。
5. **枚举值固定**：
   - `category`：`physics` / `chemistry` / `math` / `biology` / `geography`（对应 `src/lib/site.ts` 的 `categoryLabels`）
   - `stage`：`初中` / `高中`（`site.ts` 的 `stageOrder`）
6. **`topicSlug` 必须存在于 `src/lib/topics.json`**，它决定：相关 demo 推荐（`relatedDemos.ts`）、章节 hub 页归属（`hubs.ts`）、SEO 面包屑（`Meta.tsx`）。可复用已有 topic，也可新建（见步骤 2）。
7. **页面标题/描述/关键词只写在 `demos.json`**，组件内通过 `getDemoBySlug(SLUG)` 读取，`useSEO(buildDemoSEO(SLUG))` 自动写 meta，不要硬编码第二份。

## 创建步骤

### 1. 注册元数据 `src/lib/demos.json`

在数组末尾追加一条（顺序即首页展示顺序）：

```json
{
  "slug": "my-demo",
  "name": "演示名",
  "category": "physics",
  "path": "/my-demo/",
  "title": "初中物理演示名：一句话卖点（可调××）",
  "stage": "初中",
  "description": "一段 100 字左右的完整描述，说明可调什么、看到什么、理解什么。",
  "keywords": ["关键词1", "关键词2", "初中物理演示名"],
  "topicSlug": "mechanics",
  "cluster": "可选：同一题型不同问法归为一簇，用于相关推荐第一优先级"
}
```

- `name` 是页面 H1 与卡片标题；`title` 是 `<title>` 与搜索结果标题（约定含学科+卖点+可调项）。
- `cluster` 可选，缺省则相关推荐跳过「同簇」层。
- `keywords` 建议含「学科+知识点」长尾词，用于 SEO。

`seo:check` 的硬性门禁（不满足会报错，写元数据时就一次到位）：

- `keywords` 至少 8 条。
- `title` 必须含与 `stage` 匹配的学段词：初中 → 初中/八年级/九年级/中考；高中 → 高中/高一/高二/高三/高考。
- `description` 前 80 字内必须出现主关键词（即 `name` 去掉括号补充说明后的部分）。
- 主关键词（`name` 去括号）必须跨页唯一，不能与已有 demo 的 `name` 撞词。
- `stage` 必须与所属 `topicSlug` 章节的 `stage` 一致。

### 2. （条件）新增章节 `src/lib/topics.json`

若 `topicSlug` 是全新章节，追加：

```json
{
  "slug": "my-topic",
  "title": "章节名",
  "stage": "初中",
  "category": "physics",
  "intro": "一段章节导语，\\n\\n 分隔成多个段落。"
}
```

注意：**hub 页（`/topic/<slug>/`）只有在 `MIN_HUB_MEMBERS=3` 个成员时才生成**（`src/lib/hubConfig.ts`）。成员不足 3 时该 topic 仍可用于面包屑与相关推荐，只是不生成章节入口页。若复用已有 topic 则跳过本步。

### 3. 编写正文 `src/lib/content/<slug>.ts`

默认导出 `DemoContent`：

```ts
import type { DemoContent } from './index';

const content: DemoContent = {
  intro: '一段引入，说清这个演示验证什么、怎么操作。',
  sections: [{ heading: '小节标题', body: '讲解正文。' }],
  example: { stem: '可选：例题题干', analysis: '可选：例题解析' },
  misconceptions: ['常见误区 1', '常见误区 2'],
  faq: [{ question: '问题？', answer: '回答。' }],
};

export default content;
```

- `sections`、`misconceptions`、`faq` 必填；`example` 可选。
- `faq` 会被 `Meta.tsx` 转成 `FAQPage` 结构化数据，问题要写成真实用户会搜的问句。

`seo:check` 的硬性门禁：

- 全文中文字符数在 800–1500 之间（`intro` + `sections` + `example` + `misconceptions` + `faq` 合计，过短或过长都报错）。
- `faq` 至少 3 条（与 FAQPage 结构化数据一一对应）。

### 4. 注册正文 `src/lib/content/index.ts`

1. 顶部 `import myDemo from './my-demo';`
2. 在 `registry` 对象里加 `'my-demo': myDemo,`

import 与 registry 两处都要加，顺序跟随文件现有风格。

### 5. 编写模拟逻辑 `src/lib/<category>/<name>.ts`

把纯计算从 UI 剥离，导出：

- 输入类型与默认值（如 `OhmInput`、`DEFAULT_OHM_INPUT`）
- 常量（最大值/步进/预设/标签）
- 求解/计算函数（如 `solveOhm`、`currentAtVoltage`）
- 格式化函数（如 `formatVoltage`，可用 `src/lib/utils.ts` 的通用工具）

参考 [ohm.ts](file:///e:/workspace/learn/src/lib/physics/ohm.ts)、[circuits.ts](file:///e:/workspace/learn/src/lib/physics/circuits.ts)。生物/化学/数学分别放 `src/lib/bio`、`src/lib/chem`、`src/lib/math`。若纯展示无需新逻辑，可复用已有模块。

### 6. 编写组件 `src/demos/<Name>.tsx`

骨架（务必保留 `SLUG`、`getDemoBySlug`、`useSEO`、`DemoPage`）：

```tsx
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSEO } from '@/hooks/useSEO';
import { useSVGScene } from '@/hooks/useSVGScene';
import { DemoPage, SimulationCanvas, DemoSidebar } from '@/components/demo/DemoPage';
import { KpiBar, type KpiItem } from '@/components/demo/KpiBar';
import { ParamSlider } from '@/components/demo/ParamSlider';
import { PrincipleCard } from '@/components/demo/PrincipleCard';
import { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { palette } from '@/lib/palette';

const SLUG = 'my-demo';
const demo = getDemoBySlug(SLUG);
const name = demo.name;

const MyDemo: React.FC = () => {
  useSEO(buildDemoSEO(SLUG));
  // ... useSVGScene(svgRef, (s) => { /* 绘制静态场景 */ }) + draw() 更新动态部分
  return (
    <DemoPage
      title={name}
      description={demo.description}
      principles={<>...<PrincipleCard title="××" variant="slate">...</PrincipleCard></>}
      reference={<>一句话操作提示</>}
    >
      {/* 左：SimulationCanvas + CanvasLegend；右：DemoSidebar 里的 KpiBar / ParamSlider / DemoControls */}
    </DemoPage>
  );
};

export default MyDemo;
```

- 用 `useSVGScene`（基于 @svgdotjs/svg.js）画场景：初始化回调里建静态图形、把需要动态更新的引用存进 `useRef`，再用 `draw()` 回调按输入重绘。参考 [OhmLaw.tsx](file:///e:/workspace/learn/src/demos/OhmLaw.tsx)。
- 共享组件都在 `src/components/demo/`：`KpiBar`（读数）、`ParamSlider`（滑块）、`DemoControls`、`PrincipleCard`、`CanvasLegend`、`OperationHint`、`PracticeCard` 等。`DemoPage` 会自动接正文、相关推荐、视频链接、试卷入口、互动埋点，无需手动处理。
- 颜色统一取 `src/lib/palette.ts` 的 `palette`，不要写死色值。

### 7. 注册路由 `src/App.tsx`

1. `import MyDemo from './demos/MyDemo';`
2. 在 `demoComponents` 对象里加 `'my-demo': MyDemo,`

普通 demo 用静态导入即可；只有引入重量级库（如 three.js）的页面才像 `PythagoreanShortestPath` 那样用 `lazy(() => import(...))` + `Suspense`。

### 8. 图标 `src/lib/demoIcons.tsx`

在 `iconMap` 里加 `'my-demo': <lucide 图标>,`（从 `lucide-react` 选，需在顶部 import）。可选：缺省时 `getDemoIcon` 回退到 `FlaskConical`。

### 9. （可选）关联视频与试卷

- **视频**：`src/lib/videos.json` 加 `"my-demo": { "bilibili": "...", "youtube": "..." }`，侧栏会自动展示。
- **试卷**：在 `src/questions/<slug>/` 放 `01-xxx.md` 等题目，运行 `npm run questions` 生成 `src/generated/questions/*.json`，页面会通过 `getPaperIndexEntry` 自动挂练习入口。非必需。

### 10. 生成产物（脚本自动派生，不要手写）

```powershell
npm run og:image      # 生成 public/og-my-demo.jpg（puppeteer 截图，增量按指纹）
npm run sitemap       # 重写 public/sitemap.xml
```

### 11. 验证

```powershell
npm run build         # gen-questions + tsc 类型检查 + gen-sitemap + vite build
npm run sitemap:check # 校验 sitemap 与 demos.json 一致
npm run seo:check     # 综合 SEO 门禁（scripts/seo-check.js）
npm run verify:layout # 校验页面布局结构
npm run dev           # 本地预览，逐项验证交互
```

`seo:check`（[seo-check.js](file:///e:/workspace/learn/scripts/seo-check.js)）是收口门禁，有任何 error 都会 `exit(1)`。除步骤 1、步骤 3 已列出的元数据/正文约束外，它还校验产物：`og:image` 分享图已生成（缺失报「缺少分享图」）、`sitemap` 与推送集合一致、章节标题在同段同科下唯一。

## 参考模板（按复杂度和学科挑一个最接近的抄结构）

- 物理 + SVG 电路/图像：[OhmLaw.tsx](file:///e:/workspace/learn/src/demos/OhmLaw.tsx) + [ohm.ts](file:///e:/workspace/learn/src/lib/physics/ohm.ts) + [ohm-law.ts](file:///e:/workspace/learn/src/lib/content/ohm-law.ts)
- 数学函数图像：[LinearFunctionGraph.tsx](file:///e:/workspace/learn/src/demos/LinearFunctionGraph.tsx) + [linear.ts](file:///e:/workspace/learn/src/lib/math/linear.ts)
- 化学：[SolubilityCurve.tsx](file:///e:/workspace/learn/src/demos/SolubilityCurve.tsx)
- 生物：[MendelInheritance.tsx](file:///e:/workspace/learn/src/demos/MendelInheritance.tsx)
- 三维（lazy 加载）：[PythagoreanShortestPath.tsx](file:///e:/workspace/learn/src/demos/PythagoreanShortestPath.tsx)

## 常见陷阱

1. **忘记写 `const SLUG = '...'`**：页面能跑，但 sitemap lastmod 与 OG 指纹退化为「跟随 demos.json」，SEO 效果受损，且 `sitemap:check`/OG 增量判断异常。
2. **path 与 slug 不一致**：`npm run sitemap` 直接抛错，写 `path: "/my-demo/"` 时注意前后斜杠。
3. **漏加正文**：页面编译期不报错，但 SEO/OG 构建 `getDemoContent` 会 throw。
4. **只改 `demos.json` 不改 `content/index.ts`**：`DemoPage` 通过 `contentSlugs()` 判断是否渲染正文，漏注册会静默不显示正文。
5. **`topicSlug` 写错/未建 topic**：`getDemoBySlug` 不报错，但相关推荐为空、面包屑缺章节层、hub 页收不到该成员。
6. **hub 成员不足 3 个**：新 topic 不会生成章节入口页，这是预期行为，不是 bug。