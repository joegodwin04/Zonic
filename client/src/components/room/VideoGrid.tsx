import { ParticipantVideoTile } from './ParticipantVideoTile';
import type { RoomParticipant, User } from '../../types';

interface VideoGridProps {
  participants: RoomParticipant[];
  currentUser: User;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  isMicOn: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  speakingUsers?: Map<string, boolean>;
}

export function VideoGrid({
  participants,
  currentUser,
  localStream,
  remoteStreams,
  isMicOn,
  isCameraOn,
  isScreenSharing,
  speakingUsers,
}: VideoGridProps) {
  const allCount = participants.length + 1;
  const gridCols =
    allCount === 1
      ? 'grid-cols-1 max-w-2xl'
      : allCount === 2
      ? 'grid-cols-1 sm:grid-cols-2 max-w-4xl'
      : allCount <= 4
      ? 'grid-cols-1 sm:grid-cols-2 max-w-4xl'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl';

  return (
    <div className="flex-1 p-4 flex items-center justify-center bg-[#0b0b0f] overflow-y-auto">
      <div className={`grid ${gridCols} gap-3 w-full`}>
        {/* Local Video / Avatar Tile */}
        <ParticipantVideoTile
          user={currentUser}
          stream={localStream}
          isLocal
          isMicOn={isMicOn}
          isCameraOn={isCameraOn}
          isScreenSharing={isScreenSharing}
          isSpeaking={!!speakingUsers?.get(currentUser.id)}
        />

        {/* Remote Participants */}
        {participants.map((p) => (
          <ParticipantVideoTile
            key={p.userId}
            user={p.user}
            stream={p.socketId ? remoteStreams.get(p.socketId) || null : null}
            isHost={p.role === 'host'}
            isMicOn={p.isMicOn}
            isCameraOn={p.isCameraOn}
            isScreenSharing={p.isScreenSharing}
            isSpeaking={!!speakingUsers?.get(p.userId)}
          />
        ))}
      </div>
    </div>
  );
}
