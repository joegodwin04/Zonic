/**
 * WatchAloneModal
 * ================
 * Plays an embeddable video in a floating modal player without
 * creating or joining any room. Only available for embeddable providers.
 */
import { X, ExternalLink } from 'lucide-react';
import { detectMediaProvider } from '../../lib/mediaProviders';
import { PlatformBadge } from './PlatformBadge';
import type { DiscoveredVideoItem } from './VideoCard';

interface WatchAloneModalProps {
  isOpen: boolean;
  video: DiscoveredVideoItem;
  onClose: () => void;
}

export function WatchAloneModal({ isOpen, video, onClose }: WatchAloneModalProps) {
  if (!isOpen) return null;

  const provider = detectMediaProvider(video.url);
  const embedUrl =
    provider?.embedUrl ??
    (provider?.youtubeId
      ? `https://www.youtube.com/embed/${provider.youtubeId}?autoplay=1&rel=0`
      : null);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="absolute inset-0 bg-black/85" />

      <div className="relative w-full max-w-3xl bg-[#121218] border border-white/15 rounded-xl shadow-2xl overflow-hidden">
        {/* Header bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlatformBadge platform={video.platform} />
            <span className="text-sm font-medium text-[#f4f2ed] truncate">{video.title}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <a
              href={video.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-md text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.06] transition-colors"
              title="Open on platform"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Player area */}
        <div className="relative w-full bg-black" style={{ aspectRatio: '16/9' }}>
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={video.title}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              allowFullScreen
              className="absolute inset-0 w-full h-full border-0"
            />
          ) : (
            <video
              src={video.url}
              controls
              autoPlay
              className="absolute inset-0 w-full h-full"
            />
          )}
        </div>

        {/* Footer note */}
        <div className="px-4 py-2.5 text-[11px] font-mono text-[#656370] text-center border-t border-white/[0.08]">
          Standalone preview — use <span className="text-[#e8b84b]">Watch Together</span> to sync with friends in a room.
        </div>
      </div>
    </div>
  );
}
