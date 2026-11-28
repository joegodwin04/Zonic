import { useState, useRef, useEffect } from 'react';
import { User, Mic, Video, Volume2, VolumeX, Check, Sparkles, Lock, LogOut, Sliders, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { soundManager } from '../lib/soundEffects';
import { useAuth } from '../contexts/AuthContext';
import { changePasswordApi } from '../lib/api';
import { clearRecentMedia, clearRecentRooms } from '../lib/recentHistory';
import { cn } from '../lib/cn';

type SettingsTab = 'profile' | 'security' | 'devices' | 'preferences';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  const [displayName, setDisplayName] = useState(user?.displayName ?? 'You');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Password change state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Camera test state
  const [testCamera, setTestCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Preferences state
  const [soundEnabled, setSoundEnabled] = useState(() => soundManager.isEnabled());
  const [historyCleared, setHistoryCleared] = useState(false);

  const handleSaveProfile = async () => {
    setSaveError(null);
    try {
      await updateProfile({ displayName: displayName.trim() || 'You' });
      setSavedSuccess(true);
      soundManager.playScore();
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save profile');
    }
  };

  const handleChangePassword = async () => {
    setPwError(null);
    if (!oldPassword || !newPassword || !confirmPassword) {
      setPwError('All password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    setPwSaving(true);
    try {
      await changePasswordApi(oldPassword, newPassword);
      setPwSuccess(true);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      soundManager.playScore();
      setTimeout(() => setPwSuccess(false), 2000);
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setPwSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const handleToggleTestCamera = async () => {
    if (testCamera) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setTestCamera(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setTestCamera(true);
      } catch (err) {
        console.warn('Camera preview permission denied or unavailable:', err);
      }
    }
  };

  const handleToggleSoundPref = () => {
    const next = soundManager.toggle();
    setSoundEnabled(next);
    if (next) soundManager.playClick();
  };

  const handleClearHistory = () => {
    clearRecentRooms();
    clearRecentMedia();
    setHistoryCleared(true);
    setTimeout(() => setHistoryCleared(false), 2000);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const TABS: { id: SettingsTab; label: string; Icon: React.ElementType }[] = [
    { id: 'profile', label: 'Profile', Icon: User },
    { id: 'security', label: 'Security', Icon: Lock },
    { id: 'devices', label: 'Audio & Video', Icon: Video },
    { id: 'preferences', label: 'Preferences', Icon: Sliders },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-100 font-display tracking-wide">
            PROFILE &amp; SETTINGS
          </h1>
          <p className="text-xs text-[#9e9ca8] mt-1">
            Customize your identity, security, devices, and app preferences.
          </p>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2b085e] hover:bg-rose-900/60 border border-white/[0.08] hover:border-rose-700/60 text-xs font-display font-bold text-white transition-all cursor-pointer self-start"
        >
          <LogOut className="h-4 w-4 text-rose-400" /> Sign Out
        </button>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#121218] p-1.5 rounded-2xl border border-white/[0.08]">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-display font-bold transition-all cursor-pointer',
              activeTab === id
                ? 'bg-[#e8b84b] text-[#0b0b0f] shadow-md shadow-[#e8b84b]/20'
                : 'text-[#9e9ca8] hover:text-white hover:bg-violet-900/40'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <div className="p-6 rounded-2xl bg-[#121218] border border-white/[0.08] space-y-5">
          <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider flex items-center gap-2">
            <User className="h-4 w-4 text-[#e8b84b]" />
            Your Profile
          </h2>

          <div className="flex items-center gap-4">
            <Avatar user={{ displayName, status: 'online' }} size="xl" showStatus />
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-bold text-[#9e9ca8] font-display mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-[#0b0b0f] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#e8b84b] transition-all"
                maxLength={30}
              />
            </div>
          </div>

          {saveError && <p className="text-xs text-red-400">{saveError}</p>}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#9e9ca8]">
              {user?.email ? `Signed in as ${user.email}` : 'Identity persists across rooms'}
            </span>
            <Button
              variant="primary"
              size="md"
              onClick={handleSaveProfile}
              leftIcon={savedSuccess ? <Check className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
            >
              {savedSuccess ? 'Saved!' : 'Save Profile'}
            </Button>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <div className="p-6 rounded-2xl bg-[#121218] border border-white/[0.08] space-y-5">
          <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#e8b84b]" />
            Change Password
          </h2>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] font-display mb-1">Current Password</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full bg-[#0b0b0f] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#e8b84b] transition-all"
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] font-display mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-[#0b0b0f] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#e8b84b] transition-all"
                autoComplete="new-password"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#9e9ca8] font-display mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#0b0b0f] border border-white/[0.08] rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#e8b84b] transition-all"
                autoComplete="new-password"
              />
            </div>
          </div>

          {pwError && <p className="text-xs text-red-400">{pwError}</p>}
          {pwSuccess && <p className="text-xs text-emerald-400">Password changed successfully!</p>}

          <div className="flex justify-end pt-1">
            <Button
              variant="primary"
              size="md"
              onClick={handleChangePassword}
              leftIcon={pwSuccess ? <Check className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              disabled={pwSaving}
            >
              {pwSaving ? 'Saving…' : pwSuccess ? 'Changed!' : 'Change Password'}
            </Button>
          </div>
        </div>
      )}

      {/* Devices Tab */}
      {activeTab === 'devices' && (
        <div className="p-6 rounded-2xl bg-[#121218] border border-white/[0.08] space-y-5">
          <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider flex items-center gap-2">
            <Video className="h-4 w-4 text-[#e8b84b]" />
            Audio &amp; Camera Test
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#0b0b0f] border border-white/[0.08] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-white font-display flex items-center gap-2">
                  <Mic className="h-4 w-4 text-[#e8b84b]" /> Microphone Test
                </h3>
                <p className="text-[11px] text-[#9e9ca8] mt-1">
                  Click to verify retro audio synthesize chime.
                </p>
              </div>
              <button
                onClick={() => { soundManager.playJoin(); }}
                className="mt-4 px-3 py-2 rounded-xl bg-[#2b085e] hover:bg-[#390c7a] border border-white/[0.08] text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#e8b84b]" /> Test Retro Audio Chime
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0b0b0f] border border-white/[0.08] flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold text-white font-display flex items-center gap-2">
                  <Video className="h-4 w-4 text-cyan-400" /> Webcam Preview
                </h3>
                <p className="text-[11px] text-[#9e9ca8] mt-1">
                  {testCamera ? 'Live camera preview active' : 'Test your video feed'}
                </p>
              </div>

              {testCamera && (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-24 object-cover rounded-lg my-2 border border-violet-700"
                />
              )}

              <button
                onClick={handleToggleTestCamera}
                className="mt-4 px-3 py-2 rounded-xl bg-[#2b085e] hover:bg-[#390c7a] border border-white/[0.08] text-xs font-display font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                {testCamera ? 'Stop Preview' : 'Preview Camera'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="p-6 rounded-2xl bg-[#121218] border border-white/[0.08] space-y-5">
          <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#e8b84b]" />
            App Preferences
          </h2>

          <div className="flex items-center justify-between p-4 rounded-xl bg-[#0b0b0f] border border-white/[0.08]">
            <div>
              <p className="text-xs font-bold text-white font-display">UI Sound Effects</p>
              <p className="text-[11px] text-[#9e9ca8] mt-0.5">
                Play subtle chimes on room join, chat messages, and arcade actions.
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSoundPref}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-bold transition-all cursor-pointer',
                soundEnabled
                  ? 'bg-[#e8b84b] text-[#0b0b0f]'
                  : 'bg-[#2b085e] text-slate-300 border border-white/[0.08]'
              )}
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-[#0b0b0f] border border-white/[0.08]">
            <div>
              <p className="text-xs font-bold text-white font-display">Clear Local Activity History</p>
              <p className="text-[11px] text-[#9e9ca8] mt-0.5">
                Remove your recently visited rooms and watched streams from this browser.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={historyCleared ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Trash2 className="h-3.5 w-3.5 text-rose-400" />}
              onClick={handleClearHistory}
            >
              {historyCleared ? 'Cleared!' : 'Clear History'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
