# Tasks

## 1. 共享的 demo 源文件映射

- [x] 1.1 新建 `scripts/demo-sources.js`，导出 `readDemos()` 与 `resolveDemoSources()`（迁移 `gen-sitemap.js` 现有实现，含 `path` 与 `slug` 一致性、重复 slug 校验），验证方式：`node -e "import('./scripts/demo-sources.js').then(m=>console.log(m.readDemos().length, m.resolveDemoSources().size))"` 输出的两个数字均为 26
- [x] 1.2 改造 `scripts/gen-sitemap.js` 改为从 `demo-sources.js` 导入，删除本地重复实现，验证方式：重构前后各跑一次 `npm run sitemap`，`git diff -- public/sitemap.xml` 为空，且 `npm run sitemap:check` 通过

## 2. 增量推送集合计算

- [x] 2.1 新建 `scripts/seo-targets.js`，实现 `computeTargets({ before, head })` 返回 `{ full, homepage, added, changed }`，覆盖 design 决策 2 的判定矩阵（demo 源文件改动、`demos.json` 字段级对比、`Meta.tsx` 全量、首页路径集），验证方式：对真实提交区间调用并人工核对输出，例如 `node -e "import('./scripts/seo-targets.js').then(m=>console.log(JSON.stringify(m.computeTargets({before:'HEAD~2',head:'HEAD'})))"`（实测：`HEAD~2..HEAD` 得新增 5 / 变更 3 / 首页是；`Meta.tsx` 所在提交区间得 `full:true`；`demos.json` 所在提交区间得 `full:false` 且新增 5 / 变更 3）
- [x] 2.2 实现增量失败兜底：`before` 为空、全零 SHA、`git show`/`git diff` 失败时置 `full = true` 并打印显式警告，验证方式：以 `before:'0000000000000000000000000000000000000000'` 调用，确认输出 `full:true` 且日志出现回退警告（实测：空 `before` 与全零 SHA 额外标记 `firstPush` 走「首次推送」提示，非法 SHA 走 `::warning::` 回退提示，两者均置 `full:true`）
- [x] 2.3 实现 URL 拼装：`slug → ${siteUrl}/{slug}/`、首页 `${siteUrl}/`，并保证与 `sitemap.xml` 写法一致（含尾斜杠、无查询参数），验证方式：输出集合与 `public/sitemap.xml` 的 `<loc>` 逐一相等（实测：`npm run seo:check` 报「推送集合与 sitemap.xml 一致（27 条 URL）」）

## 3. IndexNow 通道

- [x] 3.1 生成 32 位 hex key，写入 `public/<key>.txt`（内容等于文件名、无尾随换行），验证方式：`Get-Content public/<key>.txt -Raw` 长度与文件名一致，且 `git check-ignore` 判定该文件未被忽略（实测：`d74fa313f92d934790836fd5a4fe556f.txt` 为 32 字节、内容即文件名、无尾随换行；`git check-ignore` 退出码 1 即未被忽略）
- [x] 3.2 新建 `scripts/indexnow.js`，从 `public/*.txt` 反推 key（文件名匹配 `[0-9a-f]{32}`，内容须等于文件名），验证方式：临时放入一个内容不匹配的同名文件时抛错并指出原因（实测：内容为 `deadbeef` 时抛「内容与文件名不一致」；存在两个 hex `.txt` 时抛「存在多个归属文件」）
- [x] 3.3 实现提交前的归属文件轮询：`GET ${siteUrl}/${key}.txt`，退避 `1s→2s→4s→8s→16s→30s`、总上限约 60s，未通过则放弃并记警告，验证方式：本地以不存在的 key 运行，确认按退避重试到上限后只打警告、不抛异常（实测：`--mode=probe --engines=indexnow` 耗时 68s，仅输出一条 `::warning::`，退出码 0）
- [x] 3.4 实现 `POST https://api.indexnow.org/indexnow`（JSON body：`host` / `key` / `keyLocation` / `urlList`），验证方式：`--dry-run` 时打印将要发送的 body 且不发请求；实跑时确认 HTTP 200 或 202（`--dry-run` 已打印完整 body；200/202 需首次部署后从 CI 日志确认，归属文件未上线时实跑必然在轮询阶段放弃）

## 4. 百度通道

- [x] 4.1 新建 `scripts/baidu.js`，token 只从 `process.env.BAIDU_TOKEN` 读取，缺失即跳过并提示，验证方式：未设置该变量时运行，确认日志出现跳过提示且退出码为 0（实测：`- 百度 跳过：BAIDU_TOKEN 未设置，跳过百度通道`，退出码 0）
- [x] 4.2 实现 `POST` 到百度普通收录端点（换行分隔纯文本 body），优先 `https://data.zz.baidu.com/urls`，证书不覆盖该域名时回退官方文档的 `http://` 端点，验证方式：`--dry-run` 打印端点与批次；实跑确认拿到 JSON 响应。线上首跑暴露真实约束：`https://data.zz.baidu.com` 的证书只签了 `*.baidu.com`，不覆盖两级子域名，Node 直接抛 `ERR_TLS_CERT_ALTNAME_INVALID`（日志仅显示 `fetch failed`）。已改为「先 https、仅在证书类错误时回退 http、并在日志提示 token 明文传输；DNS/连接类错误不回退」，同时错误信息改为携带 `cause` 链（实测：`--dry-run` 输出 `https://data.zz.baidu.com/urls` 与回退端点；实跑 https 失败后自动走 http 并收到百度 JSON；伪造 `ENOTFOUND` 时只请求 https 一次、不回退且 reason 含 `ENOTFOUND`）
- [x] 4.3 实现两批推送与配额自适应：首批「新增 + 首页」必推，读响应 `remain` 与阈值比较后决定是否追加「内容变更页」，验证方式：以伪造响应 `remain` 各跑一次，确认充足时追加、不足时丢弃并记警告（实测：`remain=500` 提交两批；`remain=5` 只提交首批并记「低于阈值，已丢弃 2 条内容变更页」）。得知配额为 10 条后二次调整：首批按单次上限 10 条截断（超配额会被整体拒绝），阈值 20 下调为 2（原值大于总配额，第二批永远推不出去），第二批再按 `remain` 截断（实测：全量 27 条 → 首批 10 条 + 警告「剩余 17 条交给 sitemap 抓取或次日再推」；`remain=3` 且变更页 3 条 → 第二批发 3 条；`remain=2` 且变更页 3 条 → 截断为 2 条并警告丢弃 1 条；`remain=1` → 低于阈值 2，丢弃第二批）。平台侧后续复核为 **5 条**，单次上限已由 10 下调为 5（复测：全量 27 条 → 首批 5 条 + 警告「剩余 22 条交给 sitemap 抓取或次日再推」；首批吃满 5 条后 `remain` 归零，第二批按阈值 2 丢弃并记警告）
- [x] 4.4 实现响应解析与软失败打印：逐条输出 `not_same_site` 与 `not_valid`，`error:401`（token 无效）与 `error:400`（超配额）不重试，验证方式：以错误 token 实跑一次，确认日志明确打印鉴权失败且未进入重试（实测：伪造响应下 `401` / `400` 各只发 1 次请求并打印原因；`not_same_site` / `not_valid` 逐条输出）

## 5. CLI 与 npm scripts

- [x] 5.1 新建 `scripts/seo-push.js`，支持 `--mode=changed|full|probe`、`--engines=indexnow,baidu`、`--dry-run`，`changed` 模式读 `BEFORE_SHA`/`HEAD_SHA` 环境变量，本地缺省回退 `HEAD~1..HEAD`，验证方式：三种模式各以 `--dry-run` 运行，确认打印的 URL 集合符合 design 决策 2 与 8 的范围差异（实测：`changed` 为首页 + 新增 + 变更共 9 条、`full` 为 27 条、`probe` 仅首页 1 条）。线上首跑发现集合为空时被误报为「✓ 已提交 若干 条」——因 `ok` 判断早于 `skipped`，已改为先判 `skipped` 并在空集合时明确打印「该提交区间未改动 demo 页面或首页…无需推送」，复测输出 `- IndexNow 跳过：没有需要推送的 URL` / `- 百度 跳过：没有需要推送的 URL`
- [x] 5.2 在 `package.json` 新增 `seo:push` 与 `seo:check`，验证方式：`npm run seo:push -- --dry-run` 与 `npm run seo:check` 均能执行（实测：两者均可执行）
- [x] 5.3 统一失败降级：引擎失败一律 `::warning::`、退出码保持 0；仅 `seo:check` 与 `--dry-run` 的配置错误非零退出，验证方式：断网或伪造端点使两家全失败，确认退出码为 0 且日志含两条 warning（实测：`--mode=probe` 下 IndexNow 归属轮询失败 + 百度请求失败，输出两条 `::warning::`，退出码 0）

## 6. 离线校验

- [x] 6.1 实现 `seo:check` 的四项校验：归属文件存在且内容等于文件名、`public/` 下恰好一个 32 位 hex 的 `.txt`、百度验证文件存在、推送集合与 `sitemap.xml` 的 `<loc>` 集合逐一相等且均以 `siteUrl` 开头、无查询参数，验证方式：删除归属文件、再加一个多余 `.txt`、删除百度验证文件，三种情况各自触发对应失败提示（实测：以 tmp 下的临时目录构造缺失/冲突场景，分别触发「未找到归属文件」「存在多个归属文件」「内容与文件名不一致」「未找到百度验证文件」，另加 sitemap 漂移场景触发集合不一致）
- [x] 6.2 校验全程不联网，验证方式：断网运行 `npm run seo:check` 仍能正常通过或报出配置问题（实测：脚本内无任何 `fetch`，断网环境下仍输出全部 `✓`）

## 7. CI 接线

- [x] 7.1 `actions/checkout@v4` 增加 `with: fetch-depth: 0`，验证方式：workflow 文件内该步骤确认存在该参数
- [x] 7.2 `build` 步骤加入 `npm run seo:check`（离线、秒级），验证方式：本地按相同顺序执行 `npm run seo:check && npm run build` 通过（实测：`npm run seo:check` 后接 `npm run build:prerender` 全流程通过）
- [x] 7.3 在 `deploy-pages` 之后新增推送步骤，带 `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`，并注入 `BAIDU_TOKEN`、`BEFORE_SHA`、`HEAD_SHA` 环境变量，验证方式：workflow 语法检查通过，且推送步骤位于部署步骤之后（实测：YAML 解析通过，步骤顺序为 Checkout → Setup Pages → build → Upload artifact → Deploy to GitHub Pages → Push to search engines）

## 8. 文档与首次实测

- [x] 8.1 `README.md` 的「How to add a new demo」清单增加一行「运行 `npm run seo:push` 或在合并后确认 CI 推送日志」，验证方式：新增 demo 的步骤顺序中该行位于 sitemap 与 og:image 之后
- [x] 8.2 `ROADMAP.md` 第 5 节 SEO 硬约束新增一条：IndexNow 归属文件与百度验证文件必须常驻 `public/` 且内容逐字匹配、`seo:check` 必须通过，验证方式：该条与既有六条并列（「以下六条」已同步改为「以下七条」），且第 6 节落地清单同步补勾选项
- [x] 8.3 首次部署后从 CI 日志读取百度 `remain` 实测值，据此确认阈值是否合适并记录到 `ROADMAP.md`，验证方式：日志中出现 `remain` 数值与本次推送条数（实测：平台侧确认该站点每日配额为 **10 条**。结论是阈值 20 不可用——它大于总配额，第二批永远被丢弃，已下调为 2；同时新增单次上限 10，因为超出剩余配额的请求会被百度整体拒绝（`error:400`），全量 27 条必须截断。已写入 `ROADMAP.md` 与 design 决策 7。后续平台侧复核，实际每日配额为 **5 条**，单次上限与全部文档中的配额表述已同步由 10 改为 5）

## Workflow follow-up

- 合并后在 GitHub 仓库 Settings → Secrets 添加 `BAIDU_TOKEN`（任务 4.1 依赖该 secret 才能实跑）。
- 变更归档前确认 `openspec validate integrate-search-indexing --strict` 通过，并按项目惯例归档到 `openspec/changes/archive/`。