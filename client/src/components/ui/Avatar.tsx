// Avatar component — renders user initials or profile picture with speaking animation
import { cn } from '../../lib/cn';

interface AvatarUser {
  displayName: string;
  avatarUrl?: string;
  status?: 'online' | 'away' | 'offline';
}

interface AvatarProps {
  user: AvatarUser;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  isSpeaking?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

const STATUS_SIZES = {
  xs: 'h-1.5 w-1.5',
  sm: 'h-2 w-2',
  md: 'h-2.5 w-2.5',
  lg: 'h-3 w-3',
  xl: 'h-3.5 w-3.5',
};

const STATUS_COLORS = {
  online: 'bg-[#30a46c]',
  away: 'bg-[#e8b84b]',
  offline: 'bg-[#656370]',
};

function getInitials(name: string): string {
  if (!name) return 'Z';
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getAvatarColor(name: string): string {
  const colors = [
    'bg-[#232332] text-[#e8b84b]',
    'bg-[#1c2536] text-[#9eb4ff]',
    'bg-[#1a2923] text-[#5bb98c]',
    'bg-[#2b2025] text-[#f4a6b8]',
    'bg-[#2a241b] text-[#e8b84b]',
  ];
  let hash = 0;
  for (let i = 0; i < (name?.length || 0); i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({ user, size = 'md', showStatus = false, isSpeaking = false, className }: AvatarProps) {
  const color = getAvatarColor(user?.displayName || 'User');
  const initials = getInitials(user?.displayName || 'User');

  return (
    <div
      className={cn(
        'relative inline-block flex-shrink-0 transition-transform duration-150',
        isSpeaking && 'scale-105',
        className
      )}
    >
      {user?.avatarUrl ? (
        <img
          src={user.avatarUrl}
          alt={user.displayName}
          className={cn(
            SIZE_CLASSES[size],
            'rounded-full object-cover transition-all duration-150',
            isSpeaking
              ? 'ring-2 ring-[#e8b84b]'
              : 'ring-1 ring-white/15'
          )}
        />
      ) : (
        <div
          className={cn(
            SIZE_CLASSES[size],
            'rounded-full flex items-center justify-center font-semibold select-none transition-all duration-150',
            isSpeaking
              ? 'ring-2 ring-[#e8b84b]'
              : 'ring-1 ring-white/15',
            color
          )}
        >
          {initials}
        </div>
      )}

      {showStatus && user?.status && (
        <span
          className={cn(
            STATUS_SIZES[size],
            STATUS_COLORS[user.status] ?? STATUS_COLORS.offline,
            'absolute bottom-0 right-0 rounded-full border-2 border-[#0b0b0f]'
          )}
        />
      )}
    </div>
  );
}
