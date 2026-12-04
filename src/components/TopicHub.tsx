import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useSEO } from '@/hooks/useSEO';
import { siteName, siteUrl } from '@/lib/site';
import type { TopicHub as TopicHubData } from '@/lib/hubs';

export function TopicHub({ hub }: { hub: TopicHubData }) {
  useEffect(() => {
    window.__PRERENDER_READY__ = true;
  }, []);

  useSEO({
    title: hub.pageTitle,
    description: hub.description,
    keywords: [
      `${hub.stage}${hub.categoryLabel}${hub.topic}`,
      `${hub.topic}知识点`,
      `${hub.topic}互动演示`,
      `${hub.categoryLabel}演示`,
      ...hub.members.map((demo) => demo.name),
    ].join(','),
    canonical: `${siteUrl}${hub.path}`,
    ogImage: `${siteUrl}/og-topic-${hub.slug}.jpg`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: '首页',
              item: `${siteUrl}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: `${hub.stage}${hub.categoryLabel}${hub.topic}`,
              item: `${siteUrl}${hub.path}`,
            },
          ],
        },
        {
          '@type': 'CollectionPage',
          '@id': `${siteUrl}${hub.path}#collection`,
          name: `${hub.stage}${hub.categoryLabel}${hub.topic}互动演示`,
          description: hub.description,
          url: `${siteUrl}${hub.path}`,
          inLanguage: 'zh-CN',
          isPartOf: { '@id': `${siteUrl}/#website` },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: hub.members.length,
            itemListElement: hub.members.map((demo, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: demo.name,
              url: `${siteUrl}${demo.path}`,
            })),
          },
        },
      ],
    },
  });

  return (
    <div className="container mx-auto max-w-5xl px-3 sm:px-8" data-page-container>
      <nav aria-label="breadcrumb" className="mb-3 text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          首页
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">
          {hub.stage}
          {hub.categoryLabel}
          {hub.topic}
        </span>
      </nav>

      <h1 className="mb-2 text-3xl font-bold tracking-tight">
        {hub.stage}
        {hub.categoryLabel}
        {hub.topic}互动演示
      </h1>
      <p className="text-sm text-muted-foreground">
        本章节收录 {hub.members.length} 个互动演示，覆盖{hub.topic}的核心考点，可逐个打开对照学习。
      </p>

      <section data-hub-intro className="mt-6 space-y-3 text-sm leading-7 text-muted-foreground">
        {hub.introParagraphs.map((paragraph, index) => (
          <p key={`intro-${index}`}>{paragraph}</p>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-xl font-semibold tracking-tight">本章节演示</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {hub.members.map((demo) => (
            <Card key={demo.path} className="transition-shadow hover:shadow-lg">
              <CardHeader className="pb-3">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <demo.icon className="h-6 w-6" />
                </div>
                <CardTitle>{demo.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4 min-h-[40px]">{demo.description}</CardDescription>
                <Link to={demo.path}>
                  <Button className="group w-full">
                    开始演示
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <p className="mt-8 text-xs text-muted-foreground">
        更多章节入口见
        <Link to="/" className="text-primary underline-offset-4 hover:underline">
          {siteName}首页
        </Link>
        ，每个演示页都提供知识点讲解与常见问题。
      </p>
    </div>
  );
}