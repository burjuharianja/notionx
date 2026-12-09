interface AvatarProps {
  name: string;
  tone?: 'blush' | 'lavender' | 'sage';
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

const toneMap = {
  blush: 'bg-blush-soft text-blush border-blush-border',
  lavender: 'bg-lavender-soft text-lavender border-lavender-border',
  sage: 'bg-sage-soft text-sage border-sage-border',
};

const sizeMap = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-9 h-9 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function Avatar({ name, tone = 'blush', size = 'sm' }: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <span
      title={name}
      className={`inline-flex items-center justify-center rounded-full border font-semibold shrink-0 select-none ${toneMap[tone]} ${sizeMap[size]}`}
    >
      {initials || '?'}
    </span>
  );
}
