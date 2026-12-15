import type { ComponentType } from 'react';
import demos from '@/lib/demos.json';
import { getDemoIcon } from '@/lib/demoIcons';
import { getDemoContent } from '@/lib/content';
import { MIN_HUB_MEMBERS, topicHubPath, topicMetaBySlug, topicTitleBySlug } from '@/lib/hubConfig';
import { categoryLabels, categoryLabel, siteName, siteUrl, stageOrder } from '@/lib/site';

export { categoryLabels, categoryLabel, siteName, siteUrl, stageOrder };

//declare the type of the demo
export type Demo = {
  name: string;
  slug: string;
  category: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  description: string;
  keywords: string[];
  topicSlug?: string;
  cluster?: string;
  title?: string;
  stage: string;
}

const Demos: Demo[] = demos.map((demo) => ({
  name: demo.name,
  slug: demo.slug,
  category: demo.category,
  path: demo.path,
  description: demo.description,
  keywords: demo.keywords,
  topicSlug: demo.topicSlug,
  cluster: (demo as { cluster?: string }).cluster,
  title: demo.title,
  stage: demo.stage,
  icon: getDemoIcon(demo.slug),
}));

export const getDemoBySlug = (slug: string): Demo => {
  const demo = Demos.find((item) => item.slug === slug);
  if (!demo) throw new Error(`demos.json 中缺少 slug 为 "${slug}" 的演示条目`);
  return demo;
};

const seoCache = new Map<string, ReturnType<typeof buildDemoSEOUncached>>();

function buildDemoSEOUncached(slug: string) {
  const demo = getDemoBySlug(slug);
  const subject = categoryLabel(demo.category);
  const topic = topicTitleBySlug(demo.topicSlug) ?? '';

  const brandSuffix = ` | ${siteName}`;
  const pageTitle = demo.title
    ? demo.title.includes(siteName)
      ? demo.title
      : `${demo.title}${brandSuffix}`
    : `${demo.stage}${subject}${topic}互动演示 - ${demo.name}${brandSuffix}`;

  // 面包屑中间层：只有该 topic 真的产出了 hub 页时才插入，避免指向不存在的路由
  const topicMeta = topicMetaBySlug(demo.topicSlug);
  const memberCount = topicMeta
    ? Demos.filter((item) => item.topicSlug === topicMeta.slug).length
    : 0;
  const hubCrumb =
    topicMeta && memberCount >= MIN_HUB_MEMBERS
      ? {
          '@type': 'ListItem',
          position: 2,
          name: `${topicMeta.stage}${subject}${topicMeta.title}`,
          item: `${siteUrl}${topicHubPath(topicMeta.slug)}`,
        }
      : null;

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: '首页',
      item: `${siteUrl}/`,
    },
    ...(hubCrumb ? [hubCrumb] : []),
    {
      '@type': 'ListItem',
      position: hubCrumb ? 3 : 2,
      name: demo.name,
      item: `${siteUrl}${demo.path}`,
    },
  ];

  const content = getDemoContent(slug);

  return {
    title: pageTitle,
    description: demo.description,
    keywords: [...demo.keywords, `${subject}学习`, `${subject}互动演示`].join(','),
    canonical: `${siteUrl}${demo.path}`,
    ogImage: `${siteUrl}/og-${demo.slug}.jpg`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
        {
          '@type': 'LearningResource',
          '@id': `${siteUrl}${demo.path}#resource`,
          name: demo.name,
          description: demo.description,
          url: `${siteUrl}${demo.path}`,
          learningResourceType: '互动演示',
          educationalLevel: demo.stage,
          inLanguage: 'zh-CN',
          isAccessibleForFree: true,
          keywords: demo.keywords.join(','),
          about: { '@type': 'Thing', name: topic ? `${subject}·${topic}` : subject },
          isPartOf: { '@id': `${siteUrl}/#website` },
          publisher: { '@id': `${siteUrl}/#organization` },
        },
        {
          '@type': 'FAQPage',
          '@id': `${siteUrl}${demo.path}#faq`,
          mainEntity: content.faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
      ],
    },
  };
}

export const buildDemoSEO = (slug: string) => {
  const cached = seoCache.get(slug);
  if (cached) return cached;
  const result = buildDemoSEOUncached(slug);
  seoCache.set(slug, result);
  return result;
};

export default Demos;