import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

import { rootDir, SITE_URL, readDemos } from './demo-sources.js';
import { deriveHubs, findTopicLabelConflicts, readTopics } from './lib/hubs.js';
import { allUrls } from './seo-targets.js';
import { collectPapers } from './lib/questions.js';
import { discoverKey } from './indexnow.js';

const CONTENT_DIR = path.join(rootDir, 'src', 'lib', 'content');
const TOPICS_PATH = path.join(rootDir, 'src', 'lib', 'topics.json');
const DIST_DIR = path.join(rootDir, 'dist');
const MIN_CONTENT_CHARS = 800;
const MAX_CONTENT_CHARS = 1500;
const MAX_KEYWORD_DENSITY = 5;
const MIN_FAQ_COUNT = 3;

const STAGE_ENUM = ['初中', '高中'];

function loadTopics() {
  const topics = JSON.parse(fs.readFileSync(TOPICS_PATH, 'utf-8'));
  if (!Array.isArray(topics) || topics.length === 0) {
    throw new Error('topics.json 为空或格式不正确，应为一个非空数组');
  }
  return new Map(topics.map((topic) => [topic.slug, topic]));
}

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
    content.example ? `${content.example.stem}${content.example.analysis}` : '',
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

const MIN_KEYWORDS = 8;
const DESCRIPTION_WINDOW = 80;
const DEFAULT_STAGE = '初中';
const STAGE_TERMS = {
  初中: ['初中', '八年级', '九年级', '中考'],
  高中: ['高中', '高一', '高二', '高三', '高考'],
};

// 学科级泛词：竞争度高、点击率低，且无法区分页面之间的主题差异，任何页面都不应声明。
const GENERIC_KEYWORD_BLACKLIST = [
  '物理力学',
  '物理光学',
  '物理电磁学',
  '物理声学',
  '物理热学',
  '初中物理力学',
  '初中物理电磁学',
  '初中物理光学',
  '初中化学',
  '初中生物',
  '初中数学',
];

// 力学簇：簇内同一关键词只能由一个页面承接；跨簇重复只告警（属既有内容，另行梳理）。
// 初中版与高中版同属力学簇：拆页后两版的画布与考点不同，关键词仍须在整簇内互不重复。
const MECHANICS_CLUSTER = [
  'falling-ball',
  'friction-inclined-plane',
  'inclined-plane-force-analysis',
  'lever-balance',
  'pendulum-oscillation',
  'pressure',
  'buoyancy',
  'work-energy',
  'pulley',
  'motion-graph',
  'vt-graph',
  'force-diagram',
  'friction-factors',
  'atmospheric-pressure',
  'ice-melting-level',
  'pressure-cutting',
];

// 勾股定理簇：三个页面分别承接拼图证明、逆定理与最短路径，簇内关键词同样互不重复。
const PYTHAGOREAN_CLUSTER = [
  'pythagorean-chord',
  'pythagorean-converse',
  'pythagorean-shortest-path',
];

const KEYWORD_CLUSTERS = [
  { name: '力学簇', slugs: MECHANICS_CLUSTER },
  { name: '勾股定理簇', slugs: PYTHAGOREAN_CLUSTER },
];

// 争议词 → 唯一承接页面。只做「不重复」会留下谁都没写的空洞，因此同时要求指定页面必须声明。
const KEYWORD_OWNERS = {
  压力: 'pressure',
  压强: 'pressure',
  'p=F/S': 'pressure',
  'p=ρgh': 'pressure',
  深度与压强: 'pressure',
  浮力: 'buoyancy',
  阿基米德原理: 'buoyancy',
  排开液体: 'buoyancy',
  浮沉条件: 'buoyancy',
  斜面摩擦: 'friction-inclined-plane',
  临界角: 'inclined-plane-force-analysis',
  'tanθ=μ': 'inclined-plane-force-analysis',
  受力分析: 'inclined-plane-force-analysis',
  滑轮组: 'pulley',
  绳段数: 'pulley',
  机械效率: 'pulley',
  杠杆平衡: 'lever-balance',
  力臂: 'lever-balance',
  功: 'work-energy',
  功率: 'work-energy',
  机械能: 'work-energy',
  's-t图像': 'motion-graph',
  'v-t图像': 'vt-graph',
  球体落入液体: 'falling-ball',
  流体阻力: 'falling-ball',
  单摆: 'pendulum-oscillation',
  简谐振动: 'pendulum-oscillation',
  周期公式: 'pendulum-oscillation',
  受力分析作图: 'force-diagram',
  受力图: 'force-diagram',
  力的示意图: 'force-diagram',
  力的作用点: 'force-diagram',
  漏力与多力: 'force-diagram',
  滑动摩擦力: 'friction-factors',
  静摩擦力: 'friction-factors',
  摩擦因数: 'friction-factors',
  接触面粗糙程度: 'friction-factors',
  冰块融化液面: 'ice-melting-level',
  排开体积: 'ice-melting-level',
  浮力与液面升降: 'ice-melting-level',
  大气压: 'atmospheric-pressure',
  托里拆利实验: 'atmospheric-pressure',
  水银柱: 'atmospheric-pressure',
  连通器: 'atmospheric-pressure',
  流体压强与流速: 'atmospheric-pressure',
  柱体切割: 'pressure-cutting',
  柱体叠加: 'pressure-cutting',
  切割后压强: 'pressure-cutting',
  压强与受力面积: 'pressure-cutting',
};

export function auditDemoMetadata(demos, { getContent = loadContentModule, topics = loadTopics() } = {}) {
  const errors = [];
  const passes = [];
  const warnings = [];

  const stageOf = (demo) => demo.stage || DEFAULT_STAGE;

  const badStage = demos
    .filter((demo) => demo.stage !== undefined && !STAGE_ENUM.includes(demo.stage))
    .map((demo) => `${demo.slug}(stage=${demo.stage})`);
  if (badStage.length) {
    errors.push(
      `以下演示的 stage 不在 ${STAGE_ENUM.join(' / ')} 枚举内:\n${badStage.map((item) => `    - ${item}`).join('\n')}`,
    );
  } else {
    passes.push(`全部演示 stage 均为 ${STAGE_ENUM.join(' / ')} 之一`);
  }

  const missingTopic = demos
    .filter((demo) => typeof demo.topicSlug !== 'string' || !demo.topicSlug)
    .map((demo) => demo.slug);
  const unknownTopic = demos
    .filter((demo) => typeof demo.topicSlug === 'string' && demo.topicSlug && !topics.has(demo.topicSlug))
    .map((demo) => `${demo.slug}(topicSlug=${demo.topicSlug})`);
  if (missingTopic.length || unknownTopic.length) {
    const lines = [];
    if (missingTopic.length) {
      lines.push(`  缺少 topicSlug:\n${missingTopic.map((slug) => `    - ${slug}`).join('\n')}`);
    }
    if (unknownTopic.length) {
      lines.push(`  topicSlug 未在 topics.json 命中:\n${unknownTopic.map((item) => `    - ${item}`).join('\n')}`);
    }
    errors.push(`以下演示的章节连接键无效:\n${lines.join('\n')}`);
  } else {
    passes.push(`全部演示 topicSlug 均在 topics.json 命中（${topics.size} 个章节）`);
  }

  const stageConflict = demos
    .filter((demo) => topics.has(demo.topicSlug) && topics.get(demo.topicSlug).stage !== stageOf(demo))
    .map(
      (demo) =>
        `${demo.slug}(演示 ${stageOf(demo)} / 章节 ${demo.topicSlug} 为 ${topics.get(demo.topicSlug).stage})`,
    );
  if (stageConflict.length) {
    errors.push(
      `以下演示的 stage 与所属章节 stage 不一致:\n${stageConflict.map((item) => `    - ${item}`).join('\n')}`,
    );
  } else {
    passes.push('全部演示 stage 与所属章节 stage 一致');
  }

  const missingTitle = demos.filter((demo) => !demo.title).map((demo) => demo.slug);
  if (missingTitle.length) {
    errors.push(`以下演示缺少 title:\n${missingTitle.map((slug) => `    - ${slug}`).join('\n')}`);
  } else {
    passes.push(`全部 ${demos.length} 条条目都有 title`);
  }

  const stageMismatch = [];
  for (const demo of demos) {
    if (!demo.title) continue;
    const terms = STAGE_TERMS[stageOf(demo)];
    if (!terms) {
      stageMismatch.push(`${demo.slug}(未知学段 ${stageOf(demo)})`);
      continue;
    }
    if (!terms.some((term) => demo.title.includes(term))) {
      stageMismatch.push(`${demo.slug}(${stageOf(demo)})`);
    }
  }
  if (stageMismatch.length) {
    errors.push(
      `以下演示的 title 未含与 stage 匹配的学段词（初中: 初中/八年级/九年级/中考；高中: 高中/高一/高二/高三/高考）:\n${stageMismatch
        .map((item) => `    - ${item}`)
        .join('\n')}`,
    );
  } else {
    passes.push('全部 title 均含与 stage 匹配的学段词');
  }

  const genericHits = [];
  for (const demo of demos) {
    for (const keyword of demo.keywords || []) {
      if (GENERIC_KEYWORD_BLACKLIST.includes(keyword)) {
        genericHits.push(`${demo.slug}(${keyword})`);
      }
    }
  }
  if (genericHits.length) {
    errors.push(`以下关键词命中学科泛词黑名单:\n${genericHits.map((item) => `    - ${item}`).join('\n')}`);
  } else {
    passes.push(`全部 keywords 均未命中学科泛词黑名单（${GENERIC_KEYWORD_BLACKLIST.length} 个词）`);
  }

  const fewKeywords = demos
    .filter((demo) => (demo.keywords || []).length < MIN_KEYWORDS)
    .map((demo) => `${demo.slug}(${(demo.keywords || []).length} 条)`);
  if (fewKeywords.length) {
    errors.push(`以下演示 keywords 少于 ${MIN_KEYWORDS} 条:\n${fewKeywords.map((item) => `    - ${item}`).join('\n')}`);
  } else {
    passes.push(`全部演示 keywords 不少于 ${MIN_KEYWORDS} 条`);
  }

  const mainKeywords = new Map();
  for (const demo of demos) {
    const keyword = mainKeyword(demo.name);
    if (!mainKeywords.has(keyword)) mainKeywords.set(keyword, []);
    mainKeywords.get(keyword).push(demo.slug);
  }
  const mainConflicts = [...mainKeywords.entries()].filter(([, slugs]) => slugs.length > 1);
  if (mainConflicts.length) {
    errors.push(
      `以下主关键词被多个演示同时占用:\n${mainConflicts
        .map(([keyword, slugs]) => `    - ${keyword}: ${slugs.join(' / ')}`)
        .join('\n')}`,
    );
  } else {
    passes.push(`全部 ${mainKeywords.size} 个主关键词跨页唯一`);
  }

  const owners = new Map();
  for (const demo of demos) {
    for (const keyword of demo.keywords || []) {
      if (!owners.has(keyword)) owners.set(keyword, []);
      owners.get(keyword).push(demo.slug);
    }
  }
  const clusterConflicts = [];
  for (const [keyword, slugs] of owners) {
    if (slugs.length < 2) continue;
    let inAnyCluster = false;
    for (const cluster of KEYWORD_CLUSTERS) {
      const set = new Set(cluster.slugs);
      const inCluster = slugs.filter((slug) => set.has(slug));
      if (inCluster.length >= 2) {
        inAnyCluster = true;
        clusterConflicts.push(`${cluster.name}：${keyword}: ${inCluster.join(' / ')}`);
      }
    }
    if (!inAnyCluster) {
      warnings.push(`关键词「${keyword}」被 ${slugs.join(' / ')} 同时声明（跨簇重复，仅告警）`);
    }
  }
  if (clusterConflicts.length) {
    errors.push(
      `簇内出现关键词重复声明（每个词只应由一个页面承接）:\n${clusterConflicts
        .map((item) => `    - ${item}`)
        .join('\n')}`,
    );
  } else {
    passes.push(
      `关键词簇（${KEYWORD_CLUSTERS.map((cluster) => `${cluster.name} ${cluster.slugs.length} 个`).join('、')}）内均无重复`,
    );
  }

  const unowned = [];
  for (const [keyword, slug] of Object.entries(KEYWORD_OWNERS)) {
    const demo = demos.find((item) => item.slug === slug);
    if (!demo || !(demo.keywords || []).includes(keyword)) {
      unowned.push(`${keyword} 应由 ${slug} 声明`);
    }
  }
  if (unowned.length) {
    errors.push(`归属表中的关键词无人承接:\n${unowned.map((item) => `    - ${item}`).join('\n')}`);
  } else {
    passes.push(`归属表 ${Object.keys(KEYWORD_OWNERS).length} 个争议词均由指定页面承接`);
  }

  for (const cluster of KEYWORD_CLUSTERS) {
    const unknown = cluster.slugs.filter((slug) => !demos.some((demo) => demo.slug === slug));
    if (unknown.length) {
      errors.push(`${cluster.name}的 slug 列表中以下条目不存在于 demos.json: ${unknown.join(', ')}`);
    }
  }

  const descMisses = demos
    .filter((demo) => !demo.description.slice(0, DESCRIPTION_WINDOW).includes(mainKeyword(demo.name)))
    .map((demo) => `${demo.slug}(${demo.description.slice(0, 40)}…)`);
  if (descMisses.length) {
    errors.push(
      `以下演示的 description 前 ${DESCRIPTION_WINDOW} 字内不含主关键词:\n${descMisses
        .map((item) => `    - ${item}`)
        .join('\n')}`,
    );
  } else {
    passes.push(`全部演示 description 前 ${DESCRIPTION_WINDOW} 字内含主关键词`);
  }

  const exampleClusters = KEYWORD_CLUSTERS.flatMap((cluster) => cluster.slugs);
  const missingExample = exampleClusters.filter((slug) => {
    const content = getContent(slug);
    return !content || !content.example || !content.example.stem || !content.example.analysis;
  });
  if (missingExample.length) {
    errors.push(`以下演示缺少典型例题（example.stem 与 example.analysis 均必填）:\n${missingExample.map((slug) => `    - ${slug}`).join('\n')}`);
  } else {
    passes.push(`关键词簇 ${exampleClusters.length} 个演示均提供典型例题`);
  }

  return { passes, errors, warnings };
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

  // 分享图文件名由 Meta.tsx 的 og-<slug>.jpg 约定固定，缺一张就是一处 404。
  // 这里只做存在性门禁，生成仍交给 scripts/gen-og-image.js（需要浏览器，不放进 build）。
  const checkOgImages = () => {
    const slugs = [
      'dashboard',
      ...readDemos().map((demo) => demo.slug),
      ...deriveHubs().map((hub) => 'topic-' + hub.slug),
    ];
    const missing = slugs.filter(
      (slug) => !fs.existsSync(path.join(publicDir, 'og-' + slug + '.jpg')),
    );
    check(
      missing.length === 0,
      '全部 ' + slugs.length + ' 个页面的 og:image 分享图均已生成',
      '以下页面缺少分享图（运行 npm run og:image 补齐）:\n' +
        missing.map((slug) => '    - og-' + slug + '.jpg').join('\n'),
    );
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

  const checkDemoMetadata = () => {
    const result = auditDemoMetadata(readDemos());
    passes.push(...result.passes);
    errors.push(...result.errors);
    warnings.push(...result.warnings);
  };

  // 侧栏按「学段 → 学科 → 章节」分层，章节标签取裸标题（学段由第一层分组表达），
  // 因此同一学段同一学科下不允许出现同名章节，否则侧栏会出现两个无法区分的分组。
  const checkTopicLabels = () => {
    const fixtures = [
      {
        name: '同一学段同一学科出现同名章节',
        topics: [
          { slug: 'mechanics', title: '力学', stage: '初中', category: 'physics' },
          { slug: 'mechanics-extra', title: '力学', stage: '初中', category: 'physics' },
        ],
        expectConflicts: 1,
      },
      {
        name: '跨学段同名章节分属两个学段分组',
        topics: [
          { slug: 'mechanics', title: '力学', stage: '初中', category: 'physics' },
          { slug: 'mechanics-senior', title: '力学', stage: '高中', category: 'physics' },
        ],
        expectConflicts: 0,
      },
      {
        name: '同学段不同学科的同名章节',
        topics: [
          { slug: 'function', title: '图像', stage: '初中', category: 'math' },
          { slug: 'motion-graph', title: '图像', stage: '初中', category: 'physics' },
        ],
        expectConflicts: 0,
      },
    ];

    const failed = [];
    for (const fixture of fixtures) {
      const conflicts = findTopicLabelConflicts(fixture.topics);
      if (conflicts.length !== fixture.expectConflicts) {
        failed.push(
          `${fixture.name}: 期望 ${fixture.expectConflicts} 条冲突，实际 ${conflicts.length} 条`,
        );
      }
    }
    check(
      failed.length === 0,
      `章节标签冲突用例通过（${fixtures.length} 组输入）`,
      `章节标签冲突用例未通过:\n${failed.map((item) => `    - ${item}`).join('\n')}`,
    );

    const topics = readTopics();
    const conflicts = findTopicLabelConflicts(topics);
    check(
      conflicts.length === 0,
      `topics.json 中 ${topics.length} 个章节在同一学段同一学科下标题唯一`,
      `以下章节会让侧栏出现同名分组:\n${conflicts.map((item) => `    - ${item}`).join('\n')}`,
    );

    const allowedStages = new Set(['初中', '高中']);
    const badStages = topics.filter((topic) => !allowedStages.has(topic.stage));
    check(
      badStages.length === 0,
      'topics.json 的 stage 取值均落在侧栏第一层覆盖的学段内（初中 / 高中）',
      `以下章节的 stage 不在侧栏第一层覆盖范围内，会在侧栏被静默丢弃:\n${badStages
        .map((topic) => `    - ${topic.slug}: ${topic.stage}`)
        .join('\n')}`,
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
  checkDemoMetadata();
  checkTopicLabels();
  checkContentDepth();
  checkFaqJsonLd();
  checkOgImages();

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