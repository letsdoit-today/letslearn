# Proposal

## Why

站点已把「内容变化 → 站点地图 → 部署」这条链路跑通：`demos.json` 是唯一 URL 事实源，`scripts/gen-sitemap.js` 为每页按 git 提交时间计算 `lastmod`，GitHub Actions 在 `push main` 后构建并部署到 Pages。但链路末端是**被动的**——页面更新后只能等搜索引擎自己按 `changefreq: weekly` 回来抓，新增 demo 的首轮抓取延迟不可控。

初中段排期把 demo 交付节奏压到每天 1–2 条，12-14 前要上线 31 条。被动等待意味着每个新页面都要独自承受「已提交、未抓取」的空窗期，而 Google Search Console 的「已抓取未编入索引」问题正是这条空窗期的直接后果。主动推送能把这段空窗压到小时级。

同时，受众是中文 K12 学生，真正决定流量的百度并不参与 IndexNow。百度「普通收录 API」的站点验证文件（`public/baidu_verify_codeva-0ZwlLRMqgu.html`，内容 `ccfe709107f0f5aefdbe16aebf93c1b3`，32 字节无尾随换行）已进仓库并在线上返回 200，token 也已拿到，验证链路是通的。这条腿现在只差一个推送脚本。

## What Changes

- 新增 `scripts/demo-sources.js`：抽出 `gen-sitemap.js` 里已有的 `readDemos()` 与 `resolveDemoSources()`（`slug → src/demos/<File>.tsx` 映射），供站点地图与推送共用，避免出现第二套 slug 映射。
- 新增 `scripts/seo-targets.js`：纯函数模块，从 `git diff` 推导本次需要推送的 URL 集合。
- 新增 `scripts/seo-push.js`：CLI 入口，支持 `--mode=changed|full|probe`、`--engines=indexnow,baidu`、`--dry-run`。同一份 URL 集合分发给两个独立适配器。
- 新增 `public/<32位hex>.txt`：IndexNow 归属文件，文件名即 key，内容必须与文件名逐字一致。**key 由文件名反推，不在脚本里写常量**，避免轮换时漂移。
- 新增 `seo:push` 与 `seo:check` 两个 npm script。`seo:check` 不联网，沿用 `sitemap:check` 的离线校验文化。
- 修改 `.github/workflows/default.yml`：`checkout` 改 `fetch-depth: 0`；部署成功后新增一步 `seo:push --mode=changed`，并用 `if: github.event_name == 'push' && github.ref == 'refs/heads/main'` 挡住 PR 与分支构建。
- 修改 `README.md` 与 `ROADMAP.md`：新增 demo 落地清单加「跑一次 `seo:push`」；SEO 硬约束补一条「IndexNow key 文件与百度验证文件必须常驻 `public/` 且内容逐字匹配」。
- 不改变任何页面、组件、演示的运行时行为；不引入新依赖（只用 Node 内置 `fetch`）。

**推送范围策略**：IndexNow 推「新增 + 变更」；百度因配额未知且稀缺，只推「新增 demo 页 + 首页」，内容微调不推。

**失败策略**：推送失败一律 `::warning::`，job 仍为 success——部署已成功，推送只是加分项，不能反过来阻断发布。

不在本次范围内：百度「快速收录」API（另一套 token、配额更小）、Google Indexing API（仅开放职位与直播，本站不适用）、删除 URL 的通知语义（两家协议都不支持）、多引擎抽象框架（只做两家，不做插件化）、推送结果的持久化状态与跨天重试队列。

## Capabilities

### New Capabilities

- `search-index-submission`: 站点部署后向搜索引擎主动提交 URL 的行为契约，含「只推新增与变更」「URL 集合由 `demos.json` 与 git 增量共同决定」「IndexNow 归属文件与百度验证文件必须可公开访问且内容逐字匹配」「百度 token 只从环境变量读取」「配额按响应里的 `remain` 自适应」「任一引擎失败不阻断部署」「离线校验不联网」。

### Modified Capabilities

无。`app-shell-layout` 与全部演示能力均不变；本次只新增构建期与部署期工具链，不改变任何既有 requirement。

## Impact

- 新增 `scripts/seo-targets.js`、`scripts/seo-push.js`
- 新增 `public/<32位hex>.txt`（IndexNow 归属文件，公开可提交，非机密）
- 复用已存在的 `public/baidu_verify_codeva-0ZwlLRMqgu.html`，不修改
- 修改 `package.json`：新增 `seo:push` / `seo:check`
- 修改 `.github/workflows/default.yml`：`fetch-depth: 0`、部署后新增一步、push 守卫
- 修改 `README.md`、`ROADMAP.md`：落地清单与 SEO 硬约束各加一条
- 新增 GitHub Actions secret `BAIDU_TOKEN`（百度 token 是机密，不进仓库；`index.html` 的 GA/Clarity 同理已走条件加载）
- 不引入新依赖；不改动 `demos.json`、`App.tsx`、`demoIcons.tsx`、任何组件与演示