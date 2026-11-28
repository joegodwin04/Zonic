import { cn } from '../../lib/cn';

type BadgeVariant = 'default' | 'violet' | 'cyan' | 'emerald' | 'rose' | 'amber';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-white/[0.06] text-[#9e9ca8] border-white/10',
  violet: 'bg-white/[0.06] text-[#f4f2ed] border-white/12',
  cyan: 'bg-[#3e63dd]/15 text-[#9eb4ff] border-[#3e63dd]/30',
  emerald: 'bg-[#30a46c]/15 text-[#5bb98c] border-[#30a46c]/30',
  rose: 'bg-[#e5484d]/15 text-[#ff8589] border-[#e5484d]/30',
  amber: 'bg-[#e8b84b]/12 text-[#e8b84b] border-[#e8b84b]/30',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-medium border',
        VARIANT_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
