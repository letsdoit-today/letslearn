import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getPaper, paperIndex, paperPdfUrl } from '@/lib/questions';
import { PaperView } from './PaperView';

declare global {
  interface Window {
    __PRERENDER_READY__?: boolean;
  }
}

export function PaperPrintPage() {
  const { slug = '' } = useParams();
  const paper = getPaper(slug);
  const entry = paperIndex.papers.find((item) => item.slug === slug);

  useEffect(() => {
    window.__PRERENDER_READY__ = true;
  }, []);

  useEffect(() => {
    if (entry) document.title = `${entry.name}专题练习（打印版）`;
  }, [entry]);

  if (!paper) {
    return <div className="p-6 text-sm">试卷未找到：{slug}</div>;
  }

  return (
    <div className="paper-print-root">
      <div className="print-toolbar no-print">
        <span className="text-sm font-medium">{paper.name} · 打印视图</span>
        <span className="flex items-center gap-2">
          <a
            href={paperPdfUrl(slug)}
            className="rounded-md border px-3 py-1.5 text-sm font-medium"
          >
            下载 PDF
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          >
            打印
          </button>
        </span>
      </div>

      <PaperView paper={paper} mode="print" />
    </div>
  );
}