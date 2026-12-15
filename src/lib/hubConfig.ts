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

export const topicMetaBySlug = (slug: string | undefined): TopicMeta | undefined =>
  slug ? topicMetas.find((item) => item.slug === slug) : undefined;

export const topicTitleBySlug = (slug: string | undefined): string | undefined =>
  topicMetaBySlug(slug)?.title;

// 章节标签只取裸标题：侧栏已以「学段 → 学科 → 章节」分层，学段由第一层分组表达，
// 再拼「初中力学」这类前缀就是重复编码。同名章节因此只能落在不同学段分组里。
export const topicHubPath = (slug: string): string => `/topic/${slug}/`;