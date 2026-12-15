import Demos, { categoryLabel, siteName, type Demo } from '@/lib/Meta';
import { MIN_HUB_MEMBERS, topicMetas, topicHubPath, type TopicMeta } from '@/lib/hubConfig';

export type TopicHub = {
  slug: string;
  topic: string;
  stage: string;
  category: string;
  categoryLabel: string;
  path: string;
  intro: string;
  introParagraphs: string[];
  members: Demo[];
  pageTitle: string;
  description: string;
};

const buildHub = (topic: TopicMeta): TopicHub => {
  const members = Demos.filter((demo) => demo.topicSlug === topic.slug);
  const label = categoryLabel(topic.category);
  const names = members.map((demo) => demo.name);

  return {
    slug: topic.slug,
    topic: topic.title,
    stage: topic.stage,
    category: topic.category,
    categoryLabel: label,
    path: topicHubPath(topic.slug),
    intro: topic.intro,
    introParagraphs: topic.intro.split('\n\n').filter(Boolean),
    members,
    pageTitle: `${topic.stage}${label}${topic.title}互动演示：${names
      .slice(0, 3)
      .join('、')}等 ${members.length} 个演示 | ${siteName}`,
    description: `${topic.stage}${label}「${topic.title}」章节共收录 ${members.length} 个互动演示：${names
      .slice(0, 4)
      .join('、')}。每个演示都支持参数调节与实时数据联动，可配合章节讲解理解核心概念。`,
  };
};

// hub 路由集合与成员清单全部由 topics.json + demos.json 派生，不维护第二份清单
export const hubs: TopicHub[] = topicMetas
  .map(buildHub)
  .filter((hub) => hub.members.length >= MIN_HUB_MEMBERS);

export const getHubBySlug = (slug: string): TopicHub | undefined =>
  hubs.find((hub) => hub.slug === slug);

export const getHubByTopicSlug = (topicSlug: string | undefined): TopicHub | undefined => {
  if (!topicSlug) return undefined;
  return hubs.find((hub) => hub.slug === topicSlug);
};

export const hubPaths = (): string[] => hubs.map((hub) => hub.path);