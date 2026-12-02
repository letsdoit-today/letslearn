import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

import { rootDir, SITE_URL } from './demo-sources.js';
import { allUrls } from './seo-targets.js';
import { discoverKey } from './indexnow.js';

export function runChecks({
  publicDir = path.join(rootDir, 'public'),
  sitemapPath = path.join(publicDir, 'sitemap.xml'),
} = {}) {
  const errors = [];
  const passes = [];

  const check = (condition, passMessage, errorMessage) => {
    if (condition) passes.push(passMessage);
    else errors.push(errorMessage);
  };

  const checkKeyFile = () => {
    let key = null;
    try {
      key = discoverKey(publicDir);
    } catch (error) {
      errors.push(error.message);
      return;
    }
    check(
      Boolean(key),
      `IndexNow 归属文件 ${key}.txt 存在，内容与文件名一致`,
      '未找到 IndexNow 归属文件（32 位 hex 的 .txt）',
    );
  };

  const checkBaiduVerifyFile = () => {
    const verifyFiles = fs.readdirSync(publicDir).filter((name) => /^baidu_verify[^/]*\.html$/i.test(name));
    check(
      verifyFiles.length > 0,
      `百度站点验证文件存在: ${verifyFiles.join(', ')}`,
      '未找到百度站点验证文件（baidu_verify*.html），站点验证将失效',
    );
  };

  const checkUrlSet = () => {
    if (!fs.existsSync(sitemapPath)) {
      errors.push('未找到 sitemap.xml，请先运行 npm run sitemap');
      return;
    }
    const expected = allUrls();
    const actual = [...fs.readFileSync(sitemapPath, 'utf-8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

    const badExpected = expected.filter((url) => !url.startsWith(`${SITE_URL}/`) || url.includes('?'));
    check(
      badExpected.length === 0,
      `推送集合 ${expected.length} 条 URL 均以 ${SITE_URL}/ 开头且不含查询参数`,
      `推送集合中存在域名或写法异常的 URL:\n${badExpected.map((url) => `    - ${url}`).join('\n')}`,
    );

    const missing = expected.filter((url) => !actual.includes(url));
    const extra = actual.filter((url) => !expected.includes(url));
    if (missing.length || extra.length) {
      const lines = [];
      if (missing.length) lines.push(`  缺少条目:\n${missing.map((url) => `    - ${url}`).join('\n')}`);
      if (extra.length) lines.push(`  多余条目:\n${extra.map((url) => `    + ${url}`).join('\n')}`);
      errors.push(`推送集合与 sitemap.xml 不一致（sitemap 共 ${actual.length} 条）:\n${lines.join('\n')}`);
      return;
    }
    passes.push(`推送集合与 sitemap.xml 一致（${actual.length} 条 URL）`);
  };

  checkKeyFile();
  checkBaiduVerifyFile();
  checkUrlSet();

  return { passes, errors };
}

function main() {
  const { passes, errors } = runChecks();
  for (const message of passes) console.log(`✓ ${message}`);
  for (const message of errors) console.error(`✗ ${message}`);
  if (errors.length) process.exit(1);
  console.log('✓ 搜索引擎推送配置校验通过（未发起任何网络请求）');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}