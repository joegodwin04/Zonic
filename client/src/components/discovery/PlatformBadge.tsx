import { Film, Landmark } from 'lucide-react';
import { cn } from '../../lib/cn';

export type SupportedPlatform = 'youtube' | 'twitch' | 'vimeo' | 'dailymotion' | 'archive' | 'direct';

interface PlatformMeta {
  name: string;
  bg: string;
  text: string;
  border: string;
}

const PLATFORM_META: Record<SupportedPlatform, PlatformMeta> = {
  youtube: {
    name: 'YouTube',
    bg: 'bg-[#FF0000]/90',
    text: 'text-white',
    border: 'border-[#FF0000]/50',
  },
  twitch: {
    name: 'Twitch',
    bg: 'bg-[#9146FF]/90',
    text: 'text-white',
    border: 'border-[#9146FF]/50',
  },
  vimeo: {
    name: 'Vimeo',
    bg: 'bg-[#1AB7EA]/90',
    text: 'text-white',
    border: 'border-[#1AB7EA]/50',
  },
  dailymotion: {
    name: 'Dailymotion',
    bg: 'bg-[#0066DC]/90',
    text: 'text-white',
    border: 'border-[#0066DC]/50',
  },
  archive: {
    name: 'Internet Archive',
    bg: 'bg-emerald-700/90',
    text: 'text-white',
    border: 'border-emerald-500/50',
  },
  direct: {
    name: 'Direct Video',
    bg: 'bg-[#faec3a]/90',
    text: 'text-[#14052d]',
    border: 'border-[#faec3a]/50',
  },
};

export function PlatformLogo({ platform, className = 'h-3.5 w-3.5' }: { platform: SupportedPlatform; className?: string }) {
  switch (platform) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
        </svg>
      );
    case 'vimeo':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197c1.185-1.044 2.351-2.084 3.501-3.128C5.08 2.701 6.266 1.984 7.055 1.91c1.867-.18 3.016 1.1 3.447 3.838.465 2.953.789 4.789.971 5.507.539 2.45 1.131 3.674 1.776 3.674.502 0 1.256-.796 2.265-2.385 1.004-1.589 1.54-2.797 1.612-3.628.144-1.371-.395-2.061-1.614-2.061-.574 0-1.167.121-1.777.391 1.186-3.868 3.434-5.757 6.762-5.637 2.473.06 3.628 1.664 3.493 4.797z" />
        </svg>
      );
    case 'dailymotion':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.788 24h-4.76V13.978c-1.016 1.015-2.317 1.533-3.88 1.533-2.997 0-5.148-2.29-5.148-5.489C0 6.809 2.15 4.53 5.148 4.53c1.563 0 2.864.518 3.88 1.534V0h4.76v24zM6.564 11.797c1.434 0 2.464-1.08 2.464-2.616 0-1.534-1.03-2.615-2.464-2.615-1.435 0-2.464 1.081-2.464 2.615 0 1.535 1.03 2.616 2.464 2.616zm17.436 3.553c0 1.983-1.482 3.31-3.658 3.31-1.158 0-2.164-.353-2.912-.995v4.365h-4.76V8.698h4.568v.97c.747-.642 1.754-.995 2.912-.995 2.176 0 3.85 1.327 3.85 3.31v3.367zm-4.76-.268c0-.765-.568-1.288-1.39-1.288-.823 0-1.39.523-1.39 1.288 0 .765.567 1.288 1.39 1.288.822 0 1.39-.523 1.39-1.288z" />
        </svg>
      );
    case 'archive':
      return <Landmark className={className} />;
    default:
      return <Film className={className} />;
  }
}

export function PlatformBadge({
  platform,
  className,
}: {
  platform: SupportedPlatform;
  className?: string;
}) {
  const meta = PLATFORM_META[platform] || PLATFORM_META.direct;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-display font-bold shadow-md backdrop-blur-sm',
        meta.bg,
        meta.text,
        meta.border,
        className
      )}
    >
      <PlatformLogo platform={platform} className="h-3.5 w-3.5" />
      <span>{meta.name}</span>
    </span>
  );
}
