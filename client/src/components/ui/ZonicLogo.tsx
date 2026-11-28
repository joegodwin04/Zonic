import { cn } from '../../lib/cn';

interface ZonicLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export function ZonicLogo({ size = 'md', showTagline = false, className }: ZonicLogoProps) {
  const boxSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          boxSize,
          'rounded-lg bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center font-editorial font-bold flex-shrink-0'
        )}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
          <path d="M5 5h14v3.2L9.8 15.8H19V19H5v-3.2L14.2 8.2H5V5z" />
        </svg>
      </div>
      <div className="leading-none">
        <span className={cn(textSize, 'font-editorial font-semibold tracking-tight text-[#f4f2ed] block')}>
          Zonic
        </span>
        {showTagline && (
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#656370] block mt-0.5">
            Social Cinema
          </span>
        )}
      </div>
    </div>
  );
}
