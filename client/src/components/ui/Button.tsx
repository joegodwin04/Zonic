import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'yellow';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] font-semibold border border-[#e8b84b]',
  yellow:
    'bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] font-semibold border border-[#e8b84b]',
  secondary:
    'bg-[#181821] hover:bg-[#20202c] text-[#f4f2ed] border border-white/10 hover:border-white/20',
  ghost:
    'bg-transparent hover:bg-white/[0.06] text-[#9e9ca8] hover:text-[#f4f2ed] border border-transparent',
  danger:
    'bg-[#e5484d] hover:bg-[#f05a5f] text-white border border-[#e5484d]',
  outline:
    'bg-transparent hover:bg-white/[0.04] text-[#f4f2ed] border border-white/15 hover:border-[#e8b84b]/60',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 font-medium',
  md: 'h-9 px-4 text-sm gap-2 font-medium',
  lg: 'h-11 px-5 text-sm gap-2 font-semibold',
  icon: 'h-9 w-9 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, children, className, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer select-none',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b84b]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]',
          'disabled:opacity-45 disabled:cursor-not-allowed',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);
Button.displayName = 'Button';
