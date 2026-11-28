import { useState, useEffect } from 'react';
import {
  Plus, Hash, Compass, Tv2, Gamepad2, Palette, Headphones, Monitor,
  ArrowRight, Play, Clock, Users, Radio, Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { RoomCard } from '../components/room/RoomCard';
import { CreateRoomModal } from '../components/room/CreateRoomModal';
import { JoinRoomModal } from '../components/room/JoinRoomModal';
import { VideoCard, type DiscoveredVideoItem } from '../components/discovery/VideoCard';
import { VideoPreviewModal } from '../components/discovery/VideoPreviewModal';
import { AddToRoomModal } from '../components/discovery/AddToRoomModal';
import { PlatformBadge } from '../components/discovery/PlatformBadge';
import { fetchRooms, createRoomApi, discoverVideosApi } from '../lib/api';
import { MOCK_ROOMS, MOCK_ME } from '../lib/mockData';
import { getRecentMedia, type RecentMediaEntry } from '../lib/recentHistory';
import { useAuth } from '../contexts/AuthContext';
import type { RoomActivity, RoomVisibility, Room } from '../types';
import { Avatar } from '../components/ui/Avatar';

interface FriendPreview {
  id: string;
  displayName: string;
  username: string;
  status: 'online' | 'away' | 'offline';
  currentRoom?: { code: string; name: string };
}

const DEFAULT_FRIENDS: FriendPreview[] = [
  { id: 'u1', displayName: 'Stargazer', username: 'stargazer', status: 'online', currentRoom: { code: 'ZON-AX7K', name: 'Late Night Vibes' } },
  { id: 'u2', displayName: 'NeonPulse', username: 'neonpulse', status: 'online', currentRoom: { code: 'ZON-MQ9P', name: 'Cyber Cinema' } },
  { id: 'u3', displayName: 'RetroKing', username: 'retroking', status: 'online', currentRoom: { code: 'ZON-RB2F', name: 'Retro Arcade' } },
  { id: 'u4', displayName: 'PixelArtisan', username: 'pixelartisan', status: 'away' },
];

const QUICK_ACTIVITIES = [
  { activity: 'watch-together' as RoomActivity, label: 'Watch Together', Icon: Tv2 },
  { activity: 'hangout' as RoomActivity, label: 'Voice Lounge', Icon: Headphones },
  { activity: 'games' as RoomActivity, label: 'Retro Arcade', Icon: Gamepad2 },
  { activity: 'whiteboard' as RoomActivity, label: 'Shared Canvas', Icon: Palette },
  { activity: 'screen-share' as RoomActivity, label: 'Screen Share', Icon: Monitor },
];

export function HomePage() {
  const { user } = useAuth();
  const currentUser = user || MOCK_ME;
  const navigate = useNavigate();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialActivity, setCreateInitialActivity] = useState<RoomActivity | undefined>(undefined);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [rooms, setRooms] = useState<Room[]>(MOCK_ROOMS);
  const [videos, setVideos] = useState<DiscoveredVideoItem[]>([]);
  const [recentMedia, setRecentMedia] = useState<RecentMediaEntry[]>([]);
  const [previewVideo, setPreviewVideo] = useState<DiscoveredVideoItem | null>(null);
  const [selectedVideoForRoom, setSelectedVideoForRoom] = useState<DiscoveredVideoItem | null>(null);

  useEffect(() => {
    fetchRooms()
      .then((data) => { if (data && data.length > 0) setRooms(data); })
      .catch(() => { });
    discoverVideosApi()
      .then((resp) => setVideos((resp.data || []).slice(0, 7)))
      .catch(() => { });
    setRecentMedia(getRecentMedia().slice(0, 4));
  }, []);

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

  const openCreateWithActivity = (activity?: RoomActivity) => {
    setCreateInitialActivity(activity);
    setIsCreateOpen(true);
  };

  const [friends] = useState<FriendPreview[]>(() => {
    try {
      const saved = localStorage.getItem('zonic_friends');
      return saved ? JSON.parse(saved) : DEFAULT_FRIENDS;
    } catch {
      return DEFAULT_FRIENDS;
    }
  });
  const featuredVideo = videos[0] || null;
  const secondaryVideos = videos.slice(1, 5);
  const onlineFriends = friends.filter((f) => f.status !== 'offline');

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-10">
        {/* ── Header Row ─────────────────────────────────────────────── */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#e8b84b] mb-1">
              Tonight in the Lounge
            </p>
            <h1 className="text-2xl md:text-3xl font-editorial font-semibold text-[#f4f2ed] tracking-tight">
              Welcome back{currentUser.displayName && currentUser.displayName !== 'You' ? `, ${currentUser.displayName}` : ''}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => openCreateWithActivity(undefined)}
            >
              Create Room
            </Button>
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Hash className="h-4 w-4 text-[#e8b84b]" />}
              onClick={() => setIsJoinOpen(true)}
            >
              Join with Code
            </Button>
          </div>
        </section>

        {/* ── Marquee Spotlight + Now Showing Rooms ───────────────────── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Featured Marquee Card (7 cols) */}
          <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#121218] overflow-hidden flex flex-col">
            {featuredVideo ? (
              <>
                <div
                  onClick={() => setPreviewVideo(featuredVideo)}
                  className="relative aspect-[16/9] bg-[#0b0b0f] cursor-pointer group overflow-hidden flex items-center justify-center"
                >
                  <Play className="h-12 w-12 text-[#e8b84b]/25 pointer-events-none" />
                  <img
                    src={featuredVideo.thumbnail}
                    alt={featuredVideo.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth <= 120 && img.naturalHeight <= 90) {
                        img.style.display = 'none';
                      }
                    }}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-[#121218]/20 to-transparent" />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e8b84b] text-[#0b0b0f] text-[10px] font-mono font-semibold uppercase tracking-wider">
                      <Sparkles className="h-3 w-3" /> Featured
                    </span>
                    <PlatformBadge platform={featuredVideo.platform} />
                  </div>
                  {featuredVideo.isLive && (
                    <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e5484d] text-white text-[10px] font-mono font-semibold">
                      <Radio className="h-3 w-3 animate-pulse" /> LIVE
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#656370] mb-1">
                      {featuredVideo.category} · {featuredVideo.channel}
                    </p>
                    <h2
                      onClick={() => setPreviewVideo(featuredVideo)}
                      className="text-xl font-editorial font-semibold text-[#f4f2ed] hover:text-[#e8b84b] transition-colors cursor-pointer leading-snug"
                    >
                      {featuredVideo.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={<Play className="h-3.5 w-3.5 fill-current" />}
                      onClick={() => setPreviewVideo(featuredVideo)}
                    >
                      Preview &amp; Watch
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      leftIcon={<Plus className="h-3.5 w-3.5 text-[#e8b84b]" />}
                      onClick={() => setSelectedVideoForRoom(featuredVideo)}
                    >
                      Add to Room
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="p-8 flex flex-col items-center justify-center text-center h-full min-h-[280px]">
                <Compass className="h-8 w-8 text-[#656370] mb-3" />
                <p className="text-sm font-medium text-[#f4f2ed]">Explore Streaming Discovery</p>
                <p className="text-xs text-[#9e9ca8] mt-1 mb-4">Browse YouTube, Twitch, Vimeo, Dailymotion &amp; Archive.</p>
                <Button variant="primary" size="md" onClick={() => navigate('/discover')}>
                  Open Discover
                </Button>
              </div>
            )}
          </div>

          {/* Now Showing / Active Rooms Rail (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#121218] p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-editorial font-semibold text-[#f4f2ed]">Now Showing</h2>
                <p className="text-xs text-[#9e9ca8]">{rooms.length} active rooms</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="text-xs font-medium text-[#e8b84b] hover:text-[#f2c96b] inline-flex items-center gap-1 cursor-pointer"
              >
                All rooms <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {rooms.slice(0, 4).map((room) => (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => navigate(`/room/${room.code}`)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.06] hover:border-white/15 transition-colors text-left cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#30a46c] flex-shrink-0" />
                      <p className="text-sm font-medium text-[#f4f2ed] truncate group-hover:text-[#e8b84b] transition-colors">
                        {room.name}
                      </p>
                    </div>
                    <p className="text-[11px] font-mono text-[#656370] truncate">
                      {room.code} · {room.host?.displayName || 'Host'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs font-mono text-[#9e9ca8] flex items-center gap-1">
                      <Users className="h-3 w-3 text-[#e8b84b]" />
                      {room.participants?.length || 0}/{room.maxParticipants}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#656370] group-hover:text-[#e8b84b]" />
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Start Activity Pills */}
            <div className="pt-4 mt-4 border-t border-white/[0.08]">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#656370] mb-2">
                Start a session
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ACTIVITIES.map(({ activity, label, Icon }) => (
                  <button
                    key={activity}
                    type="button"
                    onClick={() => openCreateWithActivity(activity)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] hover:border-[#e8b84b]/40 text-xs text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
                  >
                    <Icon className="h-3.5 w-3.5 text-[#e8b84b]" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Friends Around ─────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-editorial font-semibold text-[#f4f2ed]">Friends Around</h2>
              <span className="text-xs font-mono text-[#30a46c]">{onlineFriends.length} online</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/friends')}
              className="text-xs font-medium text-[#9e9ca8] hover:text-[#f4f2ed] inline-flex items-center gap-1 cursor-pointer"
            >
              Manage squad <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {friends.slice(0, 4).map((friend) => (
              <div
                key={friend.id}
                className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121218] border border-white/[0.08]"
              >
                <Avatar user={friend} size="md" showStatus />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#f4f2ed] truncate">{friend.displayName}</p>
                  <p className="text-xs text-[#9e9ca8] truncate">
                    {friend.currentRoom ? (
                      <span className="text-[#e8b84b]">In {friend.currentRoom.name}</span>
                    ) : friend.status === 'online' ? (
                      'Online · Idle'
                    ) : friend.status === 'away' ? (
                      'Away'
                    ) : (
                      'Offline'
                    )}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Continue Watching (from localStorage history) ──────────── */}
        {recentMedia.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#e8b84b]" />
                <h2 className="text-lg font-editorial font-semibold text-[#f4f2ed]">Continue Watching</h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/recent')}
                className="text-xs font-medium text-[#9e9ca8] hover:text-[#f4f2ed] inline-flex items-center gap-1 cursor-pointer"
              >
                Full history <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentMedia.map((item) => (
                <div
                  key={`${item.url}-${item.watchedAt}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#121218] border border-white/[0.08] hover:border-white/20 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#e8b84b]">
                      {item.platform}
                    </span>
                    <p className="text-sm font-medium text-[#f4f2ed] truncate">{item.title}</p>
                    <p className="text-[11px] font-mono text-[#656370]">
                      {new Date(item.watchedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Play className="h-3 w-3" />}
                    onClick={() =>
                      setPreviewVideo({
                        id: item.url,
                        platform: (item.platform as DiscoveredVideoItem['platform']) || 'youtube',
                        title: item.title,
                        channel: item.platform,
                        thumbnail: '',
                        url: item.url,
                        duration: 'Recent',
                        category: 'Recent',
                        embeddable: true,
                      })
                    }
                  >
                    Watch
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ── Curated Streams ─────────────────────────────────────────── */}
        {secondaryVideos.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-editorial font-semibold text-[#f4f2ed]">Curated Tonight</h2>
                <p className="text-xs text-[#9e9ca8]">Click any stream to preview or launch a Watch Together room</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="text-xs font-medium text-[#e8b84b] hover:text-[#f2c96b] inline-flex items-center gap-1 cursor-pointer"
              >
                Explore Discover <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {secondaryVideos.map((video) => (
                <VideoCard
                  key={`${video.platform}-${video.id}`}
                  video={video}
                  variant="compact"
                  onWatchNow={(v) => setPreviewVideo(v)}
                  onAddToRoom={(v) => setSelectedVideoForRoom(v)}
                />
              ))}
            </div>
          </section>
        )}

        {/* ── Live Rooms Grid ─────────────────────────────────────────── */}
        {rooms.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-editorial font-semibold text-[#f4f2ed]">Open Rooms</h2>
              <button
                type="button"
                onClick={() => navigate('/discover')}
                className="text-xs font-medium text-[#9e9ca8] hover:text-[#f4f2ed] inline-flex items-center gap-1 cursor-pointer"
              >
                See all ({rooms.length}) <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rooms.slice(0, 3).map((room) => (
                <RoomCard key={room.id} room={room} onClick={(r) => navigate(`/room/${r.code}`)} />
              ))}
            </div>
          </section>
        )}
      </div>

      <CreateRoomModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateRoom={handleCreateRoom}
        initialActivity={createInitialActivity}
      />
      <JoinRoomModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoin={(code) => navigate(`/room/${code}`)}
      />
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
    </>
  );
}
