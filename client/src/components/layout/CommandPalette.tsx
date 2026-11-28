import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, Home, Compass, Tv2, Users, Clock, Settings,
  Plus, Hash, Play, ArrowRight, Command,
} from 'lucide-react';
import { fetchRooms, discoverVideosApi } from '../../lib/api';
import type { Room } from '../../types';
import type { DiscoveredVideoItem } from '../discovery/VideoCard';
import { cn } from '../../lib/cn';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCreateRoom: () => void;
  onOpenJoinRoom: () => void;
  onPreviewVideo?: (video: DiscoveredVideoItem) => void;
}

interface PaletteItem {
  id: string;
  group: 'Actions' | 'Navigation' | 'Active Rooms' | 'Streams';
  label: string;
  subtitle?: string;
  shortcut?: string;
  Icon: React.ElementType;
  action: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onOpenCreateRoom,
  onOpenJoinRoom,
  onPreviewVideo,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [videos, setVideos] = useState<DiscoveredVideoItem[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);

    fetchRooms().then((r) => setRooms(r || [])).catch(() => {});
    discoverVideosApi().then((resp) => setVideos(resp.data || [])).catch(() => {});
  }, [isOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const base: PaletteItem[] = [
      {
        id: 'act-create',
        group: 'Actions',
        label: 'Create a Room',
        subtitle: 'Start a Watch Together, Arcade, or Lounge session',
        Icon: Plus,
        action: () => { onClose(); onOpenCreateRoom(); },
      },
      {
        id: 'act-join',
        group: 'Actions',
        label: 'Join Room by Code',
        subtitle: 'Enter a ZON-XXXX invite code',
        Icon: Hash,
        action: () => { onClose(); onOpenJoinRoom(); },
      },
      {
        id: 'nav-home',
        group: 'Navigation',
        label: 'Home Dashboard',
        subtitle: 'Featured shows, active rooms & friends',
        shortcut: 'G H',
        Icon: Home,
        action: () => { onClose(); navigate('/'); },
      },
      {
        id: 'nav-discover',
        group: 'Navigation',
        label: 'Discover Streams & Rooms',
        subtitle: 'Browse YouTube, Twitch, Vimeo, Dailymotion & Archive',
        shortcut: 'G D',
        Icon: Compass,
        action: () => { onClose(); navigate('/discover'); },
      },
      {
        id: 'nav-rooms',
        group: 'Navigation',
        label: 'My Rooms',
        subtitle: 'Saved & created rooms',
        Icon: Tv2,
        action: () => { onClose(); navigate('/rooms'); },
      },
      {
        id: 'nav-friends',
        group: 'Navigation',
        label: 'Friends & Squad',
        subtitle: 'See who is online and watching',
        Icon: Users,
        action: () => { onClose(); navigate('/friends'); },
      },
      {
        id: 'nav-recent',
        group: 'Navigation',
        label: 'Recent History',
        subtitle: 'Continue watching & recently visited rooms',
        Icon: Clock,
        action: () => { onClose(); navigate('/recent'); },
      },
      {
        id: 'nav-settings',
        group: 'Navigation',
        label: 'Profile & Settings',
        subtitle: 'Account, audio/video devices & preferences',
        Icon: Settings,
        action: () => { onClose(); navigate('/settings'); },
      },
    ];

    const roomItems: PaletteItem[] = rooms.slice(0, 6).map((room) => ({
      id: `room-${room.code}`,
      group: 'Active Rooms',
      label: room.name,
      subtitle: `${room.code} · ${room.participants.length}/${room.maxParticipants} watching`,
      Icon: Tv2,
      action: () => { onClose(); navigate(`/room/${room.code}`); },
    }));

    const videoItems: PaletteItem[] = videos.slice(0, 8).map((video) => ({
      id: `vid-${video.platform}-${video.id}`,
      group: 'Streams',
      label: video.title,
      subtitle: `${video.platform.toUpperCase()} · ${video.channel}`,
      Icon: Play,
      action: () => {
        onClose();
        if (onPreviewVideo) {
          onPreviewVideo(video);
        } else {
          navigate('/discover');
        }
      },
    }));

    const all = [...base, ...roomItems, ...videoItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 12);

    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query, rooms, videos, navigate, onClose, onOpenCreateRoom, onOpenJoinRoom, onPreviewVideo]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (items.length > 0 ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, items, activeIndex, onClose]);

  if (!isOpen) return null;

  // Group items preserving order
  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-[12vh] px-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="fixed inset-0 bg-black/75" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className="relative w-full max-w-xl bg-[#121218] border border-white/15 rounded-xl shadow-2xl shadow-black/80 overflow-hidden"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.08]">
          <Search className="h-4 w-4 text-[#9e9ca8] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search rooms, streams, or jump to a page…"
            className="flex-1 bg-transparent text-sm text-[#f4f2ed] placeholder-[#656370] focus:outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border border-white/10 bg-[#181821] text-[10px] font-mono text-[#9e9ca8]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#9e9ca8]">No matching commands, rooms, or streams.</p>
              <p className="text-xs text-[#656370] mt-1 font-mono">Try searching for "YouTube", "Discover", or a room code.</p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group} className="mb-2 last:mb-0">
                <p className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider text-[#656370]">
                  {group}
                </p>
                {items
                  .filter((i) => i.group === group)
                  .map((item) => {
                    const idx = items.indexOf(item);
                    const isSelected = idx === activeIndex;
                    const Icon = item.Icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={item.action}
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer',
                          isSelected ? 'bg-[#181821] text-[#f4f2ed]' : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
                        )}
                      >
                        <div
                          className={cn(
                            'h-7 w-7 rounded-md flex items-center justify-center flex-shrink-0 border',
                            isSelected
                              ? 'bg-[#e8b84b]/15 border-[#e8b84b]/40 text-[#e8b84b]'
                              : 'bg-white/[0.04] border-white/[0.06] text-[#9e9ca8]'
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{item.label}</p>
                          {item.subtitle && (
                            <p className="text-[11px] text-[#656370] truncate">{item.subtitle}</p>
                          )}
                        </div>
                        {item.shortcut ? (
                          <kbd className="text-[10px] font-mono text-[#656370] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
                            {item.shortcut}
                          </kbd>
                        ) : (
                          isSelected && <ArrowRight className="h-3.5 w-3.5 text-[#e8b84b] flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-white/[0.08] bg-[#0b0b0f]/60 text-[11px] font-mono text-[#656370]">
          <span className="flex items-center gap-1.5">
            <Command className="h-3 w-3" /> Console Palette
          </span>
          <span>↑↓ Navigate · ↵ Select · Esc Close</span>
        </div>
      </div>
    </div>
  );
}
