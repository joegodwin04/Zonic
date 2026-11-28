import { useState, useEffect, useMemo } from 'react';
import { Plus, FolderOpen, Search, Trash2, Compass } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { RoomCard } from '../components/room/RoomCard';
import { CreateRoomModal } from '../components/room/CreateRoomModal';
import { createRoomApi, endRoomApi, fetchRoom } from '../lib/api';
import { removeRecentRoom } from '../lib/recentHistory';
import { useAuth } from '../contexts/AuthContext';
import { MOCK_ME } from '../lib/mockData';
import type { Room, RoomActivity, RoomVisibility } from '../types';

export function MyRoomsPage() {
  const { user } = useAuth();
  const currentUser = user || MOCK_ME;
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [myRooms, setMyRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem('zonic_my_rooms');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [];
  });
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.setItem('zonic_my_rooms', JSON.stringify(myRooms));
  }, [myRooms]);

  const filteredRooms = useMemo(() => {
    if (!search.trim()) return myRooms;
    const q = search.toLowerCase();
    return myRooms.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.activity.toLowerCase().includes(q)
    );
  }, [myRooms, search]);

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
    setMyRooms((prev) => [room, ...prev]);
    navigate(`/room/${room.code}`);
  };

  const handleRemoveRoom = async (room: Room) => {
    try {
      await endRoomApi(room.code);
    } catch {
      // Room may already be ended/expired on server
    }
    removeRecentRoom(room.code);
    setMyRooms((prev) => prev.filter((r) => r.id !== room.id));
  };

  const handleOpenRoom = async (room: Room) => {
    const live = await fetchRoom(room.code);
    if (!live) {
      removeRecentRoom(room.code);
      setMyRooms((prev) => prev.filter((r) => r.id !== room.id));
      return;
    }
    navigate(`/room/${live.code}`);
  };

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6 font-sans">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-100 font-display tracking-wide">
              MY MANAGED ROOMS
            </h1>
            <p className="text-xs text-[#9e9ca8] mt-1">
              Virtual rooms you have launched or actively host.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<Compass className="h-4 w-4 text-[#e8b84b]" />}
              onClick={() => navigate('/discover')}
            >
              Browse Public
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setIsCreateOpen(true)}
            >
              Create Room
            </Button>
          </div>
        </div>

        {myRooms.length > 0 && (
          <Input
            placeholder="Filter your rooms by name, code, or activity..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftElement={<Search className="h-4 w-4" />}
          />
        )}

        {filteredRooms.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRooms.map((room) => (
              <div key={room.id} className="relative group">
                <RoomCard room={room} onClick={handleOpenRoom} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveRoom(room);
                  }}
                  title="End & Delete Room"
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg bg-[#0b0b0f]/90 hover:bg-[#e5484d] text-[#9e9ca8] hover:text-white border border-white/[0.08] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : myRooms.length > 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center bg-[#121218] rounded-3xl border border-white/[0.08]">
            <Search className="h-8 w-8 text-[#9e9ca8] mb-3" />
            <h3 className="text-base font-bold text-slate-100 font-display">No matching rooms</h3>
            <p className="text-xs text-[#9e9ca8] mt-1">Try a different search term.</p>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center bg-[#121218] rounded-3xl border border-white/[0.08] px-4">
            <div className="h-20 w-20 rounded-3xl bg-[#260852] border border-white/[0.08] flex items-center justify-center mb-6 shadow-xl">
              <FolderOpen className="h-10 w-10 text-[#e8b84b]" />
            </div>
            <h3 className="text-lg font-bold text-slate-100 font-display">No custom rooms launched yet</h3>
            <p className="text-xs text-[#9e9ca8] mt-2 max-w-xs leading-relaxed">
              Create your own dedicated hangout room to host watch parties, game duels, and video lounges.
            </p>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              className="mt-6"
              onClick={() => setIsCreateOpen(true)}
            >
              Launch Your First Room
            </Button>
          </div>
        )}
      </div>

      <CreateRoomModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreateRoom={handleCreateRoom} />
    </>
  );
}
