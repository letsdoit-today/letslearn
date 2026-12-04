# Design

## Context

动机与范围见 proposal.md，行为契约见 `specs/search-index-submission/spec.md`。设计需贴合现有构建链的四个既有事实：

1. **单一 URL 事实源**：`src/lib/demos.json` 是唯一来源，`scripts/gen-sitemap.js` 从它派生 `public/sitemap.xml`，`scripts/prerender.js` 从它派生预渲染路由，`scripts/gen-og-image.js` 从它派生分享图。任何推送逻辑都必须复用这一来源，不得引入第二份 URL 清单。
2. **slug → 源文件映射已存在**：`gen-sitemap.js` 的 `resolveDemoSources()` 用正则 `/const SLUG = '([^']+)'/` 扫 `src/demos/*.tsx` 建映射，`gitLastCommit()` 用 `git log -1 --format=%cI -- <path>` 取按页提交时间。增量判定需要的是同一套映射与同一套 git 调用方式。
3. **`public/` 原样进 `dist/`**：`public/sitemap.xml`、`public/robots.txt`、`public/baidu_verify_codeva-0ZwlLRMqgu.html` 都由 Vite 直接拷入产物。因此归属文件与验证文件放在 `public/` 即可上线，无需改构建脚本。
4. **部署由 GitHub Actions 完成**：`push main` → `npm run build:prerender` → `upload-pages-artifact` → `deploy-pages`。`deploy-pages` 返回成功不等于自定义域名立即可访问，存在数秒到数十秒的传播延迟。
5. **无新依赖可用**：项目 devDependencies 只有构建工具链，Node 内置 `fetch` 已可用（CI 的 `ubuntu-latest` 与本地 Node 18+ 均支持），不需要引入 HTTP 客户端。

## Goals / Non-Goals

**Goals:**

- 推送集合从 `demos.json` 与 git 增量共同派生，零人工维护清单
- IndexNow 与百度两条通道共享同一份 URL 集合，各自只负责「怎么送」
- key 与 token 的存放位置各自明确，且没有「常量忘了改」的漂移点
- 百度配额未知也能安全运行：运行时读 `remain`，不靠预知
- 推送失败永不阻断发布
- 提供一条离线校验命令，把配置漂移在本地就暴露

**Non-Goals:**

- 不做插件化的多引擎框架（只有两家，抽象层会比实现更贵）
- 不做推送状态的持久化与跨天重试队列（配额截断的剩余部分随下次部署自然补齐）
- 不做删除 URL 的通知（两家协议都不支持，本站只增不删）
- 不把推送做成站点运行时行为（纯构建期/部署期工具链，不影响 `dist` 内容）

## Decisions

### 决策 1：抽出共享的 demo 源文件映射，两个脚本共用

新增 `scripts/demo-sources.js`，导出 `readDemos()` 与 `resolveDemoSources()`；`gen-sitemap.js` 改为从这里导入，`seo-targets.js` 也用它。

- 理由：`resolveDemoSources()` 的正则一旦和 `src/demos/*.tsx` 里的 `const SLUG = '...'` 写法脱节，站点地图与推送集合会同时失效。复制一份 12 行代码等于制造第二个漂移点，而本项目的一贯做法是「单一事实源」。
- 验证方式：重构后跑 `npm run sitemap`，`public/sitemap.xml` 必须字节不变（`git diff` 为空）；`npm run sitemap:check` 通过。
- 备选：在 `seo-targets.js` 里复制该函数（短期最省事，长期必漂移）；或让推送直接读 `public/sitemap.xml`（把「派生产物」当输入，sitemap 未重建时推送集合会滞后）。

### 决策 2：增量用 git 区间计算，不用持久化缓存

`seo-targets.js` 接收 `{ before, head }` 两个提交，输出 `{ homepage: bool, added: slug[], changed: slug[], full: bool }`。

判定矩阵：

```
git diff --name-only <before>..<head>
   |
   +-- src/demos/<File>.tsx          -> 该文件映射到的 slug，计入 changed
   +-- src/lib/demos.json            -> 对比 before 版与 head 版的 JSON：
   |                                    新出现的 slug -> added
   |                                    字段变化的 slug -> changed
   +-- src/lib/Meta.tsx              -> full = true（title/description/canonical 派生源）
   +-- index.html / src/App.tsx /
       src/components/Dashboard.tsx  -> homepage = true
```

- `demos.json` 的对比走 `git show <before>:src/lib/demos.json`，与工作区版本做 JSON 级比较，而不是解析文本 diff——文本 diff 分不清「新增条目」与「同一条目改描述」，而这两者对百度是不同优先级。
- 理由：不需要 Actions cache，不引入「上次推了哪些」的状态；`before..head` 本身就是权威事实。缓存方案在 rebase / force-push 后会错乱，还要处理缓存缺失。
- 备选：全量推送（百度配额风险）；持久化 `submitted.json` 做差集（引入状态依赖与失效场景）。

### 决策 3：增量算不出来就显式回退全量，并打警告

`before` 为空、全零 SHA、`git show` 失败、`git diff` 非零退出，任一命中即 `full = true`，同时输出一条显式日志。

- 理由：浅克隆下 `git diff` 会失败，如果静默回退，CI 会**每次全量推送**却不报错，正好踩中百度最忌讳的行为。显式日志让「本次为什么全量」在 CI 日志里一眼可见。
- 配套：workflow 的 `actions/checkout@v4` 必须设 `fetch-depth: 0`。

### 决策 4：共享 targets 模块 + 两个薄适配器，不做通用框架

`seo-push.js` 负责 CLI 参数、集合计算、引擎分发、日志与退出码；`indexnow.js` / `baidu.js` 两个适配器各自只做一件事：把 URL 数组送出去并解析响应。

```
seo-push.js
  ├─ 解析 --mode / --engines / --dry-run
  ├─ targets = seo-targets.compute({ before, head, mode })
  ├─ 按引擎优先级分组（新增 > 首页 > 变更）
  ├─ indexnow.push(urls)  ── 先轮询 key 文件，再 POST JSON
  └─ baidu.push(urls)     ── 读 BAIDU_TOKEN，POST 纯文本，读 remain
```

- 理由：两家的 body 格式、鉴权、配额稀缺度完全不同（JSON vs 换行文本；无凭证 vs token；宽松 vs 稀缺），合并成一个函数只会得到一堆 `if (engine === ...)`。但只有两家，也不需要「注册表 + 接口定义」的插件体系。
- 备选：单一 `push(urls)` 内部按引擎分支（可读性差）；插件化框架（为两家写抽象，成本高于收益）。

### 决策 5：IndexNow key 从归属文件名反推，百度 token 只从环境变量读

`public/` 下的 `*.txt` 若文件名匹配 `/^[0-9a-f]{32}$/`，即为 IndexNow 归属文件；key = 去掉扩展名的文件名，且要求文件内容 `trim()` 后等于 key。百度 token 只读 `process.env.BAIDU_TOKEN`。百度验证文件靠 `public/baidu_verify_*.html` glob 发现，只做存在性校验，不读取其内容（内容由百度平台决定，不该由脚本解释）。

- 理由：key 轮换的正确操作是「删旧文件、加新文件」，脚本自动跟随；如果 key 写成脚本常量，轮换时必然出现「文件已换、常量没换」的 403。
- 安全边界：key 文件本身是公开文件，提交进仓库无风险，但**它不构成防冒用凭证**——任何人看到都能替你提交，接受即可。token 相反，必须只存在于 GitHub Secrets 与本地未提交的 `.env`。
- 备选：`scripts/seo.config.json` 存 key 与 site（多一个需要人工同步的文件，正是要避免的漂移点）。

### 决策 6：IndexNow 先轮询归属文件，百度不轮询

IndexNow 提交前用 `GET ${siteUrl}/${key}.txt` 确认 200 且内容匹配，退避序列 `1s → 2s → 4s → 8s → 16s → 30s`，总上限约 60s。百度不做该轮询。

- 理由：IndexNow 服务端会**当场抓取**归属文件验证，若 Pages 尚未传播到位会直接返回 403，重试也无效；所以必须把「等部署生效」放在提交之前。百度只校验 domain 与 token，不校验归属文件，多轮询一次只是无谓延迟。
- 备选：固定 `sleep 30`（在慢传播时仍可能失败，在快传播时白等）；不校验直接提交（403 概率高，且分不清是 key 错还是部署未生效）。

### 决策 7：百度配额作为运行时输入，单次上限对齐每日配额

百度通道把 URL 分成两批：第一批「新增 demo 页 + 首页」（必推），第二批「内容变更页」（可选）。首批先按单次上限（默认 5，等于该站点实测的每日配额）截断，保证请求必被接受；首批响应里的 `remain` 与阈值（默认 2）比较，够则追加第二批，且第二批再按 `remain` 截断。

```
primary ──截断到 5 条──> POST ──> { success, remain, not_same_site, not_valid }
                                      |
                           remain >= 2 ? ── 是 ──> 批次 2（截断到 remain）
                                      |
                                      否 ──> 丢弃批次 2，::warning::
```

- 理由：实测每日配额仅 5 条，而站点有 27 个 URL。百度对「超出剩余配额」的请求是**整体拒绝**（`error:400`），不做部分成功——所以必须在发之前就截断，否则全量推送会一条都推不进去。截断后剩下的 URL 交给 sitemap 自然抓取，不追求一次推完。
- 阈值从 20 下调到 2：配额总量只有 5，阈值 20 意味着第二批永远被丢弃；留 2 条余量既能在配额宽松时补推变更页，又不至于把当天配额吃干、让同日后续部署无处可推。
- 配额收紧到 5 的连带效果：首批 5 条会吃满当日额度，`remain` 归零，第二批基本不会触发。这不是缺陷而是配额决定的事实——变更页本就只靠 sitemap 抓取，无需为此再调阈值。
- 边界处理：`not_same_site` / `not_valid` 是**HTTP 200 但实际未收录**的软失败，必须逐条打印，否则日志看起来一片成功。`error: 400` 同时用于「token 无效」与「超配额」，只能靠 `message` 区分，配额类给出「交给 sitemap / 次日再推」的明确处置；两类均不重试。
- 备选：预知配额写死上限（配额会随站点权重变化，但方向一致，仍作为默认值并可覆盖）；只推一条探测再决定（多消耗本就稀缺的配额）。

### 决策 8：推送范围两家不同

IndexNow 推「新增 + 变更 + 首页」；百度只推「新增 demo 页 + 首页」。

- 理由：IndexNow 配额是万级，推变更几乎无成本；百度配额仅 5 条/天，推「改了描述」的页面会挤占「新页面」的额度，而新页面才是收录缺口。`Meta.tsx` 变化导致的全量推送在百度通道上会被截断为「新增 + 首页」且不超过 5 条。
- 备选：两家一致推全部（百度配额风险）；两家都只推新增（IndexNow 浪费能力，改版页面无法加速）。

### 决策 9：所有失败降级为警告，退出码恒为 0

引擎失败用 `::warning::` 注解（GitHub Actions 会在 UI 中高亮），进程退出码保持 0。唯一例外是 `seo:check` 与 `--dry-run` 的配置错误——那是维护者主动要求校验，必须非零退出。

- 理由：推送发生在 `deploy-pages` 成功之后，站点已经在线。让推送失败把整个 workflow 标红，会掩盖「部署其实是成功的」这一事实，也会诱使人去重跑发布。
- 备选：失败即非零退出（workflow 变红，语义误导）。

### 决策 10：离线校验以 sitemap.xml 为对照，覆盖域名与尾斜杠漂移

`seo:check` 不联网，校验四件事：归属文件存在且内容等于文件名、归属文件唯一、百度验证文件存在、推送集合（首页 + 全部 demo）与 `public/sitemap.xml` 的 `<loc>` 集合逐一相等且每个 URL 以 `siteUrl` 开头、无查询参数。

- 理由：`siteUrl` 在 `src/lib/Meta.tsx` 与 `scripts/gen-sitemap.js` 各有一份常量，`seo-targets.js` 会是第三份。让 `seo:check` 拿 `sitemap.xml` 做对照，任何一份常量漂移都会立刻失败——这是把「重复常量」从隐患变成可检测约束的最低成本方式。
- 备选：从 `Meta.tsx` 解析 `siteUrl`（正则解析 TSX，脆弱）；不校验（域名变更时静默推错 host）。

### 决策 11：CI 接线——部署后一步，主分支守卫

`default.yml` 在 `deploy-pages` 之后新增：

```
- name: Submit changed URLs to search engines
  if: github.event_name == 'push' && github.ref == 'refs/heads/main'
  env:
    BAIDU_TOKEN: ${{ secrets.BAIDU_TOKEN }}
    BEFORE_SHA: ${{ github.event.before }}
    HEAD_SHA: ${{ github.sha }}
  run: npm run seo:push
```

同时在 `build` 步骤里加 `npm run seo:check`（离线、秒级），让配置漂移在部署前就拦住。

- 理由：`workflow` 同时监听 `pull_request`，没有守卫的话 PR 构建会去敲门并消耗百度配额；`github.event.before` 只在 `push` 事件里有意义，必须由 workflow 显式传入，脚本不应自己猜。
- 备选：独立 workflow（多一次 checkout 与构建产物缺失，反而拿不到 dist）；`pull_request_target`（安全风险，无收益）。

## Risks / Trade-offs

- [浅克隆导致 `git diff` 失败，静默全量推送] → `fetch-depth: 0` + 回退时打显式警告；`--dry-run` 可本地核对集合
- [Pages 传播延迟导致 IndexNow 403] → 提交前轮询归属文件，退避至约 60s；超时只警告
- [百度 token 轮换后静默降级] → `401` 走 `::warning::`；ROADMAP 补一条「定期抽查 CI 日志中的推送结果」
- [百度配额未知且可能极小] → 实测每日仅 5 条；单次请求按 5 条截断、首批后按 `remain` 再截断，超出的交给 sitemap；`--mode=probe` 可人工查询
- [全量推送 27 条超出当日配额] → 百度通道截断到 5 条（超配额会被整体拒绝），其余靠 sitemap 与后续增量补齐；IndexNow 仍全量 27 条
- [归属文件误放多个导致 key 歧义] → `seo:check` 要求 `public/` 下恰好一个 32 位 hex 的 `.txt`
- [百度接口文档里的 `http://` 明文端点泄露 token] → 优先 https；实测 `data.zz.baidu.com` 的证书只签了 `*.baidu.com`（不覆盖两级子域名，https 必然 `ERR_TLS_CERT_ALTNAME_INVALID`），故仅在证书不匹配时回退官方 http 端点并打印明文传输提示；非证书类网络错误不回退
- [删除或改名 demo 无法通知] → 两家协议均不支持；只增不删的前提下无实际影响，改名场景靠 404 与 sitemap 移除自然收敛
- [重构 `gen-sitemap.js` 引入回归] → 以「`sitemap.xml` 字节不变」为验收条件，`sitemap:check` 必须通过
- [推送集合与 canonical 写法不一致] → `seo:check` 以 `sitemap.xml` 为对照，尾斜杠与 host 漂移直接失败

## Migration Plan

1. 生成 32 位 hex key，写入 `public/<key>.txt`（内容等于文件名），提交并部署，使 `https://learn.letsdoit.today/<key>.txt` 返回 200。
2. 在 GitHub 仓库 Settings → Secrets 添加 `BAIDU_TOKEN`。
3. 本地以 `npm run seo:check` 与 `npm run seo:push -- --mode=full --dry-run` 核对集合，再以 `--mode=probe` 实推一次，从日志读到当日 `remain`。
4. 以 `--mode=full` 实推：IndexNow 提交 27 条，百度按每日 5 条配额截断提交（剩余靠 sitemap 抓取）。
5. 合并 workflow 改动，观察首次部署后的推送日志。
6. 回滚：删除 workflow 中的推送步骤即完全停用；不涉及站点产物，无数据迁移，无不可逆操作。

## Open Questions

- 百度当日配额是否固定为 5、以及是否会随站点权重提升：目前已按 5 设为单次上限并可用参数覆盖；若配额上调，只需调大 `DEFAULT_MAX_URLS`，阈值可同步上调。