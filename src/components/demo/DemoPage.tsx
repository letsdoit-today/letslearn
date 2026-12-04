import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { RevisitBar } from '@/components/demo/RevisitBar';
import { DemoContent } from '@/components/demo/DemoContent';
import { RelatedDemos } from '@/components/demo/RelatedDemos';
import { contentSlugs } from '@/lib/content';
import { useEngagementEvents } from '@/hooks/useEngagementEvents';
import { cn } from '@/lib/utils';

// 只对已写好正文的演示渲染正文区块，避免任何遗漏 slug 直接把页面打挂
const CONTENT_SLUGS = new Set(contentSlugs());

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
  return <div data-demo-sidebar className="w-full xl:w-80 space-y-6">{children}</div>;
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
    <div className="container mx-auto -mt-2 px-2 pb-4 sm:-mt-3 sm:px-4 sm:pb-6">
      <Card>
        <CardHeader className="flex flex-col gap-1 p-3 pb-1 sm:px-4 sm:py-1 xl:flex-row xl:items-baseline xl:gap-3 xl:space-y-0">
          <h1 className="text-xl font-semibold leading-tight tracking-tight xl:shrink-0 xl:whitespace-nowrap xl:leading-none">
            {title}
          </h1>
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
          <div data-demo-row className="flex flex-col xl:flex-row gap-6">{children}</div>
          <div data-demo-below className="space-y-4">
            {principles ? (
              <div id="principles" className="grid gap-3 sm:grid-cols-2 scroll-mt-16">
                {principles}
              </div>
            ) : null}
            {reference ? (
              <div className="text-xs text-muted-foreground">{reference}</div>
            ) : null}
            {extra ? <div>{extra}</div> : null}
            {hasContent ? <DemoContent slug={slug} heading={`${title}：知识点讲解`} /> : null}
            {hasContent ? <RelatedDemos slug={slug} /> : null}
            <RevisitBar />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}