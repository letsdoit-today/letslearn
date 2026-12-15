import fs from 'fs';
import path from 'path';

import { rootDir, SITE_URL, readDemos, resolveDemoSources } from '../demo-sources.js';

// 章节 hub 的最小成员数：少于该数量的 topic 不产出页面，也不进入 sitemap。
// 该常量与 src/lib/hubConfig.ts 保持一致，两侧都只读同一份 topics.json。
export const MIN_HUB_MEMBERS = 3;

export const topicsPath = path.join(rootDir, 'src', 'lib', 'topics.json');

export function readTopics() {
  const topics = JSON.parse(fs.readFileSync(topicsPath, 'utf-8'));
  if (!Array.isArray(topics) || topics.length === 0) {
    throw new Error('topics.json 为空或格式不正确，应为一个非空数组');
  }
  for (const topic of topics) {
    if (!topic || typeof topic.slug !== 'string' || typeof topic.title !== 'string') {
      throw new Error(`topics.json 中存在缺少 slug/title 的条目: ${JSON.stringify(topic)}`);
    }
  }
  return topics;
}

// hub 路由集合由 topics.json + demos.json 派生：成员清单不在此处维护
export function deriveHubs() {
  const topics = readTopics();
  const demos = readDemos();
  return topics
    .map((topic) => ({
      slug: topic.slug,
      title: topic.title,
      stage: topic.stage,
      category: topic.category,
      members: demos.filter((demo) => demo.topicSlug === topic.slug),
    }))
    .filter((hub) => hub.members.length >= MIN_HUB_MEMBERS);
}

export function hubUrl(slug) {
  return `${SITE_URL}/topic/${slug}/`;
}

// 侧栏与首页的章节展示名：学段已由侧栏第一层分组表达，章节标签只取裸标题（见 src/lib/hubConfig.ts）。
// 因此同一学段同一学科下不允许出现同名章节，否则侧栏会出现两个无法区分的分组。
export function findTopicLabelConflicts(topics = readTopics()) {
  const seen = new Map();
  const conflicts = [];
  for (const topic of topics) {
    const key = `${topic.stage}:${topic.category}`;
    const titles = seen.get(key) ?? [];
    if (titles.includes(topic.title)) {
      conflicts.push(`${key} 下重复的章节标题「${topic.title}」（${topic.slug}）`);
    } else {
      titles.push(topic.title);
      seen.set(key, titles);
    }
  }
  return conflicts;
}

// hub 页的 lastmod 取「章节配置 + 页面组件 + 全部成员源文件」的最近提交时间
export function hubSourcePaths(hub, sources = resolveDemoSources()) {
  const paths = ['src/lib/topics.json', 'src/lib/hubConfig.ts', 'src/lib/hubs.ts', 'src/components/TopicHub.tsx'];
  for (const member of hub.members) {
    const source = sources.get(member.slug);
    if (source) paths.push(source);
  }
  return paths;
}