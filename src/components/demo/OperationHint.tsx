import type { ReactNode } from 'react';
import { Hand, MousePointerClick, SlidersHorizontal } from 'lucide-react';

export type OperationHintKind = 'hand' | 'slider' | 'tap';

const ICONS = {
  hand: Hand,
  slider: SlidersHorizontal,
  tap: MousePointerClick,
} as const;

export function OperationHint({
  kind = 'slider',
  children,
}: {
  kind?: OperationHintKind;
  children: ReactNode;
}) {
  const Icon = ICONS[kind];
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-primary/[0.06] p-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="text-sm leading-6">{children}</p>
    </div>
  );
}