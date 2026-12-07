import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

import { rootDir, SITE_URL, readDemos } from './demo-sources.js';
import { allUrls } from './seo-targets.js';
import { collectPapers } from './lib/questions.js';
import { discoverKey } from './indexnow.js';

const CONTENT_DIR = path.join(rootDir, 'src', 'lib', 'content');
const DIST_DIR = path.join(rootDir, 'dist');
const MIN_CONTENT_CHARS = 800;
const MAX_CONTENT_CHARS = 1500;
const MAX_KEYWORD_DENSITY = 5;
const MIN_FAQ_COUNT = 3;

// 正文模块是 TS 文件，但结构固定（只有一行 `import type` 与类型标注），
// 去掉这两处即可在 node 里直接求值，避免为校验引入额外的编译步骤。
function loadContentModule(slug) {
  const file = path.join(CONTENT_DIR, `${slug}.ts`);
  if (!fs.existsSync(file)) return null;
  const source = fs
    .readFileSync(file, 'utf-8')
    .replace(/^import type[\s\S]*?;\s*$/m, '')
    .replace(/const content: DemoContent =/, 'const content =')
    .replace(/export default content;/, 'return content;');
  try {
    return new Function(source)();
  } catch (error) {
    throw new Error(`正文模块 ${path.relative(rootDir, file)} 无法解析: ${error.message}`);
  }
}

function contentText(content) {
  return [
    content.intro,
    ...content.sections.map((section) => `${section.heading}${section.body}`),
    ...content.misconceptions,
    ...content.faq.map((item) => `${item.question}${item.answer}`),
  ].join('');
}

function countChinese(text) {
  return (text.match(/[\u4e00-\u9fa5]/g) || []).length;
}

// 主关键词取演示名去掉括号补充说明后的部分，即页面 H1 指向的目标词。
// 不用 demos.json 的 keywords[0]：它可能是单字（如「功」），按字符统计会被「功率」「做功」
// 等派生词一并算进来，读数放大到几十倍，反映不了堆砌与否。
function mainKeyword(name) {
  return name.replace(/[（(][^）)]*[）)]/g, '').trim();
}

export function runChecks({
  publicDir = path.join(rootDir, 'public'),
  sitemapPath = path.join(publicDir, 'sitemap.xml'),
} = {}) {
  const errors = [];
  const passes = [];
  const warnings = [];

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

    // 打印页与 PDF 是给人下载的，不应进入索引集合
    const forbidden = actual.filter((url) => /\/print\/|\.pdf$/i.test(url));
    check(
      forbidden.length === 0,
      'sitemap 未收录打印路由与 PDF 直链',
      `sitemap 中出现不应索引的打印/PDF 地址:\n${forbidden.map((url) => `    - ${url}`).join('\n')}`,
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

  const checkPaperGuards = () => {
    const { papers, errors: sourceErrors, warnings: sourceWarnings } = collectPapers();
    for (const message of sourceWarnings) warnings.push(message);
    check(
      sourceErrors.length === 0,
      `题目源校验通过（${papers.length} 份试卷，单卷题量 ≥ 5，卷间重合度 ≤ 50%）`,
      `题目源校验未通过:\n${sourceErrors.map((message) => `    - ${message}`).join('\n')}`,
    );
  };

  const checkContentDepth = () => {
    const demos = readDemos();
    const tooShort = [];
    const tooLong = [];
    const dense = [];
    const fewFaq = [];
    const missing = [];

    for (const demo of demos) {
      const content = loadContentModule(demo.slug);
      if (!content) {
        missing.push(demo.slug);
        continue;
      }
      const text = contentText(content);
      const chars = countChinese(text);
      if (chars < MIN_CONTENT_CHARS) tooShort.push(`${demo.slug}(${chars} 字)`);
      if (chars > MAX_CONTENT_CHARS) tooLong.push(`${demo.slug}(${chars} 字)`);

      const keyword = mainKeyword(demo.name);
      const occurrences = keyword ? text.split(keyword).length - 1 : 0;
      const density = chars > 0 ? (occurrences * 1000) / chars : 0;
      if (density > MAX_KEYWORD_DENSITY) {
        dense.push(`${demo.slug}(${keyword} ${occurrences} 次 / ${chars} 字)`);
      }

      if (content.faq.length < MIN_FAQ_COUNT) {
        fewFaq.push(`${demo.slug}(${content.faq.length} 条)`);
      }
    }

    check(
      missing.length === 0,
      `全部 ${demos.length} 个演示都有正文模块`,
      `以下演示缺少正文模块:\n${missing.map((slug) => `    - ${slug}`).join('\n')}`,
    );
    check(
      tooShort.length === 0,
      `全部演示正文中文字符数 ≥ ${MIN_CONTENT_CHARS}`,
      `以下演示正文过短:\n${tooShort.map((item) => `    - ${item}`).join('\n')}`,
    );
    check(
      tooLong.length === 0,
      `全部演示正文中文字符数 ≤ ${MAX_CONTENT_CHARS}`,
      `以下演示正文过长:\n${tooLong.map((item) => `    - ${item}`).join('\n')}`,
    );
    check(
      dense.length === 0,
      `全部演示主关键词密度 ≤ ${MAX_KEYWORD_DENSITY}/千字`,
      `以下演示关键词密度超标:\n${dense.map((item) => `    - ${item}`).join('\n')}`,
    );
    check(
      fewFaq.length === 0,
      `全部演示 FAQ 不少于 ${MIN_FAQ_COUNT} 条（与 FAQPage mainEntity 一一对应）`,
      `以下演示 FAQ 不足 ${MIN_FAQ_COUNT} 条:\n${fewFaq.map((item) => `    - ${item}`).join('\n')}`,
    );
  };

  const checkFaqJsonLd = () => {
    const seoSource = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'Meta.tsx'), 'utf-8');
    const hasNode = /'@type':\s*'FAQPage'/.test(seoSource) && /mainEntity/.test(seoSource);
    check(
      hasNode,
      'Meta.tsx 的 buildDemoSEO 输出 FAQPage 节点，mainEntity 由正文 FAQ 映射',
      'Meta.tsx 未输出 FAQPage 节点或缺少 mainEntity 映射',
    );

    const demos = readDemos();
    const missing = [];
    for (const demo of demos) {
      const file = path.join(DIST_DIR, demo.slug, 'index.html');
      if (!fs.existsSync(file)) continue;
      const html = fs.readFileSync(file, 'utf-8');
      const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
      const faqBlock = blocks.find((block) => block[1].includes('"FAQPage"'));
      const questions = faqBlock ? (faqBlock[1].match(/"@type":"Question"/g) || []).length : 0;
      if (!faqBlock || questions < MIN_FAQ_COUNT) {
        missing.push(`${demo.slug}(${questions} 条)`);
      }
    }
    if (demos.some((demo) => fs.existsSync(path.join(DIST_DIR, demo.slug, 'index.html')))) {
      check(
        missing.length === 0,
        `预渲染产物中的 FAQPage 问答均不少于 ${MIN_FAQ_COUNT} 条`,
        `以下预渲染页 FAQPage 缺失或问答不足:\n${missing.map((item) => `    - ${item}`).join('\n')}`,
      );
    } else {
      passes.push('dist 尚未生成，跳过预渲染产物中的 FAQPage 校验（由 npm run build:prerender 覆盖）');
    }
  };

  checkKeyFile();
  checkBaiduVerifyFile();
  checkUrlSet();
  checkPaperGuards();
  checkContentDepth();
  checkFaqJsonLd();

  return { passes, errors, warnings };
}

function main() {
  const { passes, errors, warnings } = runChecks();
  for (const message of passes) console.log(`✓ ${message}`);
  for (const message of warnings) console.log(`⚠ ${message}`);
  for (const message of errors) console.error(`✗ ${message}`);
  if (errors.length) process.exit(1);
  console.log('✓ 搜索引擎推送配置校验通过（未发起任何网络请求）');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}