import { ServerCrash, RefreshCw, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from './Button';

interface BackendUnavailableScreenProps {
  error?: string | null;
  onRetry: () => void;
  onContinueGuest?: () => void;
}

export function BackendUnavailableScreen({
  error,
  onRetry,
  onContinueGuest,
}: BackendUnavailableScreenProps) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-[#f4f2ed] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#121218] border border-white/10 rounded-xl p-8 text-center">
        <div className="inline-flex items-center justify-center h-12 w-12 rounded-xl bg-[#e8b84b]/10 border border-[#e8b84b]/30 text-[#e8b84b] mb-5">
          <ServerCrash className="h-6 w-6" />
        </div>

        <h2 className="text-xl font-editorial font-semibold text-[#f4f2ed] mb-2">
          Backend Offline or Unreachable
        </h2>

        <p className="text-xs text-[#9e9ca8] leading-relaxed mb-4">
          Zonic could not reach the backend server at{' '}
          <code className="text-[#e8b84b] font-mono px-1.5 py-0.5 rounded bg-[#181821]">
            http://localhost:5000
          </code>
          . Please verify that the backend process is running.
        </p>

        {error && (
          <div className="mb-6 px-3 py-2 rounded-lg bg-[#0b0b0f] border border-white/10 text-[11px] font-mono text-[#e8b84b] text-left truncate">
            {error}
          </div>
        )}

        <div className="space-y-2.5">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={onRetry}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Retry Connection
          </Button>

          {onContinueGuest ? (
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={onContinueGuest}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Continue with Guest Session
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={() => navigate('/welcome')}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Go to Welcome Page
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
