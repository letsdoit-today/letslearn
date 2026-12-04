import Demos, { type Demo } from '@/lib/Meta';

const bySlug = new Map(Demos.map((demo) => [demo.slug, demo]));

// 相关演示：同 topic 优先，数量不足时用同 category 补齐；顺序沿用 demos.json 的原始顺序，
// 保证同一 slug 每次渲染结果一致（稳定排序），且永远排除自身。
export const getRelatedDemos = (slug: string, count = 3): Demo[] => {
  const current = bySlug.get(slug);
  if (!current) return [];

  const sameTopic = Demos.filter(
    (demo) => demo.slug !== slug && demo.topic && demo.topic === current.topic,
  );
  const sameCategory = Demos.filter(
    (demo) => demo.slug !== slug && demo.category === current.category && demo.topic !== current.topic,
  );

  return [...sameTopic, ...sameCategory].slice(0, count);
};