import type { Paper, QuestionType } from '@/lib/questions';
import { questionTypeLabels } from '@/lib/questions';
import { PaperQuestion } from './PaperQuestion';

const TYPE_ORDER: QuestionType[] = ['single', 'multiple', 'judge', 'fill', 'calc'];

interface PaperViewProps {
  paper: Paper;
  mode: 'web' | 'print';
}

export function PaperView({ paper, mode }: PaperViewProps) {
  const grouped = TYPE_ORDER.map((type) => ({
    type,
    questions: paper.questions.filter((question) => question.type === type),
  })).filter((group) => group.questions.length > 0);

  let number = 0;

  return (
    <div className={mode === 'print' ? 'paper-print-sheet' : 'paper-web-sheet'}>
      <header className="paper-header">
        <h1 className="paper-title text-center text-xl font-bold">{paper.name} · 专题练习</h1>
        {paper.showIdentity ? (
          <div className="paper-identity mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <span className="paper-identity-item">姓名：<span className="paper-identity-blank" /></span>
            <span className="paper-identity-item">班级：<span className="paper-identity-blank" /></span>
            <span className="paper-identity-item">日期：<span className="paper-identity-blank" /></span>
          </div>
        ) : null}
      </header>

      <div
        className="paper-intro paper-rich mt-3 text-sm text-muted-foreground"
        dangerouslySetInnerHTML={{ __html: paper.introHtml }}
      />

      <div className="paper-body mt-4 space-y-6">
        {grouped.map((group) => (
          <section key={group.type} className="paper-section space-y-3">
            <h2 className="paper-section-title text-base font-semibold">
              {questionTypeLabels[group.type]}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                （共 {group.questions.length} 题）
              </span>
            </h2>
            {group.questions.map((question) => {
              number += 1;
              return <PaperQuestion key={question.id} question={question} index={number} mode={mode} />;
            })}
          </section>
        ))}
      </div>
    </div>
  );
}