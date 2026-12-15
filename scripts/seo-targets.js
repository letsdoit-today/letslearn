import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { load as loadYaml } from 'js-yaml';

import {
  rootDir,
  HOME_PATHS,
  SITE_URL,
  readDemos,
  resolveDemoSources,
  demoUrl,
  homeUrl,
} from './demo-sources.js';
import { deriveHubs, hubUrl } from './lib/hubs.js';
import { collectPapers } from './lib/questions.js';

const ZERO_SHA = /^0{40}$/;
const DEMOS_JSON = 'src/lib/demos.json';
const SEO_SOURCE = 'src/lib/Meta.tsx';
const TOPICS_JSON = 'src/lib/topics.json';
const HUB_SOURCES = ['src/lib/hubConfig.ts', 'src/lib/hubs.ts', 'src/components/TopicHub.tsx'];
const DEMO_SOURCE_RE = /^src\/demos\/[^/]+\.tsx$/;
const QUESTION_FILE_RE = /^src\/questions\/([^/]+)\/[^/]+\.md$/;
const PAPER_SOURCE = 'src/components/paper';

export const paperUrl = (slug) => `${SITE_URL}/papers/${slug}/`;

// 这些字段参与 title / description / keywords / canonical / 学段派生，任一变化都算内容变化
const SEO_FIELDS = ['name', 'description', 'keywords', 'topicSlug', 'stage', 'title', 'path'];

function gitResult(args) {
  try {
    const out = execFileSync('git', args, {
      cwd: rootDir,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return { ok: true, out };
  } catch {
    return { ok: false, out: '' };
  }
}

function snapshot(demo) {
  return SEO_FIELDS.map((field) => JSON.stringify(demo[field] ?? null)).join('|');
}

function fullTargets(reason, firstPush = false) {
  return { full: true, firstPush, homepage: true, added: [], changed: [], paperSlugs: [], reason };
}

// 题目文件变化会影响所在知识点以及该题 demos 声明的其他知识点，
// 这些 slug 的试卷页与 PDF 都需要重新推送；文件被删除时只能按目录名兜底。
function readQuestionDemos(file) {
  const absolute = path.join(rootDir, file);
  if (!fs.existsSync(absolute)) return [];
  const source = fs.readFileSync(absolute, 'utf-8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatter) return [];
  try {
    const meta = loadYaml(frontmatter[1]) || {};
    return Array.isArray(meta.demos) ? meta.demos.map((item) => String(item).trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function affectedPaperSlugs(files) {
  const slugs = new Set();
  for (const file of files) {
    const matched = file.match(QUESTION_FILE_RE);
    if (!matched) continue;
    slugs.add(matched[1]);
    for (const slug of readQuestionDemos(file)) slugs.add(slug);
  }
  return [...slugs];
}

function existingPaperSlugs() {
  try {
    return collectPapers().papers.map((paper) => paper.slug);
  } catch {
    return [];
  }
}

export function computeTargets({ before, head = 'HEAD' } = {}) {
  if (!before || ZERO_SHA.test(before)) {
    return fullTargets('起始提交为空或为全零 SHA', true);
  }
  if (!gitResult(['cat-file', '-e', `${before}^{commit}`]).ok) {
    return fullTargets(`起始提交 ${before} 不存在`);
  }

  const diff = gitResult(['diff', '--name-only', `${before}..${head}`]);
  if (!diff.ok) {
    return fullTargets(`git diff ${before}..${head} 失败`);
  }
  const files = diff.out.split(/\r?\n/).filter(Boolean);

  if (files.includes(SEO_SOURCE)) {
    return fullTargets(`${SEO_SOURCE} 变更，站点级 SEO 派生源变化`);
  }

  if (files.some((file) => file.startsWith(`${PAPER_SOURCE}/`) || file === 'src/lib/questions.ts')) {
    return fullTargets('试卷页 SEO 派生逻辑变更，试卷 URL 集合或标题可能变化');
  }

  if (files.includes(TOPICS_JSON) || files.some((file) => HUB_SOURCES.includes(file))) {
    return fullTargets('章节配置或 hub 页组件变更，hub 路由集合可能变化');
  }

  const oldJson = gitResult(['show', `${before}:${DEMOS_JSON}`]);
  if (!oldJson.ok) {
    return fullTargets(`无法读取 ${before} 版本的 ${DEMOS_JSON}`);
  }
  let oldDemos;
  try {
    oldDemos = JSON.parse(oldJson.out);
  } catch {
    return fullTargets(`${before} 版本的 ${DEMOS_JSON} 无法解析`);
  }

  const demos = readDemos();
  const sources = resolveDemoSources();
  const byFile = new Map([...sources].map(([slug, file]) => [file, slug]));

  const oldBySlug = new Map(oldDemos.map((demo) => [demo.slug, demo]));
  const added = [];
  const changed = [];
  for (const demo of demos) {
    const old = oldBySlug.get(demo.slug);
    if (!old) {
      added.push(demo.slug);
    } else if (snapshot(old) !== snapshot(demo)) {
      changed.push(demo.slug);
    }
  }

  for (const file of files) {
    if (!DEMO_SOURCE_RE.test(file)) continue;
    const slug = byFile.get(file);
    if (slug && !added.includes(slug) && !changed.includes(slug)) {
      changed.push(slug);
    }
  }

  const paperSlugs = affectedPaperSlugs(files);

  return {
    full: false,
    homepage: files.some((file) => HOME_PATHS.includes(file)),
    added,
    changed,
    paperSlugs,
    reason: null,
  };
}

export function allUrls() {
  const hubs = deriveHubs();
  return [
    homeUrl(),
    ...readDemos().map((demo) => demoUrl(demo.slug)),
    ...hubs.map((hub) => hubUrl(hub.slug)),
    ...existingPaperSlugs().map(paperUrl),
  ];
}

// 成员页内容变化时，其所属章节 hub 的成员摘要也同步变化，因此一并推送
function hubUrlsForSlugs(slugs) {
  const hubs = deriveHubs();
  const urls = [];
  for (const hub of hubs) {
    if (hub.members.some((member) => slugs.includes(member.slug))) urls.push(hubUrl(hub.slug));
  }
  return urls;
}

// 试卷集合由题目归属派生，只有当前真实存在的试卷才值得推送
function paperUrlsForSlugs(slugs) {
  const existing = new Set(existingPaperSlugs());
  return slugs.filter((slug) => existing.has(slug)).map(paperUrl);
}

// IndexNow 用：首页 + 新增 + 变更（含受影响的 hub 与试卷）；全量模式直接返回全部
export function urlsForTargets(targets) {
  if (targets.full) return allUrls();
  const urls = [];
  if (targets.homepage) urls.push(homeUrl());
  const demos = [...targets.added, ...targets.changed];
  for (const slug of demos) urls.push(demoUrl(slug));
  urls.push(...hubUrlsForSlugs(demos));
  urls.push(...paperUrlsForSlugs([...demos, ...targets.paperSlugs]));
  return urls;
}

// 百度用：首页与新增页优先，内容变更页放到第二批
export function groupTargets(targets) {
  if (targets.full) {
    const urls = allUrls();
    return { primary: urls, secondary: [] };
  }
  const primary = [];
  if (targets.homepage) primary.push(homeUrl());
  for (const slug of targets.added) primary.push(demoUrl(slug));
  const secondary = [
    ...targets.changed.map(demoUrl),
    ...hubUrlsForSlugs([...targets.added, ...targets.changed]),
    ...paperUrlsForSlugs([...targets.added, ...targets.changed, ...targets.paperSlugs]),
  ];
  return { primary, secondary };
}