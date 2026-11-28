import { useState, useEffect, useMemo } from 'react';
import { UserPlus, ArrowRight, Circle, Search, Check, Sparkles, UserMinus, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { soundManager } from '../lib/soundEffects';
import { cn } from '../lib/cn';

interface Friend {
  id: string;
  displayName: string;
  username: string;
  status: 'online' | 'away' | 'offline';
  currentRoom?: { code: string; name: string };
}

const INITIAL_FRIENDS: Friend[] = [
  { id: 'u1', displayName: 'Stargazer', username: 'stargazer', status: 'online', currentRoom: { code: 'ZON-AX7K', name: 'Late Night Vibes 🌙' } },
  { id: 'u2', displayName: 'NeonPulse', username: 'neonpulse', status: 'online', currentRoom: { code: 'ZON-MQ9P', name: 'Cyber Cinema 🍿' } },
  { id: 'u3', displayName: 'RetroKing', username: 'retroking', status: 'online', currentRoom: { code: 'ZON-RB2F', name: 'Retro Arcade 🕹️' } },
  { id: 'u4', displayName: 'PixelArtisan', username: 'pixelartisan', status: 'away' },
  { id: 'u5', displayName: 'VoidWalker', username: 'voidwalker', status: 'offline' },
];

const SUGGESTED_FRIENDS = [
  { id: 's1', displayName: 'CyberValkyrie', username: 'valkyrie', status: 'online' as const },
  { id: 's2', displayName: 'SynthRider', username: 'synthrider', status: 'online' as const },
  { id: 's3', displayName: 'PixelDJ', username: 'pixeldj', status: 'away' as const },
  { id: 's4', displayName: 'GlitchMaster', username: 'glitchmaster', status: 'offline' as const },
];

type StatusFilter = 'all' | 'online' | 'away' | 'offline';

export function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>(() => {
    try {
      const saved = localStorage.getItem('zonic_friends');
      return saved ? JSON.parse(saved) : INITIAL_FRIENDS;
    } catch {
      return INITIAL_FRIENDS;
    }
  });
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [addedIds, setAddedIds] = useState<Set<string>>(() => new Set(friends.map((f) => f.id)));
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem('zonic_friends', JSON.stringify(friends));
    } catch {}
  }, [friends]);

  const filteredFriends = useMemo(() => {
    return friends.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (filterText.trim()) {
        const q = filterText.toLowerCase();
        return (
          f.displayName.toLowerCase().includes(q) ||
          f.username.toLowerCase().includes(q) ||
          f.currentRoom?.name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [friends, filterText, statusFilter]);

  const handleAddFriend = (s: { id: string; displayName: string; username: string; status: 'online' | 'away' | 'offline' }) => {
    if (addedIds.has(s.id) || friends.some((f) => f.id === s.id)) return;
    setAddedIds((prev) => new Set(prev).add(s.id));
    setFriends((prev) => [...prev, { ...s, currentRoom: undefined }]);
    soundManager.playScore();
  };

  const handleRemoveFriend = (id: string) => {
    setFriends((prev) => prev.filter((f) => f.id !== id));
    setAddedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleCustomAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const newFriend: Friend = {
      id: `u-${Date.now()}`,
      displayName: searchQuery.trim(),
      username: searchQuery.toLowerCase().replace(/\s+/g, '_'),
      status: 'online',
    };
    setFriends((prev) => [newFriend, ...prev]);
    setSearchQuery('');
    setIsAddModalOpen(false);
    soundManager.playScore();
  };

  const onlineCount = friends.filter((f) => f.status === 'online').length;

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 font-display tracking-wide">
            FRIENDS &amp; SQUAD
          </h1>
          <p className="text-xs text-[#9e9ca8] mt-1">
            {onlineCount} online · See which rooms your squad is in and jump in with one click.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          leftIcon={<UserPlus className="h-4 w-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add Friend
        </Button>
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Search friends by name, @handle, or room..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="flex items-center gap-1.5 bg-[#121218] p-1 rounded-xl border border-white/[0.08] self-start">
          {(['all', 'online', 'away', 'offline'] as StatusFilter[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-display font-bold capitalize transition-all cursor-pointer',
                statusFilter === s
                  ? 'bg-[#e8b84b] text-[#0b0b0f]'
                  : 'text-[#9e9ca8] hover:text-white hover:bg-violet-900/40'
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Friends list */}
      {filteredFriends.length > 0 ? (
        <div className="space-y-3">
          {filteredFriends.map((friend) => (
            <div
              key={friend.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#121218] border border-white/[0.08] hover:border-[#e8b84b]/40 transition-all"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar user={friend} size="lg" showStatus />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-100 truncate">
                      {friend.displayName}
                    </h3>
                    <span className="text-[11px] text-[#9e9ca8]">@{friend.username}</span>
                  </div>
                  {friend.currentRoom ? (
                    <p className="text-xs text-[#e8b84b] font-display flex items-center gap-1.5 mt-0.5 truncate">
                      <Circle className="h-2 w-2 fill-current flex-shrink-0" />
                      Hanging in: <span className="font-bold underline truncate">{friend.currentRoom.name}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 mt-0.5 capitalize">{friend.status}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {friend.currentRoom && (
                  <button
                    onClick={() => navigate(`/room/${friend.currentRoom?.code}`)}
                    className="px-4 py-2 rounded-xl bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] font-display font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#e8b84b]/20 transition-all cursor-pointer"
                  >
                    Join Room <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveFriend(friend.id)}
                  title="Remove friend"
                  className="p-2 rounded-xl bg-[#181821] hover:bg-rose-600/20 text-[#9e9ca8] hover:text-rose-400 border border-white/[0.08] hover:border-rose-500/40 transition-colors cursor-pointer"
                >
                  <UserMinus className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-[#121218] rounded-3xl border border-white/[0.08]">
          <Users className="h-10 w-10 text-[#9e9ca8] mb-3" />
          <h3 className="text-base font-bold text-slate-100 font-display">No friends match your filter</h3>
          <p className="text-xs text-[#9e9ca8] mt-1">Try clearing your search or adding someone to your squad.</p>
        </div>
      )}

      {/* Add Friend Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Friend to Squad"
      >
        <div className="space-y-5">
          <form onSubmit={handleCustomAdd} className="space-y-3">
            <label className="block text-xs font-bold text-[#9e9ca8] font-display">
              Add by Username or Handle
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9e9ca8]" />
                <input
                  type="text"
                  placeholder="e.g. stargirl or cyberpunk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#0b0b0f] border border-white/[0.08] rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-[#e8b84b] transition-all"
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!searchQuery.trim()}
              >
                Add
              </Button>
            </div>
          </form>

          {/* Suggested Squad Members */}
          <div className="border-t border-white/[0.08] pt-4 space-y-3">
            <span className="text-xs font-bold text-[#9e9ca8] font-display uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#e8b84b]" />
              Suggested Players in Lobby
            </span>
            <div className="space-y-2">
              {SUGGESTED_FRIENDS.map((s) => {
                const isAdded = addedIds.has(s.id);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#0b0b0f] border border-white/[0.08]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar user={s} size="sm" showStatus />
                      <div>
                        <p className="text-xs font-bold text-slate-100 font-display">{s.displayName}</p>
                        <p className="text-[10px] text-[#9e9ca8]">@{s.username}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAddFriend(s)}
                      disabled={isAdded}
                      className="px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: isAdded ? '#064e3b' : '#e8b84b',
                        color: isAdded ? '#6ee7b7' : '#0b0b0f',
                      }}
                    >
                      {isAdded ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                      <span>{isAdded ? 'Added' : 'Add'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
