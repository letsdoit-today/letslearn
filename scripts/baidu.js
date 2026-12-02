import { SITE_URL } from './demo-sources.js';

// 统一走 https：token 在查询串里，明文 HTTP 等于把凭证丢在链路上
const ENDPOINT = 'https://data.zz.baidu.com/urls';
const DEFAULT_THRESHOLD = 20;

function endpointFor(token) {
  const site = new URL(SITE_URL).host;
  return `${ENDPOINT}?site=${encodeURIComponent(site)}&token=${encodeURIComponent(token)}`;
}

async function submit(urls, token) {
  const res = await fetch(endpointFor(token), {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: urls.join('\n'),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    // 非 JSON 响应交给调用方按失败处理
  }
  return { status: res.status, data, text: text.trim() };
}

function interpret({ status, data, text }) {
  if (data && typeof data.error === 'number') {
    if (data.error === 401) {
      return { ok: false, reason: `百度鉴权失败（401）: ${data.message ?? 'token 无效'}` };
    }
    if (data.error === 400) {
      return { ok: false, reason: `百度拒绝请求（400）: ${data.message ?? '超出配额或参数错误'}` };
    }
    return { ok: false, reason: `百度返回错误 ${data.error}: ${data.message ?? text}` };
  }
  if (!data || typeof data.success !== 'number') {
    return { ok: false, reason: `百度响应无法解析（HTTP ${status}）: ${text.slice(0, 200)}` };
  }
  return {
    ok: true,
    success: data.success,
    remain: typeof data.remain === 'number' ? data.remain : null,
    notSameSite: Array.isArray(data.not_same_site) ? data.not_same_site : [],
    notValid: Array.isArray(data.not_valid) ? data.not_valid : [],
  };
}

export async function pushBaidu({ primary, secondary }, { dryRun = false, threshold = DEFAULT_THRESHOLD } = {}) {
  const token = process.env.BAIDU_TOKEN;

  if (dryRun) {
    const endpoint = endpointFor(token ?? 'BAIDU_TOKEN');
    return {
      ok: true,
      dryRun: true,
      tokenMissing: !token,
      endpoint: ENDPOINT,
      host: new URL(endpoint).host,
      protocol: new URL(endpoint).protocol,
      batches: [
        { label: '首批（新增 + 首页）', urls: primary },
        { label: '第二批（内容变更）', urls: secondary },
      ],
    };
  }

  if (!token) {
    return { ok: false, skipped: true, reason: 'BAIDU_TOKEN 未设置，跳过百度通道' };
  }
  if (primary.length === 0 && secondary.length === 0) {
    return { ok: true, skipped: true, reason: '没有需要推送的 URL' };
  }

  const report = { ok: true, warnings: [], details: [] };

  let first;
  try {
    first = await submit(primary, token);
  } catch (error) {
    return { ok: false, reason: `百度请求失败: ${error.message}` };
  }
  const firstResult = interpret(first);
  if (!firstResult.ok) return firstResult;
  report.details.push(
    `首批 ${primary.length} 条：成功 ${firstResult.success} 条，剩余配额 ${firstResult.remain ?? '未知'}`,
  );
  report.details.push(...firstResult.notSameSite.map((url) => `站点不一致，未收录: ${url}`));
  report.details.push(...firstResult.notValid.map((url) => `URL 无效，未收录: ${url}`));
  report.remain = firstResult.remain;

  if (secondary.length === 0) return report;

  // 首批响应里的 remain 同时充当配额探测，够则追加第二批，不够就丢弃并留待下次部署
  if (firstResult.remain !== null && firstResult.remain < threshold) {
    report.warnings.push(
      `剩余配额 ${firstResult.remain} 低于阈值 ${threshold}，已丢弃 ${secondary.length} 条内容变更页`,
    );
    return report;
  }

  let second;
  try {
    second = await submit(secondary, token);
  } catch (error) {
    report.ok = false;
    report.reason = `百度第二批请求失败: ${error.message}`;
    return report;
  }
  const secondResult = interpret(second);
  if (!secondResult.ok) {
    report.ok = false;
    report.reason = secondResult.reason;
    return report;
  }
  report.details.push(
    `第二批 ${secondary.length} 条：成功 ${secondResult.success} 条，剩余配额 ${secondResult.remain ?? '未知'}`,
  );
  report.details.push(...secondResult.notSameSite.map((url) => `站点不一致，未收录: ${url}`));
  report.details.push(...secondResult.notValid.map((url) => `URL 无效，未收录: ${url}`));
  report.remain = secondResult.remain;

  return report;
}