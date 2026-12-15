import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useSEO } from '@/hooks/useSEO';
import Demos, { categoryLabels, siteName, siteUrl, stageOrder } from '@/lib/Meta';
import { hubs } from '@/lib/hubs';

const stageSections = <T extends { stage: string }>(items: T[]) =>
  stageOrder.map((stage) => ({
    stage,
    items: items.filter((item) => item.stage === stage),
  })).filter((section) => section.items.length > 0);

const Dashboard: React.FC = () => {
  const itemList = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: '理科互动演示列表',
      itemListElement: Demos.map((demo, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: demo.name,
        description: demo.description,
        url: `${siteUrl}${demo.path}`,
      })),
    }),
    [],
  );

  const demoKeywords = useMemo(
    () => Array.from(new Set(Demos.flatMap((demo) => demo.keywords))).slice(0, 16),
    [],
  );

  useSEO({
    title: `${siteName} - 数学·物理·化学·生物互动演示`,
    description:
      '面向小学、初中、高中的理科互动演示平台，覆盖数学、物理、化学、生物四科。二次函数图像与参数、斜面摩擦与受力分析、光的折射、凸透镜成像规律、凹透镜成像规律、杠杆力矩、单摆简谐振动、电磁感应、溶解度曲线、孟德尔遗传、光合作用与呼吸作用等演示均支持参数调节与实时数据联动，帮助直观理解抽象概念。',
    keywords: `理科学习,数学演示,物理实验,化学演示,生物演示,凸透镜成像规律,凹透镜成像规律,互动教学,初中理科,${demoKeywords.join(',')}`,
    canonical: `${siteUrl}/`,
    ogImage: `${siteUrl}/og-dashboard.jpg`,
    jsonLd: itemList,
  });

  useEffect(() => {
    window.__PRERENDER_READY__ = true;
  }, []);

  const categoryCount = useMemo(() => {
    const counts = new Map<string, number>();
    Demos.forEach((demo) => {
      counts.set(demo.category, (counts.get(demo.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([category, count]) => ({
      label: categoryLabels[category] ?? category,
      count,
    }));
  }, []);

  return (
    <div className="container mx-auto max-w-5xl px-3 sm:px-8" data-page-container>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">理科演示平台</h1>
        <p className="text-muted-foreground">
          探索交互式数学、物理、化学与生物演示。
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {categoryCount.map((item) => `${item.label} ${item.count} 个`).join(' · ')}
        </p>
      </div>

      {hubs.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold tracking-tight">章节入口</h2>
          <div className="space-y-6">
            {stageSections(hubs).map((section) => (
              <div key={section.stage}>
                <h3 className="mb-2 text-sm font-semibold text-muted-foreground">
                  {section.stage}
                  <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                    {section.items.length} 个章节
                  </span>
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {section.items.map((hub) => (
                    <Link
                      key={hub.slug}
                      to={hub.path}
                      className="group rounded-lg border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/40"
                    >
                      <div className="text-sm font-medium transition-colors group-hover:text-primary">
                        {hub.stage}
                        {hub.categoryLabel}
                        {hub.topic}
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {hub.members.length} 个互动演示
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="space-y-8">
        {stageSections(Demos).map((section) => (
          <section key={section.stage}>
            <h2 className="mb-3 text-lg font-semibold tracking-tight">
              {section.stage}
              <span className="ml-2 text-xs font-normal text-muted-foreground/70">
                {section.items.length} 个演示
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {section.items.map((demo) => (
                <Card key={demo.path} className="hover:shadow-lg transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-3">
                      <demo.icon className="w-6 h-6" />
                    </div>
                    <CardTitle>{demo.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="mb-4 min-h-[40px]">
                      {demo.description}
                    </CardDescription>
                    <Link to={demo.path}>
                      <Button className="w-full group">
                        开始演示
                        <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;