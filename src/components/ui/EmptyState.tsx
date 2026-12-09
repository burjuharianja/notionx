import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl border border-dashed border-border-soft bg-surface/80">
      <div className="w-11 h-11 rounded-2xl bg-blush-soft border border-blush-border text-mauve flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="font-display italic text-lg font-medium text-ink">
        {title}
      </h3>
      <p className="text-sm text-ink-muted mt-1 max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
