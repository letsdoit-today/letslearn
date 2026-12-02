import fs from 'fs';
import path from 'path';

import { rootDir, SITE_URL } from './demo-sources.js';

const KEY_RE = /^[0-9a-f]{32}$/i;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000];

// key 由归属文件名反推：文件名即 key，内容必须与文件名逐字一致。
// 这样 key 轮换的正确操作只是「删旧文件、加新文件」，不存在常量忘了改的漂移点。
export function discoverKey(dir = path.join(rootDir, 'public')) {
  const candidates = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.txt') && KEY_RE.test(name.slice(0, -4)));
  if (candidates.length === 0) return null;
  if (candidates.length > 1) {
    throw new Error(`public/ 下存在多个 IndexNow 归属文件，无法确定 key: ${candidates.join(', ')}`);
  }
  const key = candidates[0].slice(0, -4);
  const content = fs.readFileSync(path.join(dir, candidates[0]), 'utf-8').trim();
  if (content !== key) {
    throw new Error(`归属文件 ${candidates[0]} 的内容与文件名不一致（内容为 "${content.slice(0, 40)}"）`);
  }
  return key;
}

export function buildPayload(key, urls) {
  return {
    host: new URL(SITE_URL).host,
    key,
    keyLocation: `${SITE_URL}/${key}.txt`,
    urlList: urls,
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// IndexNow 服务端会当场抓取归属文件；Pages 传播有延迟，未生效时 403 重试也无效，
// 因此把「等部署生效」放在提交之前，而不是提交后重试。
async function waitForOwnership(key) {
  const url = `${SITE_URL}/${key}.txt`;
  for (const delay of RETRY_DELAYS_MS) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const text = (await res.text()).trim();
      if (res.ok && text === key) return true;
    } catch {
      // 网络抖动也按「尚未生效」处理，继续退避
    }
    await sleep(delay);
  }
  return false;
}

export async function pushIndexNow(urls, { dryRun = false } = {}) {
  if (urls.length === 0) {
    return { ok: true, skipped: true, reason: '没有需要推送的 URL' };
  }

  let key;
  try {
    key = discoverKey();
  } catch (error) {
    return { ok: false, reason: error.message };
  }
  if (!key) {
    return { ok: false, skipped: true, reason: 'public/ 下未找到 32 位 hex 的 IndexNow 归属文件' };
  }

  const payload = buildPayload(key, urls);
  if (dryRun) {
    return { ok: true, dryRun: true, endpoint: ENDPOINT, payload };
  }

  if (!(await waitForOwnership(key))) {
    return {
      ok: false,
      reason: `归属文件 ${SITE_URL}/${key}.txt 在重试上限内仍不可访问（部署可能尚未生效）`,
    };
  }

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });
    const text = (await res.text()).trim();
    if (res.status === 200 || res.status === 202) {
      return { ok: true, status: res.status, count: urls.length };
    }
    return {
      ok: false,
      status: res.status,
      reason: `IndexNow 返回 ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`,
    };
  } catch (error) {
    return { ok: false, reason: `IndexNow 请求失败: ${error.message}` };
  }
}