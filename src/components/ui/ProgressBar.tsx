interface ProgressBarProps {
  value: number; // 0 to 100
  tone?: 'blush' | 'lavender' | 'sage' | 'sakura';
  className?: string;
}

const barTone = {
  blush: 'bg-gradient-to-r from-mauve via-blush to-sakura',
  lavender: 'bg-gradient-to-r from-lavender to-[#C9B3E6]',
  sage: 'bg-gradient-to-r from-sage to-[#9EC4B1]',
  sakura: 'bg-gradient-to-r from-blush via-[#DE8CA4] to-sakura',
};

export function ProgressBar({
  value,
  tone = 'blush',
  className = '',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`w-full h-2.5 rounded-full bg-blush-soft border border-border-soft/70 overflow-hidden ${className}`}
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
