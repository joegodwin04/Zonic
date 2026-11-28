/**
 * cn — class name utility
 * Merges Tailwind CSS classes conditionally.
 * Lightweight alternative to clsx + tailwind-merge for now.
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
