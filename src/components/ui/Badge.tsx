import type { ReactNode } from 'react';

type BadgeTone = 'neutral' | 'blush' | 'lavender' | 'sage' | 'amber' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

const toneStyles: Record<BadgeTone, string> = {
  neutral: 'bg-surface-warm text-ink-muted border-border-soft',
  blush: 'bg-blush-soft text-blush border-blush-border',
  lavender: 'bg-lavender-soft text-lavender border-lavender-border',
  sage: 'bg-sage-soft text-sage border-sage-border',
  amber: 'bg-amber-soft text-amber-ink border-amber-soft',
  danger: 'bg-danger-soft text-danger border-danger-soft',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${toneStyles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
