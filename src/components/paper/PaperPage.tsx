import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FileDown, Printer } from 'lucide-react';
import { useSEO } from '@/hooks/useSEO';
import { getPaper, paperIndex, paperPdfUrl } from '@/lib/questions';
import { siteName, siteUrl } from '@/lib/site';
import { PaperView } from './PaperView';

declare global {
  interface Window {
    __PRERENDER_READY__?: boolean;
  }
}

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export function PaperPage() {
  const { slug = '' } = useParams();
  const paper = getPaper(slug);
  const entry = paperIndex.papers.find((item) => item.slug === slug);

  useEffect(() => {
    window.__PRERENDER_READY__ = true;
  }, []);

  useSEO(
    paper && entry
      ? {
          title: `${paper.name}专题练习 - 在线练习与打印下载 | ${siteName}`,
          description: stripHtml(paper.introHtml).slice(0, 150),
          keywords: [paper.name, `${paper.name}练习题`, `${paper.name}专题训练`, `${paper.topic}练习`].join(
            ','
          ),
          canonical: `${siteUrl}${entry.path}`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'LearningResource',
            name: `${paper.name}专题练习`,
            description: stripHtml(paper.introHtml).slice(0, 200),
            url: `${siteUrl}${entry.path}`,
            learningResourceType: '练习题',
            educationalLevel: '初中 / 高中',
            inLanguage: 'zh-CN',
            isAccessibleForFree: true,
            isPartOf: { '@id': `${siteUrl}/#website` },
          },
        }
      : {
          title: `试卷未找到 | ${siteName}`,
          description: '该知识点的练习卷暂未生成。',
          canonical: `${siteUrl}/`,
        }
  );

  if (!paper || !entry) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <h1 className="text-xl font-semibold">试卷未找到</h1>
        <p className="text-sm text-muted-foreground">
          该知识点还没有可用的练习卷，可能题目尚未达到成卷要求。
        </p>
        <Link to="/" className="text-sm font-medium text-primary hover:underline">
          返回首页
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <nav aria-label="breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/" className="hover:text-primary hover:underline">
          首页
        </Link>
        <span className="mx-1.5">/</span>
        <Link to={`/${slug}/`} className="hover:text-primary hover:underline">
          {paper.name}
        </Link>
        <span className="mx-1.5">/</span>
        <span>专题练习</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <div>
          <h1 className="text-lg font-semibold">{paper.name} · 专题练习</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            共 {entry.count} 题 · 支持在线作答与打印下载
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/papers/${slug}/print/`}
            className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            打印视图
          </Link>
          <a
            href={paperPdfUrl(slug)}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            下载 PDF
          </a>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4 sm:p-6">
        <PaperView paper={paper} mode="web" />
      </div>
    </div>
  );
}