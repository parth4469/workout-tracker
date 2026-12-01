import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label htmlFor={inputId} className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3 text-neutral-500 pointer-events-none">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`w-full bg-neutral-950/90 text-neutral-100 placeholder:text-neutral-600 text-sm rounded-lg border border-neutral-800 px-3 py-2 transition-colors duration-150 ease-out focus:border-neutral-500 focus:bg-neutral-900 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
              icon ? 'pl-9' : ''
            } ${error ? 'border-rose-800/80 focus:border-rose-600' : ''} ${className}`}
            {...props}
          />
        </div>
        {error && <p className="text-[11px] text-rose-400 font-mono">{error}</p>}
        {hint && !error && <p className="text-[11px] text-neutral-500 font-mono">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
