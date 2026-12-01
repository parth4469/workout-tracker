import React from 'react';

export type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'outline'
  | 'neutral'
  | 'amber'
  | 'emerald'
  | 'blue';
export type BadgeSize = 'sm' | 'md';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'sm',
  dot = false,
  className = '',
}) => {
  const baseStyles =
    'inline-flex items-center font-mono font-medium uppercase tracking-wider rounded-md border select-none';

  const sizeStyles: Record<BadgeSize, string> = {
    sm: 'text-[10px] px-2 py-0.5 gap-1.5 leading-normal',
    md: 'text-xs px-2.5 py-1 gap-2',
  };

  const variantStyles: Record<BadgeVariant, string> = {
    default:
      'bg-neutral-900 text-neutral-300 border-neutral-800',
    success:
      'bg-emerald-950/30 text-emerald-300 border-emerald-900/40',
    warning:
      'bg-amber-950/30 text-amber-300 border-amber-900/40',
    danger:
      'bg-rose-950/30 text-rose-300 border-rose-900/40',
    info:
      'bg-sky-950/30 text-sky-300 border-sky-900/40',
    outline:
      'bg-transparent text-neutral-400 border-neutral-800',
    neutral:
      'bg-neutral-900 text-neutral-300 border-neutral-800',
    amber:
      'bg-amber-950/30 text-amber-300 border-amber-900/40',
    emerald:
      'bg-emerald-950/30 text-emerald-300 border-emerald-900/40',
    blue:
      'bg-sky-950/30 text-sky-300 border-sky-900/40',
  };

  const dotStyles: Record<BadgeVariant, string> = {
    default: 'bg-neutral-400',
    success: 'bg-emerald-400',
    warning: 'bg-amber-400',
    danger: 'bg-rose-400',
    info: 'bg-sky-400',
    outline: 'bg-neutral-400',
    neutral: 'bg-neutral-400',
    amber: 'bg-amber-400',
    emerald: 'bg-emerald-400',
    blue: 'bg-sky-400',
  };

  return (
    <span className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotStyles[variant]}`} />}
      <span>{children}</span>
    </span>
  );
};
