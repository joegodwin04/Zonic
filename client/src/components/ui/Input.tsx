import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftElement?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftElement, rightElement, className, id, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-[#9e9ca8] mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          {leftElement && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#656370]">
              {leftElement}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full bg-[#121218] border rounded-lg text-[#f4f2ed] placeholder-[#656370]',
              'px-3.5 py-2 text-sm',
              'focus:outline-none focus:ring-1 focus:ring-[#e8b84b]/70 focus:border-[#e8b84b]/70',
              'transition-colors duration-150',
              error ? 'border-[#e5484d]/80' : 'border-white/10 hover:border-white/20',
              leftElement ? 'pl-9' : '',
              rightElement ? 'pr-9' : '',
              className
            )}
            {...props}
          />
          {rightElement && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9e9ca8]">
              {rightElement}
            </div>
          )}
        </div>
        {error && <p className="mt-1.5 text-xs text-[#e5484d]">{error}</p>}
        {hint && !error && <p className="mt-1.5 text-xs text-[#656370]">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
