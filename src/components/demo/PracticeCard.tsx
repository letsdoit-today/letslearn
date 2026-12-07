import { Link } from 'react-router-dom';
import { BookOpen, FileDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  paperPdfUrl,
  questionTypeLabels,
  type PaperIndexEntry,
  type QuestionType,
} from '@/lib/questions';

const TYPE_ORDER: QuestionType[] = ['single', 'multiple', 'judge', 'fill', 'calc'];

// 题型分布摘要：只列出实际存在的题型，避免出现「0 道多选题」这类噪声
export function paperTypeSummary(paper: PaperIndexEntry): string {
  return TYPE_ORDER.filter((type) => (paper.byType?.[type] ?? 0) > 0)
    .map((type) => `${paper.byType[type]} 道${questionTypeLabels[type]}`)
    .join('、');
}

// 页头 CTA：让「有练习」这件事在进入页面的第一眼就能看到，
// 不再依赖滚到长文底部才发现入口。
export function PracticeHeaderCta({ paper }: { paper: PaperIndexEntry }) {
  return (
    <Link
      to={paper.path}
      className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
      本卷练习 {paper.count} 题
    </Link>
  );
}

export interface PracticePanelProps {
  paper: PaperIndexEntry;
  variant?: 'section' | 'sidebar';
}

export function PracticePanel({ paper, variant = 'section' }: PracticePanelProps) {
  const summary = paperTypeSummary(paper);

  if (variant === 'sidebar') {
    return (
      <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/[0.04] p-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight">本知识点练习</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              共 {paper.count} 题{summary ? ` · ${summary}` : ''}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={paper.path}
            className="flex-1 rounded-md border border-primary/30 bg-background px-3 py-1.5 text-center text-xs font-medium transition-colors hover:bg-primary/10"
          >
            在线练习
          </Link>
          <a
            href={paperPdfUrl(paper.slug)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/[0.04] p-3">
      <div className="min-w-0">
        <div className="text-sm font-medium">
          共 {paper.count} 题{summary ? ` · ${summary}` : ''}
        </div>
        <div className="mt-0.5 text-xs leading-5 text-muted-foreground">
          在线作答可展开查看答案与解析；打印版已留出书写空白，可直接打印或下载 PDF。
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          to={paper.path}
          className="rounded-md border border-primary/30 bg-background px-3 py-1.5 text-xs font-medium transition-colors hover:bg-primary/10"
        >
          在线练习
        </Link>
        <a
          href={paperPdfUrl(paper.slug)}
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
          下载 PDF
        </a>
      </div>
    </div>
  );
}

export interface MobilePracticeStripProps {
  paper: PaperIndexEntry;
  className?: string;
}

// 窄屏下侧栏会落到画布之后，因此在画布上方额外给一条紧凑入口，
// 保证移动端也能在首屏看到练习。
export function MobilePracticeStrip({ paper, className }: MobilePracticeStripProps) {
  return (
    <Link
      to={paper.path}
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border border-primary/25 bg-primary/[0.05] px-3 py-2 transition-colors hover:bg-primary/10',
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <BookOpen className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate text-sm font-medium">
          本知识点练习
          <span className="ml-1 text-xs font-normal text-muted-foreground">共 {paper.count} 题</span>
        </span>
      </span>
      <span className="shrink-0 text-xs font-medium text-primary">去练习 →</span>
    </Link>
  );
}