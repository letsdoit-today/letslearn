import topics from '@/lib/topics.json';

export type TopicMeta = {
  slug: string;
  title: string;
  stage: string;
  category: string;
  intro: string;
};

// 章节页的最小成员数：少于该数量的 topic 不足以构成章节入口
export const MIN_HUB_MEMBERS = 3;

export const topicMetas: TopicMeta[] = topics;

export const topicMetaByTitle = (topic: string | undefined): TopicMeta | undefined =>
  topic ? topicMetas.find((item) => item.title === topic) : undefined;

export const topicHubPath = (slug: string): string => `/topic/${slug}/`;