# Design

## Context

现状约束（动机见 `proposal.md`）：

- `src/lib/demos.json` 是唯一的 URL 事实源：`slug`、`path`、`category`、`topic`、`name`、`description`、`keywords`、可选 `title`。
- 路由由 `App.tsx` 用 `Demos.map` 派生，`Layout.tsx` 用同一份 `Demos` 派生侧栏与面包屑（面包屑当前只返回 `demo.name` 纯文本）。
- 页面结构由 `DemoPage` 固定：`CardHeader`（h1 + 描述）→ `principles` 两列网格 → `reference` → `data-demo-row`（画布 + 侧栏）→ `extra` 插槽。`extra` 位于 `data-demo-row` 之后，天然不占首屏高度。
- SEO 元信息全部由 `Meta.tsx` 的 `buildDemoSEO`（带 `seoCache` 记忆化）派生，`jsonLd['@graph']` 已含 `BreadcrumbList`、`LearningResource` 等节点；`description` 直接取 `demos.json` 的 `description`。
- 三条构建链路各自从 `demos.json` 派生：`scripts/prerender.js`（puppeteer 渲染，等 `window.__PRERENDER_READY__`）、`scripts/gen-sitemap.js`、`scripts/gen-og-image.js`；`scripts/seo-check.js` 做离线校验。
- 脚本是 ESM `.js`，无法直接 import TS；因此「配置数据」必须落在 TS 与 JS 都能读取的 JSON 上，才能保持单一事实源。

## Goals / Non-Goals

**Goals:**
- 让 30 个演示页各自拥有 ≥800 字可索引正文，并输出 `FAQPage` JSON-LD。
- 建立「演示页 → 同主题演示 → 章节 hub → 演示页」的闭环内链，且不破坏现有工作台同屏范式。
- hub 页、正文、内链三者共用同一派生源，新增 demo 时零配置生效。

**Non-Goals:**
- 不改 `src/demos/*.tsx` 的交互与物理计算；不改 `physics/`、`chem/` 计算层。
- 不引入 MDX、CMS、内容后台或任何新依赖。
- 不做站外分发、不做新 demo 条目、不做首屏优化与埋点（后者属 `improve-demo-retention`）。

## Decisions

### 1. 正文以结构化 TS 模块存放，而非 MDX / JSON 字符串

每个演示新增 `src/lib/content/<slug>.ts`，导出一个受类型约束的对象：

```
DemoContent = {
  intro: string                    // 100-200 字导语
  sections: { heading: string; body: string }[]   // 3-5 段讲解
  example: { question: string; answer: string }   // 典型例题
  misconceptions: string[]         // 2-3 条误区
  faq: { question: string; answer: string }[]     // ≥3 条
}
```

理由：同一份数据要同时服务「React 渲染」与「`FAQPage` JSON-LD 派生」，结构化对象比 markdown 文本更可靠。备选方案 MDX 需要新增 `@mdx-js` 依赖与 vite 插件，收益仅是写作体验；JSON 无法携带少量行内标记且类型弱。

正文长度由 `scripts/seo-check.js` 对 `dist` 产物实测（剥离标签后计中文字符），而不是靠作者自报。

### 2. 正文渲染进 `DemoPage` 的 `extra` 插槽，顺序为「正文 → 相关演示」

`extra` 已在 `data-demo-row` 之后，满足「不占画布、控制区与 KPI 条同屏高度」。新增 `src/components/demo/DemoContent.tsx` 以 `data-demo-content` 标记正文区（供 `seo:check` 定位与统计），相关演示区块紧随其后。

与 `improve-demo-retention` 的协调：那个 change 会把 `principles` 从工作台之前移入 `extra` 头部。两个 change 都改 `DemoPage.tsx`，约定**串行落地、retention 先**，插入顺序固定为 `principles → 正文 → 相关演示`。若并行推进，`DemoPage` 会出现结构性冲突。

### 3. hub 页路由为 `/topic/<topicSlug>/`，topic 配置放 JSON，成员由 demos.json 派生

新增 `src/lib/topics.json`（**只放 topic 级配置，不放成员清单**）：

```
{ "光学": { "slug": "optics", "title": "...", "intro": "..." }, "力学": {...}, ... }
```

派生规则：`demos.json` 中某 `topic` 的演示数 ≥3 时，为它产出 hub 页；成员列表按 `demos.json` 顺序。前端 `src/lib/hubs.ts` 与脚本 `scripts/lib/hubs.js` 都读同一份 `topics.json` + `demos.json`，避免两套派生逻辑漂移。

路由用扁平 `/topic/<slug>/` 而非 `/physics/optics/`：与现有 `/convex-lens/` 同级，不引入层级目录，`prerender`/`sitemap` 的路径拼接逻辑无需改写。

备选方案：把 hub slug 塞进每条 demo 记录 —— 会导致同一 topic 的元信息在 30 条记录里重复维护，弃用。

### 4. `FAQPage` 在 `Meta.tsx` 的 `@graph` 内追加，构建脚本零改动

`prerender.js` 走真实浏览器渲染，`Meta` 组件输出什么，`dist` 就有什么。因此 FAQ JSON-LD 只需在 `buildDemoSEO` 内读取 `content` 模块并追加一个 `@graph` 节点；`seo:check` 再从产物里校验节点存在性与问答一致性。不改 `prerender.js`。

### 5. 内链派生集中在 `src/lib/relatedDemos.ts`

`getRelatedDemos(slug, count = 3)`：先取同 `topic` 的其它演示，不足则用同 `category` 补齐，最后按 `demos.json` 顺序稳定排序，永远排除自身。同一函数供演示页相关演示区与 hub 页成员列表复用，保证两处口径一致。

### 6. 面包屑升级为「首页 → 章节 → 演示」

`Layout.tsx` 的 `getBreadcrumb()` 当前只返回 `demo.name`；改为返回 `[{ label: '首页', to: '/' }, { label: topic, to: hubPath }, { label: demo.name }]`，前两层用 `BreadcrumbLink`，末层用 `BreadcrumbPage`。同时 `Meta.tsx` 的 `BreadcrumbList` 增加 position 2 的章节层，保持 DOM 与 JSON-LD 一致。

### 7. 校验落在 `seo:check`，不新增脚本

`scripts/seo-check.js` 新增四项：验证文件存在性（GSC + 百度）、每页正文中文字符数 ≥800、主关键词密度 ≤5/千字、`FAQPage` 节点存在且问答 ≥3。理由：已有单一校验入口，新增脚本会分散 CI 配置。

### 8. 内容分批交付，但校验逐页生效

任务拆为「模板 + 首批 8 页（按 GA/搜索曝光最高的路由）」与「其余 22 页」。CI 校验对**已提交页面**逐页生效；change 的完成条件是全部 30 页通过，不允许以「待补」状态归档。

## Risks / Trade-offs

- **[内容产能]** 30 页 × 800–1500 字 ≈ 3 万字原创内容，是本 change 的真实瓶颈 → 用固定模板（导语 / 3 段讲解 / 1 例题 / 2 误区 / 3 FAQ）降低单页写作成本，并优先交付高曝光页；若产能不足，只降字数下限（需改 spec），不降低覆盖页数。
- **[hub 页被判薄页]** 成员列表 + 短导语可能仍被视为聚合薄页 → 每个 hub 页要求 ≥500 字聚合正文，说明该章节的知识脉络与常见考点。
- **[与 retention change 冲突]** 两者都改 `DemoPage.tsx` 与 `Layout.tsx` → 串行落地，retention 先行。
- **[双份派生逻辑漂移]** 前端 TS 与构建脚本 JS 各自派生 hub 路由 → 都只读 `topics.json` + `demos.json`，`seo:check` 比对 `dist` 实际产出的 hub 目录与派生集合是否一致。
- **[正文影响首屏]** 正文与相关演示都在 `extra` 内 → 结构上不可能进入首屏；`verify:layout` 作为回归闸门。
- **[JSON-LD 体积]** 每页新增约 2–3KB → 可接受，且随预渲染一次性产出，无运行时成本。

## Migration Plan

1. 落地正文模板与 `content` 数据（首批 8 页）。
2. 落地 `relatedDemos` 与 `DemoContent` 渲染，内链先行生效。
3. 落地 `topics.json` + hub 页 + 面包屑升级。
4. 扩展 `gen-sitemap.js` / `gen-og-image.js` / `prerender.js` 的 hub 路由派生，重新生成并执行 `npm run seo:push`。
5. 补齐剩余正文，`npm run seo:check` 全绿后提交 GSC 验证文件与周记录表。

回滚：hub 路由与正文均为新增，回滚只需移除 `App.tsx` 的 hub 路由与 `extra` 中的正文区；`demos.json` 与既有 SEO 链路不受影响。

## Open Questions

- hub 页是否需要在 `Dashboard` 首页有独立入口区块（当前先以面包屑与相关演示进入，首页入口可在上线后按数据再定）。