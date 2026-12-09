interface ProgressBarProps {
  value: number; // 0 to 100
  tone?: 'blush' | 'lavender' | 'sage';
  className?: string;
}

const barTone = {
  blush: 'bg-blush',
  lavender: 'bg-lavender',
  sage: 'bg-sage',
};

export function ProgressBar({
  value,
  tone = 'blush',
  className = '',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`w-full h-2 rounded-full bg-surface-warm overflow-hidden ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${barTone[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
