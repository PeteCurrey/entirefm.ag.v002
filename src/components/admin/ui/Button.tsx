import React, { forwardRef } from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'icon';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'sm',
      icon,
      loading = false,
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-medium transition-all duration-120 disabled:opacity-40 disabled:pointer-events-none select-none tracking-tight';

    const sizeStyles = {
      xs: 'h-6 px-2 text-[11px] rounded-[4px] gap-1',
      sm: 'h-8 px-3 text-[12px] rounded-[6px] gap-1.5',
      md: 'h-9 px-3.5 text-[13px] rounded-[6px] gap-2',
      lg: 'h-10 px-4 text-[14px] rounded-[8px] gap-2',
    };

    const variantStyles = {
      primary:
        'bg-[#FF7A00] text-white hover:bg-[#E86A00] active:bg-[#C25800] border border-[#FF7A00]',
      secondary:
        'bg-[#FBFBFA] text-[#0b132b] hover:bg-[#EFF0F3] active:bg-[#E4E7ED] border border-[#E4E7ED]',
      outline:
        'bg-[#FFFFFF] text-[#0b132b] hover:bg-[#FBFBFA] hover:border-[#CFD5E0] active:bg-[#EFF0F3] border border-[#E4E7ED]',
      ghost:
        'bg-transparent text-[#566378] hover:text-[#0b132b] hover:bg-[#FBFBFA] active:bg-[#EFF0F3]',
      danger:
        'bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2] active:bg-[#FECACA] border border-[#FECACA]',
      icon:
        'h-8 w-8 p-0 bg-[#FFFFFF] text-[#566378] hover:text-[#0b132b] hover:bg-[#FBFBFA] border border-[#E4E7ED] rounded-[6px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {loading ? (
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          icon && <span className="shrink-0">{icon}</span>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
