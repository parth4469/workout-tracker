import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'secondary',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out select-none focus-visible:outline-2 focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none cursor-pointer';

  const sizeStyles: Record<ButtonSize, string> = {
    xs: 'text-[11px] px-2 py-1 gap-1.5 rounded-md font-mono uppercase tracking-wider',
    sm: 'text-xs px-3 py-1.5 gap-1.5 rounded-lg',
    md: 'text-xs sm:text-sm px-4 py-2 gap-2 rounded-lg',
    lg: 'text-sm sm:text-base px-5 py-2.5 gap-2.5 rounded-xl',
    xl: 'text-base px-6 py-3.5 gap-3 rounded-xl font-semibold',
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      'bg-white text-black hover:bg-neutral-200 shadow-sm border border-white',
    secondary:
      'bg-neutral-900/90 text-neutral-200 border border-neutral-800 hover:bg-neutral-800/90 hover:text-white hover:border-neutral-700',
    ghost:
      'bg-transparent text-neutral-400 hover:text-white hover:bg-white/[0.04]',
    danger:
      'bg-rose-950/20 text-rose-300 border border-rose-900/40 hover:bg-rose-900/30 hover:border-rose-800/60',
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin mr-1" />
      ) : (
        icon && iconPosition === 'left' && <span className="shrink-0">{icon}</span>
      )}
      <span>{children}</span>
      {!loading && icon && iconPosition === 'right' && (
        <span className="shrink-0">{icon}</span>
      )}
    </button>
  );
};
