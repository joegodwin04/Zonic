import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Search, Plus, ExternalLink, Globe, Loader2, AlertCircle, Info, Sparkles, Play, Radio,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { RoomCard } from '../components/room/RoomCard';
import { Button } from '../components/ui/Button';
import { CreateRoomModal } from '../components/room/CreateRoomModal';
import { VideoCard, type DiscoveredVideoItem } from '../components/discovery/VideoCard';
import { VideoPreviewModal } from '../components/discovery/VideoPreviewModal';
import { AddToRoomModal } from '../components/discovery/AddToRoomModal';
import { PlatformBadge, PlatformLogo, type SupportedPlatform } from '../components/discovery/PlatformBadge';
import { fetchRooms, createRoomApi, discoverVideosApi } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { MOCK_ROOMS, MOCK_ME } from '../lib/mockData';
import type { Room, RoomActivity, RoomVisibility } from '../types';
import { cn } from '../lib/cn';

const FILTERS: { label: string; value: RoomActivity | 'all' }[] = [
  { label: 'All Activities', value: 'all' },
  { label: 'Watch Together', value: 'watch-together' },
  { label: 'Retro Arcade', value: 'games' },
  { label: 'Shared Canvas', value: 'whiteboard' },
  { label: 'Voice Lounge', value: 'hangout' },
  { label: 'Screen Share', value: 'screen-share' },
];

type ContentTab = 'rooms' | 'videos';

const PLATFORM_FILTERS: { id: 'all' | SupportedPlatform; label: string }[] = [
  { id: 'all', label: 'All Platforms' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'twitch', label: 'Twitch' },
  { id: 'vimeo', label: 'Vimeo' },
  { id: 'dailymotion', label: 'Dailymotion' },
  { id: 'archive', label: 'Internet Archive' },
];

const VIDEO_CATEGORIES = ['All', 'Music', 'Movies', 'Documentary', 'Tech', 'Ambient'];

const NON_EMBEDDABLE_PLATFORMS = [
  { name: 'Netflix', link: 'https://netflix.com', desc: 'DRM-protected — open externally' },
  { name: 'Prime Video', link: 'https://primevideo.com', desc: 'DRM-protected — open externally' },
  { name: 'Disney+', link: 'https://disneyplus.com', desc: 'DRM-protected — open externally' },
  { name: 'Spotify', link: 'https://spotify.com', desc: 'Open in Spotify app' },
];

export function DiscoverPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const currentUser = user || MOCK_ME;

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<RoomActivity | 'all'>('all');
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [contentTab, setContentTab] = useState<ContentTab>('videos');

  // Streaming Discovery state
  const [platformFilter, setPlatformFilter] = useState<'all' | SupportedPlatform>('all');
  const [videoCategory, setVideoCategory] = useState('All');
  const [videos, setVideos] = useState<DiscoveredVideoItem[]>([]);
  const [discoverMode, setDiscoverMode] = useState<'live' | 'demo'>('demo');
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  // Video Preview & Add to Room modals
  const [previewVideo, setPreviewVideo] = useState<DiscoveredVideoItem | null>(null);
  const [selectedVideoForRoom, setSelectedVideoForRoom] = useState<DiscoveredVideoItem | null>(null);

  useEffect(() => {
    fetchRooms().then((data) => { if (data && data.length > 0) setRooms(data); }).catch(() => {});
  }, []);

  const loadVideos = useCallback(async () => {
    setLoadingVideos(true);
    setVideoError(null);
    try {
      const resp = await discoverVideosApi({
        q: search.trim() || undefined,
        platform: platformFilter,
        category: videoCategory,
      });
      setVideos(resp.data || []);
      setDiscoverMode(resp.mode);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Failed to load streaming discovery');
    } finally {
      setLoadingVideos(false);
    }
  }, [search, platformFilter, videoCategory]);

  useEffect(() => {
    if (contentTab !== 'videos') return;
    const timer = setTimeout(() => {
      loadVideos();
    }, 250);
    return () => clearTimeout(timer);
  }, [contentTab, loadVideos]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (r.visibility !== 'public') return false;
      if (activeFilter !== 'all' && r.activity !== activeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.description?.toLowerCase().includes(q) ||
          r.tags?.some((t) => t.toLowerCase().includes(q)) ||
          r.host?.displayName?.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rooms, search, activeFilter]);

  const handleRoomClick = (room: Room) => navigate(`/room/${room.code}`);

  const handleCreateRoom = async (data: {
    name: string;
    activity: RoomActivity;
    visibility: RoomVisibility;
    maxParticipants: number;
    description?: string;
  }) => {
    const room = await createRoomApi({ ...data, host: currentUser });
    navigate(`/room/${room.code}`);
  };

  const handleWatchNow = (video: DiscoveredVideoItem) => {
    setPreviewVideo(video);
  };

  const spotlightVideo = videos.length > 3 ? videos[0] : null;
  const gridVideos = spotlightVideo ? videos.slice(1) : videos;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#e8b84b] mb-1">
            Marquee Guide
          </p>
          <h1 className="text-2xl md:text-3xl font-editorial font-semibold text-[#f4f2ed]">
            Discover
          </h1>
          <p className="text-xs text-[#9e9ca8] mt-1">
            Browse streams across YouTube, Twitch, Vimeo, Dailymotion &amp; Internet Archive — preview before starting a room.
          </p>
        </div>
        <Button variant="primary" size="md" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
          Create Room
        </Button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-[#121218] p-1 rounded-lg border border-white/[0.08] w-fit">
          <button
            type="button"
            onClick={() => setContentTab('videos')}
            className={cn(
              'px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
              contentTab === 'videos' ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold' : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            Streaming Discovery
          </button>
          <button
            type="button"
            onClick={() => setContentTab('rooms')}
            className={cn(
              'px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
              contentTab === 'rooms' ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold' : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
            )}
          >
            Live Rooms ({rooms.length})
          </button>
        </div>

        <div className="flex-1 md:max-w-md">
          <Input
            placeholder={
              contentTab === 'rooms'
                ? 'Search rooms by title, tag, host or code...'
                : 'Search YouTube, Twitch, Vimeo, Dailymotion or Archive...'
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
      </div>

      {/* ── STREAMING DISCOVERY TAB ───────────────────────────────────────── */}
      {contentTab === 'videos' && (
        <div className="space-y-6">
          {/* Platform & Category Filters */}
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {PLATFORM_FILTERS.map(({ id, label }) => {
                const active = platformFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPlatformFilter(id)}
                    className={cn(
                      'inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border',
                      active
                        ? 'bg-[#e8b84b] text-[#0b0b0f] border-[#e8b84b] font-semibold'
                        : 'bg-[#121218] border-white/[0.08] text-[#9e9ca8] hover:text-[#f4f2ed] hover:border-white/20'
                    )}
                  >
                    {id !== 'all' && <PlatformLogo platform={id} className="h-3.5 w-3.5" />}
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#656370] mr-1.5">
                Mood:
              </span>
              {VIDEO_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setVideoCategory(cat)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border',
                    videoCategory === cat
                      ? 'bg-white/10 text-[#f4f2ed] border-white/20'
                      : 'bg-transparent border-transparent text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.04]'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Mode / API Info Banner */}
          <div className="flex items-start gap-3 px-3.5 py-2.5 bg-[#121218] border border-white/[0.08] rounded-lg">
            {discoverMode === 'live' ? (
              <Sparkles className="h-4 w-4 text-[#30a46c] flex-shrink-0 mt-0.5" />
            ) : (
              <Info className="h-4 w-4 text-[#e8b84b] flex-shrink-0 mt-0.5" />
            )}
            <div className="text-xs text-[#9e9ca8] leading-relaxed">
              {discoverMode === 'live' ? (
                <span>
                  <strong className="text-[#30a46c] font-medium">Live YouTube Data API Active:</strong>{' '}
                  Showing real-time embeddable YouTube search results alongside curated Twitch, Vimeo, Dailymotion, and Internet Archive streams.
                </span>
              ) : (
                <span>
                  <strong className="text-[#e8b84b] font-medium">Curated Discovery Mode:</strong>{' '}
                  Showing curated streams (<code className="text-[#f4f2ed] font-mono bg-white/[0.06] px-1 rounded">YOUTUBE_API_KEY</code> not set). Click any video to preview, watch alone, or launch a room.
                </span>
              )}
            </div>
          </div>

          {/* Loading / Error / Content */}
          {loadingVideos ? (
            <div className="flex flex-col items-center justify-center py-20 bg-[#121218] rounded-xl border border-white/[0.08] gap-3">
              <Loader2 className="h-7 w-7 text-[#e8b84b] animate-spin" />
              <p className="text-xs font-mono text-[#9e9ca8]">Searching streams…</p>
            </div>
          ) : videoError ? (
            <div className="flex flex-col items-center justify-center py-16 bg-[#121218] rounded-xl border border-[#e5484d]/30 gap-3 text-center px-4">
              <AlertCircle className="h-7 w-7 text-[#e5484d]" />
              <p className="text-sm font-medium text-[#f4f2ed]">{videoError}</p>
              <Button variant="secondary" size="sm" onClick={loadVideos}>Retry</Button>
            </div>
          ) : videos.length > 0 ? (
            <div className="space-y-6">
              {/* Editorial Spotlight */}
              {spotlightVideo && (
                <div className="grid grid-cols-1 md:grid-cols-12 rounded-xl overflow-hidden bg-[#121218] border border-white/[0.08] hover:border-white/20 transition-colors">
                  <div
                    onClick={() => handleWatchNow(spotlightVideo)}
                    className="md:col-span-7 relative aspect-video md:aspect-auto md:min-h-[260px] bg-[#0b0b0f] cursor-pointer group overflow-hidden"
                  >
                    <img
                      src={spotlightVideo.thumbnail}
                      alt={spotlightVideo.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        if (img.naturalWidth <= 120 && img.naturalHeight <= 90) {
                          img.style.display = 'none';
                        }
                      }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                    />
                    <div className="absolute top-3 left-3">
                      <PlatformBadge platform={spotlightVideo.platform} />
                    </div>
                    {spotlightVideo.isLive ? (
                      <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded bg-[#e5484d] text-white text-[10px] font-mono font-semibold">
                        <Radio className="h-3 w-3 animate-pulse" /> LIVE
                      </div>
                    ) : (
                      <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/85 text-white text-[11px] font-mono">
                        {spotlightVideo.duration}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-5 p-6 flex flex-col justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#e8b84b]">
                        Editor&apos;s Pick · {spotlightVideo.category}
                      </span>
                      <h2
                        onClick={() => handleWatchNow(spotlightVideo)}
                        className="text-xl font-editorial font-semibold text-[#f4f2ed] mt-2 leading-snug hover:text-[#e8b84b] transition-colors cursor-pointer"
                      >
                        {spotlightVideo.title}
                      </h2>
                      <p className="text-xs text-[#9e9ca8] mt-1.5">
                        {spotlightVideo.channel}
                        {spotlightVideo.views ? ` · ${spotlightVideo.views}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap pt-2">
                      <Button
                        variant="primary"
                        size="md"
                        leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                        onClick={() => handleWatchNow(spotlightVideo)}
                      >
                        Watch Now
                      </Button>
                      <Button
                        variant="secondary"
                        size="md"
                        leftIcon={<Plus className="h-3.5 w-3.5 text-[#e8b84b]" />}
                        onClick={() => setSelectedVideoForRoom(spotlightVideo)}
                      >
                        Add to Room
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Discovery Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gridVideos.map((video) => (
                  <VideoCard
                    key={`${video.platform}-${video.id}`}
                    video={video}
                    onWatchNow={handleWatchNow}
                    onAddToRoom={(v) => setSelectedVideoForRoom(v)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center bg-[#121218] rounded-xl border border-white/[0.08]">
              <Globe className="h-8 w-8 text-[#656370] mb-3" />
              <h3 className="text-base font-editorial font-semibold text-[#f4f2ed]">No matching streams found</h3>
              <p className="text-xs text-[#9e9ca8] mt-1 max-w-xs">
                Try clearing your search or switching platform/mood filters.
              </p>
            </div>
          )}

          {/* Non-embeddable DRM platforms */}
          <div className="pt-4 border-t border-white/[0.08]">
            <h3 className="text-xs font-mono uppercase tracking-wider text-[#656370] mb-3 flex items-center gap-2">
              <ExternalLink className="h-3.5 w-3.5" /> External Services (DRM-Protected — Not Embeddable)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {NON_EMBEDDABLE_PLATFORMS.map(({ name, link, desc }) => (
                <a
                  key={name}
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col gap-1 p-3.5 rounded-lg border border-white/[0.08] bg-[#121218] hover:bg-[#181821] hover:border-white/20 transition-colors group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#f4f2ed] group-hover:text-[#e8b84b] transition-colors">{name}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#656370] group-hover:text-[#e8b84b] transition-colors" />
                  </div>
                  <span className="text-[11px] text-[#656370]">{desc}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── LIVE ROOMS TAB ────────────────────────────────────────────────── */}
      {contentTab === 'rooms' && (
        <>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map(({ label, value }) => (
              <button
                key={value}
                type="button"
                onClick={() => setActiveFilter(value)}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border',
                  activeFilter === value
                    ? 'bg-[#e8b84b] text-[#0b0b0f] border-[#e8b84b] font-semibold'
                    : 'bg-[#121218] border-white/[0.08] text-[#9e9ca8] hover:text-[#f4f2ed] hover:border-white/20'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredRooms.length > 0 ? (
            <>
              <p className="text-xs font-mono text-[#656370]">
                Showing {filteredRooms.length} active room{filteredRooms.length !== 1 ? 's' : ''}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRooms.map((room) => <RoomCard key={room.id} room={room} onClick={handleRoomClick} />)}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-[#121218] rounded-xl border border-white/[0.08]">
              <Search className="h-8 w-8 text-[#656370] mb-3" />
              <h3 className="text-base font-editorial font-semibold text-[#f4f2ed]">No rooms found</h3>
              <p className="text-xs text-[#9e9ca8] mt-1 max-w-xs">No rooms matched your search. Create a new room to get started.</p>
              <Button variant="primary" size="md" className="mt-4" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
                Create New Room
              </Button>
            </div>
          )}
        </>
      )}

      <CreateRoomModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreateRoom={handleCreateRoom} />
      <VideoPreviewModal
        isOpen={!!previewVideo}
        video={previewVideo}
        onClose={() => setPreviewVideo(null)}
      />
      <AddToRoomModal
        isOpen={!!selectedVideoForRoom}
        video={selectedVideoForRoom}
        onClose={() => setSelectedVideoForRoom(null)}
      />
    </div>
  );
}
