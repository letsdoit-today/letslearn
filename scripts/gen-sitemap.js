import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

import { rootDir, SITE_URL, HOME_PATHS, readDemos, resolveDemoSources } from './demo-sources.js';
import { deriveHubs, hubSourcePaths, hubUrl } from './lib/hubs.js';
import { collectPapers } from './lib/questions.js';

const sitemapPath = path.join(rootDir, 'public', 'sitemap.xml');

const CHANGEFREQ = 'weekly';
const PRIORITY = '0.8';

const isCheck = process.argv.includes('--check');

// 取指定路径集合中最近一次提交时间；任一路径无提交记录时 git 会报错，此时返回 null 并省略 lastmod
function gitLastCommit(paths) {
  try {
    const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...paths], {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return iso ? new Date(iso).toISOString() : null;
  } catch {
    return null;
  }
}

function buildSitemap(demos, sources, hubs, papers) {
  const routes = [{ loc: `${SITE_URL}/`, lastmod: gitLastCommit(HOME_PATHS) }];
  for (const demo of demos) {
    const normalized = demo.path.replace(/^\/+|\/+$/g, '');
    const source = sources.get(demo.slug);
    // 只取该页自己的组件文件：若把 demos.json 也算进来，任何新增 demo 都会把
    // 全部页面的 lastmod 一起刷新，Google 会判定 lastmod 不可靠而直接忽略它
    routes.push({
      loc: `${SITE_URL}/${normalized}/`,
      lastmod: gitLastCommit(source ? [source] : ['src/lib/demos.json']),
    });
  }
  for (const hub of hubs) {
    routes.push({
      loc: hubUrl(hub.slug),
      lastmod: gitLastCommit(hubSourcePaths(hub, sources)),
    });
  }
  // 试卷页的 lastmod 跟随题目源目录，题目增删改都会刷新对应卷的时间
  for (const paper of papers) {
    routes.push({
      loc: `${SITE_URL}/papers/${paper.slug}/`,
      lastmod: gitLastCommit([`src/questions/${paper.slug}`]),
    });
  }

  const body = routes
    .map((route) => {
      const lines = [`        <loc>${route.loc}</loc>`];
      if (route.lastmod) lines.push(`        <lastmod>${route.lastmod}</lastmod>`);
      lines.push(`        <changefreq>${CHANGEFREQ}</changefreq>`);
      lines.push(`        <priority>${PRIORITY}</priority>`);
      return `    <url>\n${lines.join('\n')}\n    </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
    xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
    xmlns:xhtml="http://www.w3.org/1999/xhtml"
    xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
    xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${body}
</urlset>
`;
}

function extractLocs(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

function main() {
  const demos = readDemos();
  const sources = resolveDemoSources();
  const hubs = deriveHubs();
  const papers = collectPapers().papers;
  const content = buildSitemap(demos, sources, hubs, papers);
  const total = demos.length + hubs.length + papers.length + 1;

  if (isCheck) {
    if (!fs.existsSync(sitemapPath)) {
      console.error(`✗ 未找到 ${path.relative(rootDir, sitemapPath)}，请先运行 npm run sitemap`);
      process.exit(1);
    }
    const existing = fs.readFileSync(sitemapPath, 'utf-8');
    if (existing === content) {
      console.log(`✓ sitemap.xml 与 demos.json / 试卷集合一致（${total} 条 URL）`);
      return;
    }
    const expectedLocs = extractLocs(content);
    const actualLocs = extractLocs(existing);
    const missing = expectedLocs.filter((loc) => !actualLocs.includes(loc));
    const extra = actualLocs.filter((loc) => !expectedLocs.includes(loc));
    console.error('✗ sitemap.xml 与 demos.json / 试卷集合不一致');
    if (missing.length) console.error(`  缺少条目:\n${missing.map((loc) => `    - ${loc}`).join('\n')}`);
    if (extra.length) console.error(`  多余条目:\n${extra.map((loc) => `    + ${loc}`).join('\n')}`);
    if (!missing.length && !extra.length) console.error('  URL 集合一致，但 lastmod 或格式存在差异');
    process.exit(1);
  }

  fs.writeFileSync(sitemapPath, content);
  const withLastmod = [...content.matchAll(/<lastmod>/g)].length;
  console.log(
    `✓ 已生成 ${path.relative(rootDir, sitemapPath)}（${total} 条 URL，${withLastmod} 条带按页计算的 lastmod）`,
  );
}

main();