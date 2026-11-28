import { useState, useEffect } from 'react';
import { Clock, ArrowRight, Tv2, Trash2, Compass, Play, AlertCircle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { PlatformBadge, type SupportedPlatform } from '../components/discovery/PlatformBadge';
import { fetchRoom } from '../lib/api';
import {
  getRecentRooms,
  getRecentMedia,
  clearRecentRooms,
  clearRecentMedia,
  removeRecentRoom,
  type RecentRoomEntry,
  type RecentMediaEntry,
} from '../lib/recentHistory';
import { cn } from '../lib/cn';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function RecentPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'rooms' | 'media'>('rooms');
  const [recentRooms, setRecentRooms] = useState<RecentRoomEntry[]>(() => getRecentRooms());
  const [recentMedia, setRecentMedia] = useState<RecentMediaEntry[]>(() => getRecentMedia());
  const [checkingCode, setCheckingCode] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Prune any deleted/ended rooms from Recent History on mount
  useEffect(() => {
    let active = true;
    const entries = getRecentRooms();
    if (entries.length === 0) return;

    Promise.all(
      entries.map(async (entry) => {
        const room = await fetchRoom(entry.code);
        return room ? entry : null;
      })
    ).then((results) => {
      if (!active) return;
      const valid: RecentRoomEntry[] = [];
      entries.forEach((entry, idx) => {
        if (results[idx]) {
          valid.push(entry);
        } else {
          removeRecentRoom(entry.code);
        }
      });
      setRecentRooms(valid);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleClear = () => {
    if (tab === 'rooms') {
      clearRecentRooms();
      setRecentRooms([]);
    } else {
      clearRecentMedia();
      setRecentMedia([]);
    }
  };

  const handleRejoinRoom = async (entry: RecentRoomEntry) => {
    setStatusMessage(null);
    setCheckingCode(entry.code);
    try {
      const room = await fetchRoom(entry.code);
      if (!room) {
        removeRecentRoom(entry.code);
        setRecentRooms((prev) => prev.filter((r) => r.code !== entry.code));
        setStatusMessage(`Room "${entry.name}" (${entry.code}) is no longer available and was removed from your history.`);
        return;
      }
      if (room.isLocked) {
        setStatusMessage(`Room "${room.name}" is currently locked by the host.`);
        return;
      }
      if (room.participants.length >= room.maxParticipants) {
        setStatusMessage(`Room "${room.name}" is currently full.`);
        return;
      }
      navigate(`/room/${room.code}`);
    } catch {
      setStatusMessage('Unable to verify room availability. Please try again.');
    } finally {
      setCheckingCode(null);
    }
  };

  const handleWatchAgain = async (m: RecentMediaEntry) => {
    setStatusMessage(null);
    const room = await fetchRoom(m.roomCode);
    if (!room) {
      removeRecentRoom(m.roomCode);
      setRecentRooms((prev) => prev.filter((r) => r.code !== m.roomCode));
      setStatusMessage(`Room ${m.roomCode} has ended. Start a new room from Discover to watch "${m.title}".`);
      return;
    }
    const sp = new URLSearchParams({ url: m.url, title: m.title, activity: 'watch-together' });
    navigate(`/room/${room.code}?${sp.toString()}`);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-6 md:py-8 space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#e8b84b] text-[#0b0b0f] flex items-center justify-center font-bold">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-editorial font-semibold text-[#f4f2ed]">
              Recent Activity
            </h1>
            <p className="text-xs text-[#9e9ca8] mt-0.5">
              Active rooms you visited and recently watched streams.
            </p>
          </div>
        </div>

        {((tab === 'rooms' && recentRooms.length > 0) || (tab === 'media' && recentMedia.length > 0)) && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#e5484d]" />}
            onClick={handleClear}
            className="text-[#e5484d] hover:text-[#ff8589]"
          >
            Clear {tab === 'rooms' ? 'Rooms' : 'Media'} History
          </Button>
        )}
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#e8b84b]/10 border border-[#e8b84b]/35 text-xs text-[#f4f2ed]">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 text-[#e8b84b] flex-shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="p-1 text-[#9e9ca8] hover:text-[#f4f2ed] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-[#121218] p-1 rounded-lg border border-white/[0.08] w-fit">
        <button
          type="button"
          onClick={() => setTab('rooms')}
          className={cn(
            'px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
            tab === 'rooms' ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold' : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
          )}
        >
          Visited Rooms ({recentRooms.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('media')}
          className={cn(
            'px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
            tab === 'media' ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold' : 'text-[#9e9ca8] hover:text-[#f4f2ed]'
          )}
        >
          Watched Media ({recentMedia.length})
        </button>
      </div>

      {/* Rooms List */}
      {tab === 'rooms' && (
        recentRooms.length > 0 ? (
          <div className="space-y-2.5">
            {recentRooms.map((entry) => (
              <div
                key={entry.code}
                onClick={() => handleRejoinRoom(entry)}
                className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#121218] border border-white/[0.08] hover:border-white/20 hover:bg-[#181821] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="hidden sm:flex px-2.5 py-1 rounded-md bg-[#0b0b0f] border border-white/[0.08] text-[11px] font-mono text-[#e8b84b] flex-shrink-0">
                    {formatRelativeTime(entry.visitedAt)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#f4f2ed] truncate group-hover:text-[#e8b84b] transition-colors">
                      {entry.name}
                    </h3>
                    <p className="text-xs text-[#9e9ca8] mt-0.5 font-mono">
                      <span className="text-[#e8b84b]">{entry.code}</span> · {entry.activity}
                      {entry.hostName ? ` · Host: ${entry.hostName}` : ''}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#181821] border border-white/[0.08] text-[#e8b84b] text-xs font-medium group-hover:bg-[#e8b84b] group-hover:text-[#0b0b0f] transition-colors flex-shrink-0">
                  {checkingCode === entry.code ? 'Checking…' : 'Rejoin'} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#121218] rounded-xl border border-white/[0.08] px-4">
            <Clock className="h-8 w-8 text-[#656370] mb-3" />
            <h3 className="text-base font-editorial font-semibold text-[#f4f2ed]">No active recent rooms</h3>
            <p className="text-xs text-[#9e9ca8] mt-1 max-w-xs">
              Active rooms you join or create will appear here. Ended rooms are automatically removed.
            </p>
            <Button
              variant="primary"
              size="md"
              className="mt-5"
              leftIcon={<Compass className="h-4 w-4" />}
              onClick={() => navigate('/discover')}
            >
              Discover Rooms
            </Button>
          </div>
        )
      )}

      {/* Watched Media List */}
      {tab === 'media' && (
        recentMedia.length > 0 ? (
          <div className="space-y-2.5">
            {recentMedia.map((m) => (
              <div
                key={`${m.url}-${m.watchedAt}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#121218] border border-white/[0.08] hover:border-white/20 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <PlatformBadge platform={(m.platform as SupportedPlatform) || 'direct'} />
                    <span className="text-[11px] font-mono text-[#656370]">
                      {formatRelativeTime(m.watchedAt)} · Room {m.roomCode}
                    </span>
                  </div>
                  <h3 className="text-sm font-medium text-[#f4f2ed] truncate">
                    {m.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleWatchAgain(m)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center flex-shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Watch Again
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-[#121218] rounded-xl border border-white/[0.08] px-4">
            <Tv2 className="h-8 w-8 text-[#656370] mb-3" />
            <h3 className="text-base font-editorial font-semibold text-[#f4f2ed]">No watched streams yet</h3>
            <p className="text-xs text-[#9e9ca8] mt-1 max-w-xs">
              Videos you play in Watch Together rooms will show up here.
            </p>
            <Button
              variant="primary"
              size="md"
              className="mt-5"
              leftIcon={<Compass className="h-4 w-4" />}
              onClick={() => navigate('/discover')}
            >
              Discover Streams
            </Button>
          </div>
        )
      )}
    </div>
  );
}
