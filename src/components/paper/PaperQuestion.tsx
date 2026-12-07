import type { Question } from '@/lib/questions';

interface PaperQuestionProps {
  question: Question;
  index: number;
  mode: 'web' | 'print';
}

function WriteLines({ count }: { count: number }) {
  return (
    <div className="write-lines mt-2" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="write-line" />
      ))}
    </div>
  );
}

export function PaperQuestion({ question, index, mode }: PaperQuestionProps) {
  const hasOptions = question.options && question.options.length > 0;

  return (
    <article data-paper-question className="paper-question">
      <div className="paper-question-keep">
        <div className="paper-question-stem flex items-start gap-2">
          <span className="shrink-0 font-medium">{index}.</span>
          <div
            className="paper-rich min-w-0 flex-1"
            dangerouslySetInnerHTML={{ __html: question.stemHtml }}
          />
        </div>

        {question.figure ? (
          <figure className="paper-figure mt-2 flex justify-center">
            <img
              src={question.figure}
              alt="题目配图"
              loading={mode === 'print' ? 'eager' : 'lazy'}
              className="max-h-56 w-auto max-w-full object-contain"
            />
          </figure>
        ) : null}

        {hasOptions ? (
          <div className="paper-options mt-2 grid gap-x-6 gap-y-1 pl-6 sm:grid-cols-2">
            {question.options!.map((option) => (
              <div key={option.key} className="paper-option flex items-start gap-1.5">
                <span className="shrink-0 font-medium">{option.key}.</span>
                <div className="paper-rich min-w-0" dangerouslySetInnerHTML={{ __html: option.html }} />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {question.blankLines > 0 ? <WriteLines count={question.blankLines} /> : null}

      {mode === 'web' ? (
        <details data-paper-answer className="mt-2 rounded-md border bg-muted/30 px-3 py-2 text-sm">
          <summary className="cursor-pointer select-none font-medium text-primary">
            查看答案与解析
          </summary>
          <div className="mt-2 space-y-2">
            <div className="font-medium">
              答案：{question.answer.join('、')}
            </div>
            {question.analysisHtml ? (
              <div
                className="paper-rich text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: question.analysisHtml }}
              />
            ) : (
              <div className="text-muted-foreground">暂无解析</div>
            )}
          </div>
        </details>
      ) : null}
    </article>
  );
}