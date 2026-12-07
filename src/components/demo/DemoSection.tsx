import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface DemoSectionProps {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

// 知识点页的区块骨架：靠「顶部分隔线 + 主色竖条标题」建立层级，
// 避免用卡片套卡片来表达层级，也避免整页只有均匀留白导致块与块界限模糊。
export function DemoSection({
  id,
  title,
  description,
  action,
  className,
  bodyClassName,
  children,
}: DemoSectionProps) {
  return (
    <section
      id={id}
      data-demo-section
      className={cn('border-t border-border pt-5 scroll-mt-16', className)}
    >
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-start gap-2">
          <span
            aria-hidden="true"
            className="mt-1.5 h-4 w-[3px] shrink-0 rounded-sm bg-primary"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight tracking-tight">{title}</h2>
            {description ? (
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}