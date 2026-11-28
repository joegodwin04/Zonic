import { Play, Plus, Eye, Radio } from 'lucide-react';
import { PlatformBadge, type SupportedPlatform } from './PlatformBadge';
import { cn } from '../../lib/cn';

export interface DiscoveredVideoItem {
  id: string;
  platform: SupportedPlatform;
  title: string;
  channel: string;
  thumbnail: string;
  url: string;
  duration: string;
  views?: string;
  category: string;
  description?: string;
  isLive?: boolean;
  embeddable: boolean;
}

interface VideoCardProps {
  video: DiscoveredVideoItem;
  onWatchNow: (video: DiscoveredVideoItem) => void;
  onAddToRoom: (video: DiscoveredVideoItem) => void;
  variant?: 'default' | 'compact';
}

export function VideoCard({ video, onWatchNow, onAddToRoom, variant = 'default' }: VideoCardProps) {
  const watchLabel = video.platform === 'twitch' && video.isLive ? 'Watch Stream' : 'Watch Now';

  if (variant === 'compact') {
    return (
      <div className="group flex items-center gap-3.5 p-2.5 rounded-lg bg-[#121218] border border-white/[0.08] hover:border-white/20 hover:bg-[#181821] transition-colors">
        <button
          type="button"
          onClick={() => onWatchNow(video)}
          className="relative w-32 aspect-video rounded-md overflow-hidden bg-[#0b0b0f] flex-shrink-0 cursor-pointer"
        >
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="w-full h-full object-cover"
            onLoad={(e) => {
              const img = e.currentTarget;
              if (img.naturalWidth <= 120 && img.naturalHeight <= 90) {
                img.style.display = 'none';
              }
            }}
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
          />
          {video.isLive ? (
            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#e5484d] text-white text-[9px] font-mono font-semibold">
              LIVE
            </span>
          ) : (
            <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-mono">
              {video.duration}
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <PlatformBadge platform={video.platform} className="scale-90 origin-left" />
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#656370]">
              {video.category}
            </span>
          </div>
          <h4
            onClick={() => onWatchNow(video)}
            className="text-sm font-medium text-[#f4f2ed] line-clamp-1 group-hover:text-[#e8b84b] transition-colors cursor-pointer"
          >
            {video.title}
          </h4>
          <p className="text-xs text-[#9e9ca8] truncate mt-0.5">{video.channel}</p>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => onWatchNow(video)}
            className="px-2.5 py-1.5 rounded-md bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] text-xs font-semibold transition-colors cursor-pointer"
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => onAddToRoom(video)}
            title="Add to Room"
            aria-label="Add to Room"
            className="p-1.5 rounded-md bg-[#181821] hover:bg-[#20202c] border border-white/10 text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <article className="group bg-[#121218] border border-white/[0.08] rounded-xl overflow-hidden hover:border-white/20 hover:bg-[#181821] transition-colors flex flex-col">
      {/* Thumbnail */}
      <div
        onClick={() => onWatchNow(video)}
        className="relative aspect-video overflow-hidden bg-[#0b0b0f] cursor-pointer flex items-center justify-center"
      >
        <img
          src={video.thumbnail}
          alt={video.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 relative z-[1]"
          onLoad={(e) => {
            const img = e.currentTarget;
            if (img.naturalWidth <= 120 && img.naturalHeight <= 90) {
              img.style.display = 'none';
            }
          }}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <Play className="h-9 w-9 text-white/20 absolute pointer-events-none" />

        {/* Platform Badge */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <PlatformBadge platform={video.platform} />
        </div>

        {/* Live / Duration Indicator */}
        {video.isLive ? (
          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-0.5 rounded bg-[#e5484d] text-white text-[10px] font-mono font-semibold uppercase tracking-wider">
            <Radio className="h-3 w-3 animate-pulse" />
            LIVE
          </div>
        ) : (
          <div className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded bg-black/85 text-[#f4f2ed] text-[10px] font-mono">
            {video.duration}
          </div>
        )}

        {/* Subtle Hover Play */}
        <div className="absolute inset-0 z-10 bg-black/25 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="h-11 w-11 rounded-full bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center shadow-lg">
            <Play className="h-4 w-4 fill-current translate-x-0.5" />
          </div>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#656370]">
            {video.category}
          </span>
          {video.views && (
            <span className="flex items-center gap-1 text-[11px] font-mono text-[#656370]">
              <Eye className="h-3 w-3" /> {video.views}
            </span>
          )}
        </div>

        <h3
          onClick={() => onWatchNow(video)}
          className="text-sm font-semibold text-[#f4f2ed] line-clamp-2 leading-snug mb-1 group-hover:text-[#e8b84b] transition-colors cursor-pointer"
        >
          {video.title}
        </h3>

        <p className="text-xs text-[#9e9ca8] truncate mb-4">
          {video.channel}
        </p>

        {/* Actions */}
        <div className={cn('mt-auto grid grid-cols-2 gap-2')}>
          <button
            type="button"
            onClick={() => onWatchNow(video)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{watchLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => onAddToRoom(video)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/10 hover:border-white/20 text-[#f4f2ed] text-xs font-medium transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#e8b84b]" />
            <span>Add to Room</span>
          </button>
        </div>
      </div>
    </article>
  );
}
