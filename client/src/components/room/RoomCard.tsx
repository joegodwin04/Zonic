import { Users, Lock, Tv2, Gamepad2, Headphones, Monitor, Palette, ArrowUpRight } from 'lucide-react';
import type { Room } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { cn } from '../../lib/cn';

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  hangout: Headphones,
  'watch-together': Tv2,
  'screen-share': Monitor,
  games: Gamepad2,
  whiteboard: Palette,
};

const ACTIVITY_LABELS: Record<string, string> = {
  hangout: 'Lounge',
  'watch-together': 'Watch',
  'screen-share': 'Screen',
  games: 'Arcade',
  whiteboard: 'Canvas',
};

interface RoomCardProps {
  room: Room;
  onClick?: (room: Room) => void;
  className?: string;
}

export function RoomCard({ room, onClick, className }: RoomCardProps) {
  const Icon = ACTIVITY_ICONS[room.activity] || Headphones;
  const isFull = room.participants.length >= room.maxParticipants;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick?.(room)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(room); }}
      className={cn(
        'group relative bg-[#121218] border border-white/[0.08] rounded-xl p-4 cursor-pointer flex flex-col',
        'hover:border-white/20 hover:bg-[#181821]',
        'transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e8b84b]',
        isFull && 'opacity-70',
        className
      )}
    >
      {/* Top row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <Badge variant="amber">
          <Icon className="h-3 w-3 mr-1" />
          {ACTIVITY_LABELS[room.activity] || room.activity}
        </Badge>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-[#656370]">{room.code}</span>
          {room.isLocked && <Lock className="h-3.5 w-3.5 text-[#656370]" />}
          {isFull && <Badge variant="rose">Full</Badge>}
          <ArrowUpRight className="h-3.5 w-3.5 text-[#656370] group-hover:text-[#e8b84b] transition-colors" />
        </div>
      </div>

      {/* Room name */}
      <h3 className="font-semibold text-[#f4f2ed] text-base leading-snug group-hover:text-[#e8b84b] transition-colors line-clamp-1 mb-1">
        {room.name}
      </h3>

      {/* Description */}
      {room.description && (
        <p className="text-xs text-[#9e9ca8] line-clamp-2 leading-relaxed mb-3">
          {room.description}
        </p>
      )}

      {/* Tags */}
      {room.tags && room.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {room.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-[#9e9ca8] border border-white/[0.06]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <Avatar user={room.host} size="xs" />
          <span className="text-xs text-[#9e9ca8] truncate max-w-[110px]">
            {room.host?.displayName || 'Host'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-[#9e9ca8]">
          <div className="flex -space-x-1.5">
            {(room.participants || []).slice(0, 3).map((p) => (
              <Avatar key={p.userId} user={p.user} size="xs" className="ring-1 ring-[#121218]" />
            ))}
          </div>
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3 text-[#e8b84b]" />
            {room.participants?.length || 0}/{room.maxParticipants}
          </span>
        </div>
      </div>
    </div>
  );
}
