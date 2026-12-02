import { computeTargets, urlsForTargets, groupTargets, allUrls } from './seo-targets.js';
import { pushIndexNow } from './indexnow.js';
import { pushBaidu } from './baidu.js';
import { homeUrl } from './demo-sources.js';

const MODES = new Set(['changed', 'full', 'probe']);
const KNOWN_ENGINES = new Set(['indexnow', 'baidu']);

function fail(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}

function warn(message) {
  console.log(`::warning::${message}`);
}

function parseArgs(argv) {
  const opts = { mode: 'changed', engines: ['indexnow', 'baidu'], dryRun: false };
  for (const arg of argv) {
    if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg.startsWith('--mode=')) {
      opts.mode = arg.slice('--mode='.length);
    } else if (arg.startsWith('--engines=')) {
      opts.engines = arg
        .slice('--engines='.length)
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
    } else {
      fail(`未知参数: ${arg}`);
    }
  }
  return opts;
}

function buildPlan(opts) {
  if (opts.mode === 'probe') {
    const home = homeUrl();
    return {
      indexnowUrls: [home],
      baiduBatches: { primary: [home], secondary: [] },
      summary: '探测模式：仅推送首页',
    };
  }
  if (opts.mode === 'full') {
    const urls = allUrls();
    return {
      indexnowUrls: urls,
      baiduBatches: { primary: urls, secondary: [] },
      summary: `全量模式：${urls.length} 条 URL`,
    };
  }

  const before = process.env.BEFORE_SHA !== undefined ? process.env.BEFORE_SHA : 'HEAD~1';
  const head = process.env.HEAD_SHA || 'HEAD';
  const targets = computeTargets({ before, head });
  if (targets.full && !targets.firstPush) {
    warn(`增量不可用（${targets.reason}），回退为全量推送`);
  } else if (targets.full) {
    console.log(`  首次推送（${targets.reason}），按全量处理`);
  }
  const indexnowUrls = urlsForTargets(targets);
  return {
    indexnowUrls,
    baiduBatches: groupTargets(targets),
    summary: targets.full
      ? `全量推送：${indexnowUrls.length} 条 URL`
      : `增量模式（${before}..${head}）：新增 ${targets.added.length} / 变更 ${targets.changed.length} / 首页 ${
          targets.homepage ? '是' : '否'
        }`,
  };
}

function reportDryRun(engine, result) {
  if (engine === 'IndexNow') {
    console.log(`  [dry-run] IndexNow 端点: ${result.endpoint}`);
    console.log(`  [dry-run] IndexNow body: ${JSON.stringify(result.payload)}`);
    return;
  }
  console.log(`  [dry-run] 百度端点: ${result.endpoint}（${result.protocol}//${result.host}）`);
  if (result.tokenMissing) console.log('  [dry-run] 注意：BAIDU_TOKEN 未设置，实跑时会跳过该通道');
  for (const batch of result.batches) {
    console.log(`  [dry-run] ${batch.label} ${batch.urls.length} 条`);
    for (const url of batch.urls) console.log(`    - ${url}`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!MODES.has(opts.mode)) {
    fail(`--mode 只支持 changed / full / probe，收到 "${opts.mode}"`);
  }
  if (opts.engines.length === 0) {
    fail('--engines 不能为空，可选 indexnow / baidu');
  }
  const unknown = opts.engines.filter((name) => !KNOWN_ENGINES.has(name));
  if (unknown.length) {
    fail(`未知引擎: ${unknown.join(', ')}（可选 indexnow / baidu）`);
  }

  const plan = buildPlan(opts);

  console.log(`▶ 推送模式: ${opts.mode}（引擎: ${opts.engines.join(', ')}${opts.dryRun ? '，dry-run' : ''}）`);
  console.log(`  ${plan.summary}`);
  for (const url of plan.indexnowUrls) console.log(`  - ${url}`);

  const results = [];
  if (opts.engines.includes('indexnow')) {
    results.push({ engine: 'IndexNow', result: await pushIndexNow(plan.indexnowUrls, { dryRun: opts.dryRun }) });
  }
  if (opts.engines.includes('baidu')) {
    results.push({ engine: '百度', result: await pushBaidu(plan.baiduBatches, { dryRun: opts.dryRun }) });
  }

  let attempted = 0;
  let succeeded = 0;
  for (const { engine, result } of results) {
    for (const detail of result.details ?? []) console.log(`  ${detail}`);
    for (const warning of result.warnings ?? []) warn(`${engine}: ${warning}`);

    if (result.dryRun) {
      reportDryRun(engine, result);
      continue;
    }
    if (result.ok) {
      attempted += 1;
      succeeded += 1;
      const count = result.count ?? '若干';
      console.log(`✓ ${engine}: 已提交 ${count} 条`);
      continue;
    }
    if (result.skipped) {
      console.log(`- ${engine} 跳过：${result.reason}`);
      continue;
    }
    attempted += 1;
    warn(`${engine} 推送失败：${result.reason}`);
  }

  if (attempted === 0 && !opts.dryRun) {
    console.log('两家引擎均未实际提交（未配置或无需推送），不影响部署结果');
  } else if (!opts.dryRun) {
    console.log(`完成：${succeeded}/${attempted} 个引擎提交成功（失败不阻断部署）`);
  }
}

main();