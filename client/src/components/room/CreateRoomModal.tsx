import { useState, useEffect } from 'react';
import {
  Tv2, Gamepad2, Monitor, Headphones, Globe, Lock, ChevronRight, Palette,
  ArrowLeft, X
} from 'lucide-react';
import type { RoomActivity, RoomVisibility } from '../../types';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: (data: {
    name: string;
    activity: RoomActivity;
    visibility: RoomVisibility;
    maxParticipants: number;
    description?: string;
  }) => Promise<void> | void;
  initialActivity?: RoomActivity;
  initialName?: string;
  initialDescription?: string;
}

const ACTIVITIES: {
  value: RoomActivity;
  label: string;
  description: string;
  Icon: React.ElementType;
}[] = [
  {
    value: 'watch-together',
    label: 'Watch Together',
    description: 'Synchronized YouTube, web streams & local video uploads',
    Icon: Tv2,
  },
  {
    value: 'games',
    label: 'Retro Arcade',
    description: 'Play multiplayer Pong & cyber games together',
    Icon: Gamepad2,
  },
  {
    value: 'whiteboard',
    label: 'Shared Canvas',
    description: 'Draw, sketch, and collaborate live on canvas',
    Icon: Palette,
  },
  {
    value: 'hangout',
    label: 'Virtual Cinema Theatre',
    description: 'Atmospheric theatre with cinema screen, couch & voice lounge',
    Icon: Headphones,
  },
  {
    value: 'screen-share',
    label: 'Screen Share',
    description: 'Stream desktop, window, or browser tab to room',
    Icon: Monitor,
  },
];

type Step = 'activity' | 'details';

export function CreateRoomModal({
  isOpen,
  onClose,
  onCreateRoom,
  initialActivity,
  initialName,
  initialDescription,
}: CreateRoomModalProps) {
  const [step, setStep] = useState<Step>(initialActivity ? 'details' : 'activity');
  const [activity, setActivity] = useState<RoomActivity>(initialActivity || 'hangout');
  const [name, setName] = useState(initialName || '');
  const [description, setDescription] = useState(initialDescription || '');
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const [maxParticipants, setMaxParticipants] = useState(12);
  const [isLoading, setIsLoading] = useState(false);
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep(initialActivity ? 'details' : 'activity');
    setActivity(initialActivity || 'hangout');
    setName(initialName || '');
    setDescription(initialDescription || '');
    setVisibility('public');
    setMaxParticipants(12);
    setNameError('');
    setIsLoading(false);
  }, [isOpen, initialActivity, initialName, initialDescription]);

  const handleClose = () => {
    setStep('activity');
    setName('');
    setDescription('');
    setNameError('');
    setIsLoading(false);
    onClose();
  };

  const handleLaunch = async () => {
    if (!name.trim()) {
      setNameError('Room name is required');
      return;
    }
    if (name.trim().length < 3) {
      setNameError('Name must be at least 3 characters');
      return;
    }
    setNameError('');
    setIsLoading(true);

    try {
      await onCreateRoom({
        name: name.trim(),
        activity,
        visibility,
        maxParticipants,
        description: description.trim() || undefined,
      });
      handleClose();
    } catch (e) {
      console.error(e);
      setNameError(e instanceof Error ? e.message : 'Failed to create room. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-white/[0.08] mb-5">
        <div className="flex items-center gap-2.5">
          {step === 'details' && (
            <button
              type="button"
              onClick={() => setStep('activity')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#181821] hover:bg-[#20202c] text-[#9e9ca8] hover:text-[#f4f2ed] border border-white/10 text-xs font-medium transition-colors cursor-pointer mr-1"
              title="Back to Activity Selection"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
          )}

          <div>
            <h2 className="text-lg font-editorial font-semibold text-[#f4f2ed]">
              Create a Virtual Room
            </h2>
            <p className="text-xs text-[#9e9ca8] mt-0.5">
              {step === 'activity'
                ? 'Step 1 of 2: Select room activity'
                : 'Step 2 of 2: Customize room details'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5">
            <div
              className={cn(
                'h-1.5 w-5 rounded-full transition-colors',
                step === 'activity' ? 'bg-[#e8b84b]' : 'bg-white/15'
              )}
            />
            <div
              className={cn(
                'h-1.5 w-5 rounded-full transition-colors',
                step === 'details' ? 'bg-[#e8b84b]' : 'bg-white/15'
              )}
            />
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors p-1.5 hover:bg-white/[0.06] rounded-md cursor-pointer"
            title="Cancel & Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Step 1: Activity Selection */}
      {step === 'activity' && (
        <div className="space-y-2">
          {ACTIVITIES.map(({ value, label, description: desc, Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setActivity(value);
                setStep('details');
              }}
              className="w-full flex items-center gap-4 p-3.5 rounded-lg border border-white/[0.08] bg-[#181821] hover:bg-[#20202c] hover:border-[#e8b84b]/50 transition-colors cursor-pointer text-left group"
            >
              <div className="h-9 w-9 rounded-lg bg-[#0b0b0f] border border-white/[0.08] flex items-center justify-center flex-shrink-0 text-[#e8b84b]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-[#f4f2ed]">{label}</p>
                <p className="text-xs text-[#9e9ca8] mt-0.5">{desc}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#656370] group-hover:text-[#e8b84b]" />
            </button>
          ))}
        </div>
      )}

      {/* Step 2: Room Details */}
      {step === 'details' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#0b0b0f] border border-white/[0.08]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#656370] font-mono">Activity:</span>
              <span className="text-xs font-semibold text-[#e8b84b]">
                {ACTIVITIES.find((a) => a.value === activity)?.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep('activity')}
              className="text-xs text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
            >
              Change
            </button>
          </div>

          <Input
            label="Room Name"
            placeholder="e.g. Late Night Cinema"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError('');
            }}
            error={nameError}
            maxLength={60}
          />

          <div>
            <label className="block text-xs font-medium text-[#9e9ca8] mb-1.5">
              Description <span className="text-[#656370]">(optional)</span>
            </label>
            <textarea
              className="w-full bg-[#121218] border border-white/10 hover:border-white/20 focus:border-[#e8b84b]/70 focus:ring-1 focus:ring-[#e8b84b]/70 rounded-lg text-[#f4f2ed] placeholder-[#656370] px-3.5 py-2 text-sm focus:outline-none transition-colors resize-none"
              placeholder="What's playing in this room?"
              rows={2}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9e9ca8] mb-2">
              Visibility
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['public', 'private'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibility(v)}
                  className={cn(
                    'flex items-center gap-2.5 p-3 rounded-lg border transition-colors text-left cursor-pointer',
                    visibility === v
                      ? 'border-[#e8b84b] bg-[#e8b84b]/10 text-[#e8b84b]'
                      : 'border-white/10 bg-[#181821] text-[#9e9ca8] hover:border-white/20 hover:text-[#f4f2ed]'
                  )}
                >
                  {v === 'public' ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span className="text-sm font-medium capitalize">{v}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#9e9ca8] mb-2">
              Max participants: <span className="text-[#e8b84b] font-mono font-semibold">{maxParticipants}</span>
            </label>
            <input
              type="range"
              min={2}
              max={24}
              step={1}
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(Number(e.target.value))}
              className="w-full accent-[#e8b84b] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#656370] mt-1">
              <span>2</span>
              <span>24</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <Button
              variant="secondary"
              size="lg"
              className="w-1/3"
              onClick={() => setStep('activity')}
            >
              Back
            </Button>
            <Button
              variant="primary"
              size="lg"
              className="flex-1"
              onClick={handleLaunch}
              isLoading={isLoading}
            >
              Launch Room Now
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
