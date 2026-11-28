import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home, Compass, Users, Clock, Settings, Plus, Hash, ArrowLeft, LogOut, X, Tv2, Search, Radio, Menu,
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ZonicLogo } from '../ui/ZonicLogo';
import { CreateRoomModal } from '../room/CreateRoomModal';
import { JoinRoomModal } from '../room/JoinRoomModal';
import { CommandPalette } from './CommandPalette';
import { VideoPreviewModal } from '../discovery/VideoPreviewModal';
import type { DiscoveredVideoItem } from '../discovery/VideoCard';
import { createRoomApi, fetchRoom } from '../../lib/api';
import { getRecentRooms, removeRecentRoom, type RecentRoomEntry } from '../../lib/recentHistory';
import { useAuth } from '../../contexts/AuthContext';
import type { RoomActivity, RoomVisibility } from '../../types';
import { cn } from '../../lib/cn';

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Home, end: true },
  { to: '/discover', label: 'Discover', Icon: Compass, end: false },
  { to: '/rooms', label: 'My Rooms', Icon: Tv2, end: false },
  { to: '/friends', label: 'Friends', Icon: Users, end: false },
  { to: '/recent', label: 'Recent', Icon: Clock, end: false },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Lounge',
  '/discover': 'Discover',
  '/rooms': 'My Rooms',
  '/friends': 'Friends',
  '/recent': 'Recent Activity',
  '/settings': 'Settings',
};

export function AppShell({ children }: AppShellProps) {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [palettePreviewVideo, setPalettePreviewVideo] = useState<DiscoveredVideoItem | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const canGoBack = location.pathname !== '/';
  const { user, logout } = useAuth();
  const currentUser = user || {
    id: 'guest',
    username: 'guest',
    displayName: 'Guest',
    status: 'offline' as const,
    isGuest: true,
    createdAt: '',
  };

  const [recentRoom, setRecentRoom] = useState<RecentRoomEntry | undefined>(() => getRecentRooms()[0]);

  // Verify last room still exists on route change
  useEffect(() => {
    const latest = getRecentRooms()[0];
    if (!latest) {
      setRecentRoom(undefined);
      return;
    }
    fetchRoom(latest.code).then((room) => {
      if (room) {
        setRecentRoom(latest);
      } else {
        removeRecentRoom(latest.code);
        setRecentRoom(getRecentRooms()[0]);
      }
    });
  }, [location.pathname]);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [location.pathname]);

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleCreateRoom = async (data: {
    name: string;
    activity: RoomActivity;
    visibility: RoomVisibility;
    maxParticipants: number;
    description?: string;
  }) => {
    const room = await createRoomApi({
      name: data.name,
      activity: data.activity,
      visibility: data.visibility,
      maxParticipants: data.maxParticipants,
      description: data.description,
      host: currentUser,
    });
    navigate(`/room/${room.code}`);
  };

  const handleJoinRoom = (code: string) => {
    navigate(`/room/${code}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Zonic';

  return (
    <div className="flex h-screen bg-[#0b0b0f] text-[#f4f2ed] overflow-hidden font-sans">
      {/* ── Sidebar Rail (Desktop + Mobile Drawer) ─────────────────────── */}
      <aside
        className={cn(
          'flex flex-col w-60 flex-shrink-0 bg-[#121218] border-r border-white/[0.08]',
          'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:transition-transform max-lg:duration-200',
          isMobileNavOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-white/[0.08]">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="cursor-pointer text-left focus:outline-none"
          >
            <ZonicLogo size="md" showTagline />
          </button>
          <button
            type="button"
            onClick={() => setIsMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Room Actions */}
        <div className="p-3 space-y-2 border-b border-white/[0.08]">
          <Button
            variant="primary"
            size="md"
            className="w-full justify-center"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            Create Room
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="w-full justify-center"
            leftIcon={<Hash className="h-3.5 w-3.5 text-[#e8b84b]" />}
            onClick={() => setIsJoinOpen(true)}
          >
            Join by Code
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-0.5" aria-label="Primary">
          <p className="px-3 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-[#656370]">
            Lounge
          </p>
          {NAV_ITEMS.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-white/[0.08] text-[#f4f2ed]'
                    : 'text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.04]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#e8b84b]" />
                  )}
                  <Icon
                    className={cn(
                      'h-4 w-4 flex-shrink-0',
                      isActive ? 'text-[#e8b84b]' : 'text-[#656370]'
                    )}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <div className="pt-5">
            <p className="px-3 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-[#656370]">
              Account
            </p>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-white/[0.08] text-[#f4f2ed]'
                    : 'text-[#9e9ca8] hover:text-[#f4f2ed] hover:bg-white/[0.04]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-[#e8b84b]" />
                  )}
                  <Settings
                    className={cn(
                      'h-4 w-4 flex-shrink-0',
                      isActive ? 'text-[#e8b84b]' : 'text-[#656370]'
                    )}
                  />
                  <span>Settings</span>
                </>
              )}
            </NavLink>
          </div>

          {/* Return to Last Room quick pill */}
          {recentRoom && (
            <div className="pt-5">
              <p className="px-3 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-[#656370]">
                Last Room
              </p>
              <button
                type="button"
                onClick={() => navigate(`/room/${recentRoom.code}`)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/[0.08] text-left transition-colors cursor-pointer"
              >
                <Radio className="h-3.5 w-3.5 text-[#30a46c] flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#f4f2ed] truncate">{recentRoom.name}</p>
                  <p className="text-[10px] font-mono text-[#656370]">{recentRoom.code}</p>
                </div>
              </button>
            </div>
          )}
        </nav>

        {/* User footer */}
        <div className="p-3 border-t border-white/[0.08]">
          <div className="flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg">
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer hover:opacity-90"
            >
              <Avatar user={currentUser} size="sm" showStatus />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#f4f2ed] truncate">
                  {currentUser.displayName}
                </p>
                <p className="text-[11px] font-mono text-[#30a46c] truncate">
                  Online
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-md text-[#656370] hover:text-[#e5484d] hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile nav backdrop */}
      {isMobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* ── Main Content Area ──────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 flex-shrink-0 flex items-center justify-between gap-3 px-4 md:px-6 border-b border-white/[0.08] bg-[#0b0b0f] z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              className="lg:hidden text-[#9e9ca8] hover:text-[#f4f2ed] p-1.5 rounded-md hover:bg-white/[0.06] cursor-pointer"
              onClick={() => setIsMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {canGoBack && (
              <button
                type="button"
                onClick={() => {
                  if (window.history.length > 1) navigate(-1);
                  else navigate('/');
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#121218] hover:bg-[#181821] text-[#9e9ca8] hover:text-[#f4f2ed] border border-white/[0.08] text-xs font-medium transition-colors cursor-pointer"
                title="Back"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <span className="text-sm font-medium text-[#f4f2ed] truncate">
              {pageTitle}
            </span>
          </div>

          {/* Command Palette Trigger */}
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#121218] hover:bg-[#181821] border border-white/[0.08] hover:border-white/15 text-xs text-[#9e9ca8] transition-colors cursor-pointer w-full max-w-xs sm:max-w-sm"
          >
            <Search className="h-3.5 w-3.5 text-[#656370] flex-shrink-0" />
            <span className="flex-1 text-left truncate">Search rooms, streams, commands…</span>
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-[#0b0b0f] border border-white/10 text-[10px] font-mono text-[#656370]">
              Ctrl K
            </kbd>
          </button>

          {/* Right controls */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 pl-2 cursor-pointer hover:opacity-90"
              aria-label="Account settings"
            >
              <Avatar user={currentUser} size="sm" showStatus />
            </button>
          </div>
        </header>

        {/* Scrollable Page Content (extra bottom padding on mobile for bottom nav) */}
        <main className="flex-1 overflow-y-auto pb-16 lg:pb-0">{children}</main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          aria-label="Mobile Navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-[#121218] border-t border-white/[0.08] flex items-center justify-around px-2"
        >
          {NAV_ITEMS.slice(0, 4).map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium transition-colors',
                  isActive ? 'text-[#e8b84b]' : 'text-[#9e9ca8]'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
          {recentRoom ? (
            <button
              type="button"
              onClick={() => navigate(`/room/${recentRoom.code}`)}
              className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium text-[#30a46c] cursor-pointer"
            >
              <Radio className="h-4 w-4" />
              <span>Room</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-md text-[10px] font-medium text-[#e8b84b] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>New</span>
            </button>
          )}
        </nav>
      </div>

      {/* Modals & Palette */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onOpenCreateRoom={() => setIsCreateOpen(true)}
        onOpenJoinRoom={() => setIsJoinOpen(true)}
        onPreviewVideo={(v) => setPalettePreviewVideo(v)}
      />
      <CreateRoomModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateRoom={handleCreateRoom}
      />
      <JoinRoomModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoin={handleJoinRoom}
      />
      <VideoPreviewModal
        isOpen={!!palettePreviewVideo}
        video={palettePreviewVideo}
        onClose={() => setPalettePreviewVideo(null)}
      />
    </div>
  );
}
