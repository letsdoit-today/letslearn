import { SITE_URL } from './demo-sources.js';

// 百度官方端点只有明文 http：data.zz.baidu.com 的证书只签了 *.baidu.com，
// 不覆盖两级子域名，https 必然 ERR_TLS_CERT_ALTNAME_INVALID。因此先试 https，
// 证书不覆盖时自动回退到官方文档的 http 端点，并在日志里明确提示凭证将明文传输。
const ENDPOINTS = ['https://data.zz.baidu.com/urls', 'http://data.zz.baidu.com/urls'];
// 实测该站点每日配额为 10 条：单次请求超过剩余配额会被整体拒绝（error:400），
// 所以每次最多送 10 条，全量模式也只能分多天完成，剩下的交给 sitemap 自然抓取。
const DEFAULT_MAX_URLS = 10;
// 首批之后剩余配额低于该值就不再尝试第二批，留一点余量给当天可能发生的增量部署
const DEFAULT_THRESHOLD = 2;

let chosenEndpoint = null;
let usedPlainHttp = false;

function endpointFor(base, token) {
  const site = new URL(SITE_URL).host;
  return `${base}?site=${encodeURIComponent(site)}&token=${encodeURIComponent(token)}`;
}

function describeError(error) {
  const parts = [String(error.message)];
  let cause = error.cause;
  while (cause) {
    if (cause.code) parts.push(String(cause.code));
    else if (cause.message) parts.push(String(cause.message));
    cause = cause.cause;
  }
  return parts.join(' / ');
}

// 只把「证书问题」当作可回退信号；DNS / 连接被拒 / 超时这类错误回退也无意义，直接上报
function isTlsFailure(error) {
  let cause = error.cause;
  while (cause) {
    const code = String(cause.code ?? '');
    if (/^(ERR_TLS_|CERT_|UNABLE_TO_VERIFY|DEPTH_ZERO_SELF_SIGNED)/.test(code)) return true;
    if (/altnames|certificate/i.test(String(cause.message ?? ''))) return true;
    cause = cause.cause;
  }
  return /altnames|certificate/i.test(String(error.message ?? ''));
}

async function post(base, urls, token) {
  const res = await fetch(endpointFor(base, token), {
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

// 端点一旦选定就复用，避免第二批再撞一次证书错误
async function submit(urls, token) {
  if (chosenEndpoint) return post(chosenEndpoint, urls, token);

  let tlsError = null;
  for (const base of ENDPOINTS) {
    try {
      const result = await post(base, urls, token);
      chosenEndpoint = base;
      usedPlainHttp = base.startsWith('http://') && Boolean(tlsError);
      return result;
    } catch (error) {
      if (!isTlsFailure(error)) throw error;
      tlsError = error;
    }
  }
  throw tlsError;
}

function interpret({ status, data, text }) {
  if (data && typeof data.error === 'number') {
    if (data.error === 401) {
      return { ok: false, reason: `百度鉴权失败（401）: ${data.message ?? 'token 无效'}` };
    }
    if (data.error === 400) {
      const message = data.message ?? '';
      // 百度用 400 同时表示「token 无效」与「超配额」，只能靠 message 区分
      if (/quota|配额|limit|超/i.test(message)) {
        return {
          ok: false,
          reason: `百度配额不足（400）: ${message}；剩余 URL 交给 sitemap 自然抓取，次日再推`,
        };
      }
      return { ok: false, reason: `百度拒绝请求（400）: ${message || '参数错误或 token 无效'}` };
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

export async function pushBaidu(
  { primary, secondary },
  { dryRun = false, threshold = DEFAULT_THRESHOLD, maxUrls = DEFAULT_MAX_URLS } = {},
) {
  const token = process.env.BAIDU_TOKEN;

  // 单次请求超过剩余配额会被整体拒绝，所以先按每日配额截断首批，保证首批必然能被接受
  const firstBatch = primary.slice(0, maxUrls);
  const deferredPrimary = primary.slice(maxUrls);

  if (dryRun) {
    const endpoint = endpointFor(ENDPOINTS[0], token ?? 'BAIDU_TOKEN');
    return {
      ok: true,
      dryRun: true,
      tokenMissing: !token,
      endpoint: ENDPOINTS[0],
      fallbackEndpoint: ENDPOINTS[1],
      host: new URL(endpoint).host,
      protocol: new URL(endpoint).protocol,
      maxUrls,
      deferred: deferredPrimary,
      batches: [
        { label: `首批（新增 + 首页，最多 ${maxUrls} 条）`, urls: firstBatch },
        { label: '第二批（内容变更）', urls: secondary },
      ],
    };
  }

  if (firstBatch.length === 0 && secondary.length === 0) {
    return { ok: true, skipped: true, reason: '没有需要推送的 URL' };
  }
  if (!token) {
    return { ok: false, skipped: true, reason: 'BAIDU_TOKEN 未设置，跳过百度通道' };
  }

  const report = { ok: true, warnings: [], details: [], notes: [], count: 0 };

  let first;
  try {
    first = await submit(firstBatch, token);
  } catch (error) {
    return { ok: false, reason: `百度请求失败: ${describeError(error)}` };
  }
  if (usedPlainHttp) {
    report.notes.push(
      '百度未提供覆盖 data.zz.baidu.com 的 TLS 证书（证书仅含 *.baidu.com），已回退到官方文档的 http 端点，token 在链路上为明文',
    );
  }
  report.endpoint = chosenEndpoint;
  const firstResult = interpret(first);
  if (!firstResult.ok) {
    return { ...firstResult, notes: report.notes, endpoint: chosenEndpoint };
  }
  report.count += firstBatch.length;
  report.details.push(
    `首批 ${firstBatch.length} 条：成功 ${firstResult.success} 条，剩余配额 ${firstResult.remain ?? '未知'}`,
  );
  report.details.push(...firstResult.notSameSite.map((url) => `站点不一致，未收录: ${url}`));
  report.details.push(...firstResult.notValid.map((url) => `URL 无效，未收录: ${url}`));
  report.remain = firstResult.remain;

  if (deferredPrimary.length) {
    report.warnings.push(
      `首批 ${primary.length} 条超出单次上限 ${maxUrls}（百度每日配额），本次只推前 ${maxUrls} 条，剩余 ${deferredPrimary.length} 条交给 sitemap 抓取或次日再推`,
    );
  }

  if (secondary.length === 0) return report;

  // 首批响应里的 remain 同时充当配额探测，够则追加第二批，不够就丢弃并留待下次部署
  if (firstResult.remain !== null && firstResult.remain < threshold) {
    report.warnings.push(
      `剩余配额 ${firstResult.remain} 低于阈值 ${threshold}，已丢弃 ${secondary.length} 条内容变更页`,
    );
    return report;
  }

  // 第二批同样不能超过剩余配额，否则会被整体拒绝、白跑一趟
  const allowance = firstResult.remain === null ? maxUrls : Math.min(firstResult.remain, maxUrls);
  const secondBatch = secondary.slice(0, allowance);
  const deferredSecondary = secondary.slice(allowance);
  if (deferredSecondary.length) {
    report.warnings.push(
      `剩余配额 ${firstResult.remain ?? '未知'} 只够 ${secondBatch.length} 条，已丢弃 ${deferredSecondary.length} 条内容变更页`,
    );
  }
  if (secondBatch.length === 0) return report;

  let second;
  try {
    second = await submit(secondBatch, token);
  } catch (error) {
    report.ok = false;
    report.reason = `百度第二批请求失败: ${describeError(error)}`;
    return report;
  }
  const secondResult = interpret(second);
  if (!secondResult.ok) {
    report.ok = false;
    report.reason = secondResult.reason;
    return report;
  }
  report.count += secondBatch.length;
  report.details.push(
    `第二批 ${secondBatch.length} 条：成功 ${secondResult.success} 条，剩余配额 ${secondResult.remain ?? '未知'}`,
  );
  report.details.push(...secondResult.notSameSite.map((url) => `站点不一致，未收录: ${url}`));
  report.details.push(...secondResult.notValid.map((url) => `URL 无效，未收录: ${url}`));
  report.remain = secondResult.remain;

  return report;
}