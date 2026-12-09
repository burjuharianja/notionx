import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'lavender' | 'sage';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-blush text-white hover:bg-blush-hover active:scale-[0.99] shadow-xs',
  secondary:
    'bg-surface text-ink border border-border-soft hover:bg-surface-warm active:scale-[0.99]',
  ghost:
    'bg-transparent text-ink-muted hover:text-ink hover:bg-surface-warm',
  danger:
    'bg-danger text-white hover:opacity-90 active:scale-[0.99]',
  lavender:
    'bg-lavender-soft text-lavender border border-lavender-border hover:bg-lavender/15',
  sage:
    'bg-sage-soft text-sage border border-sage-border hover:bg-sage/15',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
  md: 'px-4 py-2 text-sm rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-2xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blush ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
