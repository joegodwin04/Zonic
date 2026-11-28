import { ZonicLogo } from './ZonicLogo';

interface AuthLoadingScreenProps {
  message?: string;
}

export function AuthLoadingScreen({
  message = 'Connecting to Zonic…',
}: AuthLoadingScreenProps) {
  return (
    <div className="min-h-screen bg-[#0b0b0f] flex flex-col items-center justify-center p-4">
      <div className="text-center space-y-5">
        <div className="flex justify-center">
          <ZonicLogo size="lg" />
        </div>
        <div className="flex items-center justify-center gap-2 text-[#9e9ca8] text-xs font-mono">
          <span className="h-2 w-2 rounded-full bg-[#e8b84b] animate-pulse" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}
