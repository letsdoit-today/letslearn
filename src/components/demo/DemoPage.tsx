import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { RevisitBar } from '@/components/demo/RevisitBar';
import { DemoContent } from '@/components/demo/DemoContent';
import { RelatedDemos } from '@/components/demo/RelatedDemos';
import { DemoSection } from '@/components/demo/DemoSection';
import {
  MobilePracticeStrip,
  PracticeHeaderCta,
  PracticePanel,
} from '@/components/demo/PracticeCard';
import { contentSlugs, getDemoContent } from '@/lib/content';
import { useEngagementEvents } from '@/hooks/useEngagementEvents';
import { getHubByTopicSlug } from '@/lib/hubs';
import { getRelatedDemos } from '@/lib/relatedDemos';
import { getPaperIndexEntry, type PaperIndexEntry } from '@/lib/questions';
import Demos from '@/lib/Meta';
import { cn } from '@/lib/utils';

// 只对已写好正文的演示渲染正文区块，避免任何遗漏 slug 直接把页面打挂
const CONTENT_SLUGS = new Set(contentSlugs());

// 侧栏由各演示自行渲染，用 context 把练习卡注入到侧栏顶部，
// 这样 31 个演示文件都不需要为练习入口改动。
const PracticeContext = createContext<PaperIndexEntry | null>(null);

declare global {
  interface Window {
    __PRERENDER_READY__?: boolean;
  }
}

export function SimulationCanvas({
  svgRef,
  viewBox,
  children,
}: {
  svgRef?: RefObject<SVGSVGElement>;
  viewBox?: string;
  children?: ReactNode;
}) {
  return (
    <div data-demo-canvas className="flex-1 relative border rounded-lg overflow-hidden bg-slate-50">
      {svgRef ? (
        <svg ref={svgRef} viewBox={viewBox} className="w-full h-auto max-h-[calc(100vh_-_12rem)]" />
      ) : null}
      {children}
    </div>
  );
}

export function DemoSidebar({ children }: { children: ReactNode }) {
  const paper = useContext(PracticeContext);
  return (
    <div data-demo-sidebar className="w-full xl:w-80 space-y-6">
      {paper ? (
        <div data-demo-below>
          <PracticePanel paper={paper} variant="sidebar" />
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function DemoPage({
  title,
  description,
  principles,
  reference,
  extra,
  children,
}: {
  title: string;
  description: string;
  principles?: ReactNode;
  reference?: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    window.__PRERENDER_READY__ = true;
  }, []);

  useEngagementEvents();

  // 路由即 slug（demos.json 保证 path 与 slug 一致），因此正文与内链无需逐页传参
  const { pathname } = useLocation();
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  const hasContent = CONTENT_SLUGS.has(slug);
  const content = hasContent ? getDemoContent(slug) : null;

  const current = Demos.find((demo) => demo.slug === slug);
  const hub = getHubByTopicSlug(current?.topicSlug);
  const related = getRelatedDemos(slug);
  const paper = getPaperIndexEntry(slug);

  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descriptionClamped, setDescriptionClamped] = useState(false);

  useEffect(() => {
    if (descriptionExpanded) return;
    const el = descriptionRef.current;
    if (!el) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      setDescriptionClamped(el.scrollHeight - el.clientHeight > 1);
    };
    measure();
    window.addEventListener('resize', measure);
    void document.fonts?.ready.then(measure);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', measure);
    };
  }, [descriptionExpanded, description]);

  return (
    <PracticeContext.Provider value={paper}>
      <div className="container mx-auto -mt-2 px-2 pb-4 sm:-mt-3 sm:px-4 sm:pb-6">
        <Card>
          <CardHeader className="flex flex-col gap-1 p-3 pb-1 sm:px-4 sm:py-1 xl:flex-row xl:items-baseline xl:gap-3 xl:space-y-0">
            <h1 className="text-xl font-semibold leading-tight tracking-tight xl:shrink-0 xl:whitespace-nowrap xl:leading-none">
              {title}
            </h1>
            {current ? (
              <span
                data-demo-stage
                className="shrink-0 self-start rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary xl:self-center"
              >
                {current.stage}
              </span>
            ) : null}
            <CardDescription
              ref={descriptionRef}
              id="demo-description"
              className={cn(
                'text-xs leading-4 sm:text-sm sm:leading-[1.3] xl:min-w-0 xl:flex-1',
                descriptionExpanded ? 'line-clamp-none' : 'line-clamp-2',
              )}
            >
              {description}
            </CardDescription>
            <div className="flex shrink-0 items-center gap-2 self-start xl:self-auto">
              {descriptionClamped ? (
                <button
                  type="button"
                  aria-expanded={descriptionExpanded}
                  aria-controls="demo-description"
                  onClick={() => setDescriptionExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-0.5 rounded-full border border-border bg-background px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {descriptionExpanded ? '收起' : '展开'}
                  {descriptionExpanded ? (
                    <ChevronUp className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              ) : null}
              {paper ? <PracticeHeaderCta paper={paper} /> : null}
              {principles ? (
                <a
                  href="#principles"
                  className="inline-flex items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  原理讲解
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div data-demo-row className="flex flex-col xl:flex-row gap-6">
              {paper ? (
                <div data-demo-below className="xl:hidden">
                  <MobilePracticeStrip paper={paper} />
                </div>
              ) : null}
              {children}
            </div>
            <div data-demo-below className="space-y-6">
              {principles ? (
                <DemoSection
                  id="principles"
                  title="原理讲解"
                  bodyClassName="grid gap-3 sm:grid-cols-2"
                >
                  {principles}
                </DemoSection>
              ) : null}
              {paper ? (
                <DemoSection
                  title="本知识点练习"
                  description="按知识点自动成卷：在线作答可展开答案与解析，打印版已留出书写空白"
                >
                  <PracticePanel paper={paper} />
                </DemoSection>
              ) : null}
              {extra ? (
                <div data-demo-extra className="border-t border-border pt-5">
                  {extra}
                </div>
              ) : null}
              {hasContent ? (
                <DemoSection title={`${title}：知识点讲解`}>
                  <DemoContent slug={slug} />
                </DemoSection>
              ) : null}
              {content && content.misconceptions.length > 0 ? (
                <DemoSection title="常见误区">
                  <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
                    {content.misconceptions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </DemoSection>
              ) : null}
              {content && content.faq.length > 0 ? (
                <DemoSection title="常见问题">
                  <div className="space-y-3">
                    {content.faq.map((item) => (
                      <div key={item.question} className="space-y-1">
                        <h3 className="text-sm font-semibold">{item.question}</h3>
                        <p className="text-sm leading-6 text-muted-foreground">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                </DemoSection>
              ) : null}
              {related.length > 0 ? (
                <DemoSection
                  title="相关演示"
                  action={
                    hub ? (
                      <Link
                        to={hub.path}
                        className="text-xs font-medium text-primary transition-colors hover:underline"
                      >
                        查看{hub.stage}
                        {hub.categoryLabel}「{hub.topic}」全部 {hub.members.length} 个演示
                      </Link>
                    ) : null
                  }
                >
                  <RelatedDemos demos={related} />
                </DemoSection>
              ) : null}
              {reference ? (
                <div className="border-t border-border pt-4 text-xs text-muted-foreground">
                  {reference}
                </div>
              ) : null}
              <RevisitBar />
            </div>
          </CardContent>
        </Card>
      </div>
    </PracticeContext.Provider>
  );
}