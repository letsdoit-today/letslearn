import Demos, { type Demo } from '@/lib/Meta';

const bySlug = new Map(Demos.map((demo) => [demo.slug, demo]));

// 相关演示：同簇 > 同学段同章节 > 同学段同学科 > 同章节跨学段 > 同学科跨学段。
// 簇（cluster）表达「同一题型的不同问法」，优先互链能把它们串成一条路径；
// 簇成员不足时再按章节/学科回落，保证任何页面都能凑满 count 条。
// 每段内部沿用 demos.json 的原始顺序（稳定排序），保证同一 slug 每次渲染结果一致，且永远排除自身。
// 之所以不把「同学段」做成硬过滤：高中章节成员少（如 mechanics-senior 仅 3 个），
// 硬过滤会让高中页凑不满 3 条推荐，出现空位。
export const getRelatedDemos = (slug: string, count = 3): Demo[] => {
  const current = bySlug.get(slug);
  if (!current) return [];

  const others = Demos.filter((demo) => demo.slug !== slug);
  const sameCluster = (demo: Demo) => Boolean(current.cluster) && demo.cluster === current.cluster;
  const sameTopic = (demo: Demo) => Boolean(current.topicSlug) && demo.topicSlug === current.topicSlug;
  const sameCategory = (demo: Demo) => demo.category === current.category;
  const sameStage = (demo: Demo) => demo.stage === current.stage;

  const tiers: Demo[][] = [
    others.filter((demo) => sameCluster(demo)),
    others.filter((demo) => !sameCluster(demo) && sameStage(demo) && sameTopic(demo)),
    others.filter((demo) => !sameCluster(demo) && sameStage(demo) && !sameTopic(demo) && sameCategory(demo)),
    others.filter((demo) => !sameCluster(demo) && !sameStage(demo) && sameTopic(demo)),
    others.filter((demo) => !sameCluster(demo) && !sameStage(demo) && !sameTopic(demo) && sameCategory(demo)),
  ];

  return tiers.flat().slice(0, count);
};