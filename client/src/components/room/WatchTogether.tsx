import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play, Pause, Volume2, VolumeX, Maximize2, Minimize2, Link2, Film,
  AlertCircle, XCircle, RefreshCw, Upload, FileVideo, X, CheckCircle2,
  RotateCcw, RotateCw, Loader2, ExternalLink, Compass, ListPlus
} from 'lucide-react';
import type { MediaState } from '../../types';
import { getSocket } from '../../lib/socket';
import { detectMediaProvider, extractYouTubeId as extractYtId, isSafeMediaUrl } from '../../lib/mediaProviders';
import { PlatformBadge, type SupportedPlatform } from '../discovery/PlatformBadge';
import { recordRecentMedia } from '../../lib/recentHistory';

interface WatchTogetherProps {
  roomCode: string;
  initialMediaState?: MediaState;
  isHost?: boolean;
  participantCount?: number;
  onAddToQueue?: (url: string, title: string, platform: string) => void;
  onBrowseDiscover?: () => void;
}

// Helper: Extract YouTube 11-char ID from all valid link patterns (re-exported for TheatreLounge)
export function extractYouTubeId(url: string): string | null {
  return extractYtId(url);
}

// Helper: Format bytes
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// Helper: Format seconds into MM:SS or HH:MM:SS
function formatTime(secs: number): string {
  if (isNaN(secs) || secs < 0) return '00:00';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = Math.floor(secs % 60);
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

// Declare YT global interface for TypeScript
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export function WatchTogether({
  roomCode,
  initialMediaState,
  isHost: _isHost,
  participantCount = 1,
  onAddToQueue,
  onBrowseDiscover,
}: WatchTogetherProps) {
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isUrlFocused, setIsUrlFocused] = useState(false);

  // Active Media State
  const [mediaState, setMediaState] = useState<MediaState | null>(() => {
    if (initialMediaState && initialMediaState.url && initialMediaState.url.trim().length > 0) {
      return initialMediaState;
    }
    return null;
  });

  // Playback State
  const [isPlaying, setIsPlaying] = useState(mediaState?.isPlaying ?? false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(mediaState?.currentTime ?? 0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);

  // Upload & Transcoding State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [convertProgress, setConvertProgress] = useState(0);
  const [convertStatusText, setConvertStatusText] = useState('');

  const uploadXhrRef = useRef<XMLHttpRequest | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<any>(null);
  const pollIntervalRef = useRef<any>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const isSyncingFromRemoteRef = useRef(false);

  const socket = getSocket();
  const parsedMedia = mediaState ? detectMediaProvider(mediaState.url) : null;
  const ytVideoId = parsedMedia?.youtubeId || null;
  const isYouTube = parsedMedia?.platform === 'youtube';
  const isExternalIframe = !isYouTube && !!parsedMedia?.embedUrl;

  // ── YouTube IFrame API Loader ───────────────────────────────────────────
  const [ytApiReady, setYtApiReady] = useState(typeof window !== 'undefined' && !!window.YT && !!window.YT.Player);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.YT && window.YT.Player) {
      setYtApiReady(true);
      return;
    }

    // Load YouTube IFrame API script
    const existing = document.getElementById('youtube-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }

    const prevOnReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevOnReady) prevOnReady();
      setYtApiReady(true);
    };
  }, []);

  // ── YouTube Player Initialization ───────────────────────────────────────
  useEffect(() => {
    if (!isYouTube || !ytVideoId || !ytApiReady || !ytContainerRef.current) return;

    let destroyed = false;
    const playerContainer = document.createElement('div');
    playerContainer.id = `yt-player-${Math.random().toString(36).slice(2, 8)}`;
    ytContainerRef.current.innerHTML = '';
    ytContainerRef.current.appendChild(playerContainer);

    const initialStart = Math.max(0, Math.floor(currentTime));

    const player = new window.YT.Player(playerContainer.id, {
      videoId: ytVideoId,
      playerVars: {
        autoplay: isPlaying ? 1 : 0,
        start: initialStart,
        controls: 0,
        rel: 0,
        modestbranding: 1,
        enablejsapi: 1,
        origin: window.location.origin,
      },
      events: {
        onReady: (event: any) => {
          if (destroyed) return;
          ytPlayerRef.current = event.target;
          event.target.setVolume(isMuted ? 0 : Math.round(volume * 100));
          if (isPlaying) {
            event.target.playVideo();
          } else {
            event.target.pauseVideo();
          }
          const dur = event.target.getDuration();
          if (dur) setDuration(dur);
        },
        onStateChange: (event: any) => {
          if (destroyed || isSyncingFromRemoteRef.current) return;
          // YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
          if (event.data === 1) { // Playing
            setIsPlaying(true);
            const time = player.getCurrentTime ? player.getCurrentTime() : currentTime;
            emitMediaUpdate(
              {
                url: mediaState?.url || '',
                title: mediaState?.title || 'YouTube Stream',
                isPlaying: true,
                currentTime: time,
                updatedAt: Date.now(),
              },
              'play'
            );
          } else if (event.data === 2) { // Paused
            setIsPlaying(false);
            const time = player.getCurrentTime ? player.getCurrentTime() : currentTime;
            emitMediaUpdate(
              {
                url: mediaState?.url || '',
                title: mediaState?.title || 'YouTube Stream',
                isPlaying: false,
                currentTime: time,
                updatedAt: Date.now(),
              },
              'pause'
            );
          }
        },
        onError: (event: any) => {
          // 2: invalid param, 5: html5 error, 100: not found, 101/150: embed restricted
          if (event.data === 101 || event.data === 150) {
            setUrlError('The owner of this YouTube video does not allow it to be played in embedded players. Please pick another video.');
          } else if (event.data === 100) {
            setUrlError('This YouTube video was removed or marked private.');
          } else {
            setUrlError('YouTube player encountered an error loading this video.');
          }
        },
      },
    });

    ytPlayerRef.current = player;

    return () => {
      destroyed = true;
      try {
        if (player && player.destroy) player.destroy();
      } catch {}
      ytPlayerRef.current = null;
    };
  }, [isYouTube, ytVideoId, ytApiReady]);

  // YouTube Periodic Time Tracker
  useEffect(() => {
    if (!isYouTube || !ytPlayerRef.current) return;
    const interval = setInterval(() => {
      try {
        if (ytPlayerRef.current && ytPlayerRef.current.getCurrentTime) {
          const t = ytPlayerRef.current.getCurrentTime();
          const d = ytPlayerRef.current.getDuration();
          if (typeof t === 'number' && !isNaN(t)) setCurrentTime(t);
          if (typeof d === 'number' && !isNaN(d) && d > 0) setDuration(d);
        }
      } catch {}
    }, 500);
    return () => clearInterval(interval);
  }, [isYouTube]);

  // ── Socket.IO Playback Synchronization ──────────────────────────────────
  useEffect(() => {
    // Request current media state from server for late joiners
    socket.emit('media:request-sync', { roomCode });

    const handleMediaSync = (data: { mediaState: MediaState; action?: string; senderSocketId: string }) => {
      if (!data.mediaState || !data.mediaState.url || !isSafeMediaUrl(data.mediaState.url)) {
        setMediaState(null);
        return;
      }

      isSyncingFromRemoteRef.current = true;
      const remote = data.mediaState;
      setMediaState(remote);
      setIsPlaying(remote.isPlaying);
      setCurrentTime(remote.currentTime);

      // Handle HTML5 video sync
      if (videoRef.current && !extractYouTubeId(remote.url)) {
        const drift = Math.abs(videoRef.current.currentTime - remote.currentTime);
        if (drift > 1.5 || data.action === 'seek' || data.action === 'change-url') {
          videoRef.current.currentTime = remote.currentTime;
        }
        if (remote.isPlaying && videoRef.current.paused) {
          videoRef.current.play().catch(() => {
            setAutoplayBlocked(true);
          });
        } else if (!remote.isPlaying && !videoRef.current.paused) {
          videoRef.current.pause();
        }
      }

      // Handle YouTube video sync
      if (ytPlayerRef.current && extractYouTubeId(remote.url)) {
        try {
          const currentYtTime = ytPlayerRef.current.getCurrentTime ? ytPlayerRef.current.getCurrentTime() : 0;
          const drift = Math.abs(currentYtTime - remote.currentTime);
          if (drift > 2 || data.action === 'seek' || data.action === 'change-url') {
            ytPlayerRef.current.seekTo(remote.currentTime, true);
          }
          if (remote.isPlaying) {
            ytPlayerRef.current.playVideo();
          } else {
            ytPlayerRef.current.pauseVideo();
          }
        } catch {}
      }

      setTimeout(() => {
        isSyncingFromRemoteRef.current = false;
      }, 300);
    };

    socket.on('media:sync', handleMediaSync);

    return () => {
      socket.off('media:sync', handleMediaSync);
    };
  }, [socket, roomCode]);

  // Broadcast media state updates
  const emitMediaUpdate = useCallback((
    updatedState: MediaState | null,
    action: 'play' | 'pause' | 'seek' | 'change-url'
  ) => {
    setMediaState(updatedState);
    socket.emit('media:sync', {
      roomCode,
      mediaState: updatedState,
      action,
    });
  }, [roomCode, socket]);

  // Auto-hide controls during video playback
  const handleUserActivity = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setSpeedMenuOpen(false);
      }, 3500);
    }
  };

  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    } else {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3500);
    }
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isPlaying]);

  // ── Play / Pause Toggle ─────────────────────────────────────────────────
  const handleTogglePlay = () => {
    if (!mediaState) return;
    const nextPlay = !isPlaying;
    setIsPlaying(nextPlay);
    setAutoplayBlocked(false);

    if (isYouTube && ytPlayerRef.current) {
      try {
        if (nextPlay) ytPlayerRef.current.playVideo();
        else ytPlayerRef.current.pauseVideo();
      } catch {}
    } else if (videoRef.current) {
      if (nextPlay) {
        videoRef.current.play().catch(() => setAutoplayBlocked(true));
      } else {
        videoRef.current.pause();
      }
    }

    const currentPos = videoRef.current
      ? videoRef.current.currentTime
      : ytPlayerRef.current?.getCurrentTime
      ? ytPlayerRef.current.getCurrentTime()
      : currentTime;

    emitMediaUpdate(
      {
        ...mediaState,
        isPlaying: nextPlay,
        currentTime: currentPos,
        updatedAt: Date.now(),
      },
      nextPlay ? 'play' : 'pause'
    );
  };

  // ── Timeline Seek ───────────────────────────────────────────────────────
  const handleSeek = (newTime: number) => {
    if (!mediaState) return;
    const clampedTime = Math.max(0, Math.min(newTime, duration || 999999));
    setCurrentTime(clampedTime);

    if (isYouTube && ytPlayerRef.current) {
      try { ytPlayerRef.current.seekTo(clampedTime, true); } catch {}
    } else if (videoRef.current) {
      videoRef.current.currentTime = clampedTime;
    }

    emitMediaUpdate(
      {
        ...mediaState,
        currentTime: clampedTime,
        updatedAt: Date.now(),
      },
      'seek'
    );
  };

  // ── Volume & Audio Handling ─────────────────────────────────────────────
  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    const muted = newVol === 0;
    setIsMuted(muted);
    setAutoplayBlocked(false);

    if (videoRef.current) {
      videoRef.current.volume = newVol;
      videoRef.current.muted = muted;
    }
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(Math.round(newVol * 100));
        if (muted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {}
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    setAutoplayBlocked(false);

    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current.volume === 0) {
        videoRef.current.volume = 0.5;
        setVolume(0.5);
      }
    }
    if (ytPlayerRef.current) {
      try {
        if (nextMuted) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {}
    }
  };

  // ── Playback Rate (Speed) ───────────────────────────────────────────────
  const handlePlaybackRateChange = (rate: number) => {
    setPlaybackRate(rate);
    setSpeedMenuOpen(false);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    if (ytPlayerRef.current && ytPlayerRef.current.setPlaybackRate) {
      try { ytPlayerRef.current.setPlaybackRate(rate); } catch {}
    }
  };

  // ── Fullscreen Toggle ───────────────────────────────────────────────────
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // ── Validate and Load Online Video URL ──────────────────────────────────
  const validateAndLoadUrl = (newUrl: string, title?: string) => {
    setUrlError(null);
    const trimmed = newUrl.trim();
    if (!trimmed) {
      setUrlError('Please enter a video URL.');
      return;
    }

    const provider = detectMediaProvider(trimmed);

    if (!provider.embeddable) {
      setUrlError(provider.drmReason || 'This streaming service cannot be embedded due to DRM restrictions.');
      return;
    }

    // Validate if it is a known provider or a valid Web/HTTP direct video stream
    let isValidUrl = false;
    try {
      const parsed = new URL(trimmed);
      isValidUrl = ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      isValidUrl = false;
    }

    if (provider.platform === 'direct' && !isValidUrl) {
      setUrlError('Invalid URL. Please enter a YouTube, Twitch, Vimeo, Dailymotion, Internet Archive link or a direct MP4/WebM URL.');
      return;
    }

    const resolvedTitle =
      title ||
      (provider.platform !== 'direct'
        ? `${provider.platformName} Stream`
        : trimmed.split('/').pop()?.split('?')[0] || 'Online Video');

    const updated: MediaState = {
      url: trimmed,
      title: resolvedTitle,
      isPlaying: true,
      currentTime: 0,
      updatedAt: Date.now(),
    };

    recordRecentMedia({
      url: trimmed,
      title: resolvedTitle,
      platform: provider.platform,
      roomCode,
    });

    setUrlInput('');
    setIsPlaying(true);
    setCurrentTime(0);
    setAutoplayBlocked(false);
    emitMediaUpdate(updated, 'change-url');
  };

  const handleClearMedia = () => {
    setMediaState(null);
    setUrlError(null);
    setIsPlaying(false);
    setCurrentTime(0);
    emitMediaUpdate(null, 'change-url');
  };

  // ── Focus URL Input from Paste Online Video Card ────────────────────────
  const handleFocusUrlInput = () => {
    setUrlError(null);
    if (urlInputRef.current) {
      urlInputRef.current.focus();
      if (urlInputRef.current.value) {
        urlInputRef.current.select();
      }
    }
  };

  // ── Local File Picker Trigger ───────────────────────────────────────────
  const handleTriggerUpload = () => {
    setUrlError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (2GB max)
    const MAX_SIZE = 2 * 1024 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setUrlError(`File size (${formatBytes(file.size)}) exceeds the maximum 2GB upload limit.`);
      return;
    }

    uploadVideoFile(file);
  };

  // ── Upload Video File with Progress and Transcoding Poll ────────────────
  const uploadVideoFile = (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    setUploadedBytes(0);
    setTotalBytes(file.size);
    setSelectedFileName(file.name);
    setIsConverting(false);
    setConvertProgress(0);
    setUrlError(null);

    const formData = new FormData();
    formData.append('video', file);

    const xhr = new XMLHttpRequest();
    uploadXhrRef.current = xhr;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setUploadProgress(percent);
        setUploadedBytes(event.loaded);
        setTotalBytes(event.total);
      }
    };

    xhr.onload = () => {
      setIsUploading(false);
      uploadXhrRef.current = null;

      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText);
          if (res.success && res.data) {
            const data = res.data;

            // If format requires conversion (MKV, AVI, etc.)
            if (data.status === 'processing' && data.jobId) {
              setIsConverting(true);
              setConvertProgress(5);
              setConvertStatusText(`Optimizing ${file.name} for high-performance web playback…`);
              pollConversionJob(data.jobId, data.originalName || file.name, data.streamUrl || data.url);
              return;
            }

            // Immediately ready native format (MP4, WebM)
            const videoUrl = data.streamUrl || data.url;
            const updated: MediaState = {
              url: videoUrl,
              title: data.originalName || file.name,
              isPlaying: true,
              currentTime: 0,
              updatedAt: Date.now(),
            };
            setIsPlaying(true);
            setCurrentTime(0);
            emitMediaUpdate(updated, 'change-url');
          } else {
            setUrlError(res.error || 'Server rejected video file.');
          }
        } catch {
          setUrlError('Failed to parse server upload response.');
        }
      } else {
        try {
          const res = JSON.parse(xhr.responseText);
          setUrlError(res.error || `Upload failed with status ${xhr.status}`);
        } catch {
          setUrlError(`Upload failed with status ${xhr.status}`);
        }
      }
    };

    xhr.onerror = () => {
      setIsUploading(false);
      uploadXhrRef.current = null;
      setUrlError('Network connection error during video upload. Please ensure backend server is reachable.');
    };

    xhr.onabort = () => {
      setIsUploading(false);
      uploadXhrRef.current = null;
      setUrlError('Video upload was cancelled.');
    };

    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    xhr.open('POST', `${API_BASE}/api/upload/video`, true);
    xhr.send(formData);
  };

  // Poll Conversion Job status until ready
  const pollConversionJob = (jobId: string, originalName: string, fallbackUrl: string) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    pollIntervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/upload/status/${jobId}`);
        if (!res.ok) return;
        const json = await res.json();
        const job = json.data;

        if (job) {
          if (job.progress) {
            setConvertProgress(job.progress);
          }

          if (job.status === 'ready') {
            clearInterval(pollIntervalRef.current);
            setIsConverting(false);
            const streamUrl = job.outputUrl || fallbackUrl;
            const updated: MediaState = {
              url: streamUrl,
              title: originalName,
              isPlaying: true,
              currentTime: 0,
              updatedAt: Date.now(),
            };
            setIsPlaying(true);
            setCurrentTime(0);
            emitMediaUpdate(updated, 'change-url');
          } else if (job.status === 'error') {
            clearInterval(pollIntervalRef.current);
            setIsConverting(false);
            setUrlError(`Optimization failed: ${job.error || 'Unknown conversion error'}.`);
          }
        }
      } catch (err) {
        console.warn('[WatchTogether] Error polling conversion status:', err);
      }
    }, 1000);
  };

  const handleCancelUpload = () => {
    if (uploadXhrRef.current) {
      uploadXhrRef.current.abort();
    }
  };

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  return (
    <div
      className="flex flex-col h-full bg-[#0b0b0f] text-[#f4f2ed] overflow-hidden font-sans select-none"
      onMouseMove={handleUserActivity}
      onClick={handleUserActivity}
    >
      {/* ── Native File Picker ─────────────────────────────────────────── */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v,.3gp,.wmv,.flv,.mpeg,.mpg,.ts,.ogv,.ogg"
        className="opacity-0 absolute pointer-events-none w-0 h-0"
        onChange={handleFileChange}
      />

      {/* ── Top Media Bar ──────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-3 sm:px-4 py-2.5 bg-[#121218] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 z-30">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-2xl">
          <div className="relative flex-1">
            <Link2
              className={`absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none transition-colors ${
                isUrlFocused ? 'text-[#e8b84b]' : 'text-[#656370]'
              }`}
            />
            <input
              ref={urlInputRef}
              type="text"
              aria-label="Paste YouTube or direct video URL"
              placeholder="Paste YouTube, Twitch, Vimeo, Dailymotion, Archive, or MP4 URL…"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              onFocus={() => setIsUrlFocused(true)}
              onBlur={() => setIsUrlFocused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') validateAndLoadUrl(urlInput);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#0b0b0f] border border-white/10 hover:border-white/20 rounded-lg text-[#f4f2ed] placeholder-[#656370] focus:outline-none focus:border-[#e8b84b]/70 focus:ring-1 focus:ring-[#e8b84b]/70 transition-colors font-sans select-text"
            />
          </div>
          <button
            type="button"
            onClick={() => validateAndLoadUrl(urlInput)}
            disabled={!urlInput.trim()}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Sync
          </button>
          {onAddToQueue && urlInput.trim() && (
            <button
              type="button"
              onClick={() => {
                const parsed = detectMediaProvider(urlInput);
                onAddToQueue(urlInput.trim(), parsed.platformName || 'Queued Stream', parsed.platform);
                setUrlInput('');
              }}
              title="Add URL to Shared Queue"
              className="px-2.5 py-1.5 text-xs font-medium bg-[#181821] hover:bg-[#20202c] text-[#f4f2ed] border border-white/10 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <ListPlus className="h-3.5 w-3.5 text-[#e8b84b]" />
              <span className="hidden md:inline">Queue</span>
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTriggerUpload}
            disabled={isUploading || isConverting}
            className="px-3 py-1.5 rounded-lg bg-[#181821] hover:bg-[#20202c] text-[#f4f2ed] border border-white/10 hover:border-white/20 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            title="Upload MP4, MKV, AVI, MOV, WebM from your computer"
          >
            <Upload className="h-3.5 w-3.5 text-[#e8b84b]" />
            <span>Upload Video</span>
          </button>

          {mediaState && (
            <button
              type="button"
              onClick={handleClearMedia}
              className="px-2.5 py-1.5 rounded-lg bg-[#181821] hover:bg-[#20202c] text-[#9e9ca8] hover:text-[#f4f2ed] border border-white/10 text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono pl-2.5 border-l border-white/[0.08] text-[#30a46c]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#30a46c]" />
            <span>Synced</span>
          </div>
        </div>
      </div>

      {/* ── Upload Progress Banner ─────────────────────────────────────── */}
      {isUploading && (
        <div className="flex-shrink-0 px-4 py-2.5 bg-[#121218] border-b border-white/[0.08] flex items-center justify-between gap-4 z-20 animate-fadeIn">
          <div className="flex items-center gap-3 min-w-0">
            <FileVideo className="h-4 w-4 text-[#e8b84b] flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#f4f2ed] truncate">
                Uploading: {selectedFileName}
              </p>
              <p className="text-[11px] font-mono text-[#9e9ca8]">
                {formatBytes(uploadedBytes)} / {formatBytes(totalBytes)} ({uploadProgress}%)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-1 max-w-xs">
            <div className="w-full bg-[#0b0b0f] rounded-full h-1.5 overflow-hidden border border-white/10">
              <div
                className="bg-[#e8b84b] h-full transition-all duration-150"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={handleCancelUpload}
              className="text-[#9e9ca8] hover:text-[#e5484d] p-1 rounded cursor-pointer"
              title="Cancel Upload"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Transcoding Banner ─────────────────────────────────────────── */}
      {isConverting && (
        <div className="flex-shrink-0 px-4 py-2.5 bg-[#121218] border-b border-[#e8b84b]/30 flex items-center justify-between gap-4 z-20 animate-fadeIn">
          <div className="flex items-center gap-3 min-w-0">
            <Loader2 className="h-4 w-4 text-[#e8b84b] animate-spin flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#f4f2ed] truncate">{convertStatusText}</p>
              <p className="text-[11px] font-mono text-[#e8b84b]">
                Optimizing for browser playback ({convertProgress}%)
              </p>
            </div>
          </div>
          <div className="w-36 sm:w-44 bg-[#0b0b0f] rounded-full h-1.5 overflow-hidden border border-white/10">
            <div
              className="bg-[#e8b84b] h-full transition-all duration-300"
              style={{ width: `${Math.max(10, convertProgress)}%` }}
            />
          </div>
        </div>
      )}

      {/* ── Error Banner ───────────────────────────────────────────────── */}
      {urlError && (
        <div className="flex-shrink-0 px-4 py-2 bg-[#e5484d]/15 border-b border-[#e5484d]/30 flex items-center justify-between text-xs text-[#ff8589] z-20">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span className="truncate">{urlError}</span>
          </div>
          <button type="button" onClick={() => setUrlError(null)} className="p-1 hover:text-white cursor-pointer">
            <XCircle className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Autoplay Blocked Banner ────────────────────────────────────── */}
      {autoplayBlocked && (
        <div className="flex-shrink-0 px-4 py-2 bg-[#e8b84b]/10 border-b border-[#e8b84b]/30 flex items-center justify-between text-xs text-[#f4f2ed] z-20">
          <div className="flex items-center gap-2">
            <VolumeX className="h-4 w-4 text-[#e8b84b]" />
            <span>Audio muted by browser autoplay policy. Click to unmute.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              handleToggleMute();
              setAutoplayBlocked(false);
            }}
            className="px-3 py-1 rounded-md bg-[#e8b84b] text-[#0b0b0f] font-semibold text-[11px] hover:bg-[#f2c96b] cursor-pointer"
          >
            Enable Audio
          </button>
        </div>
      )}

      {/* ── Main Cinema Stage ──────────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="flex-1 relative flex items-center justify-center bg-[#0b0b0f] overflow-hidden group"
      >
        {mediaState && mediaState.url ? (
          /* Active Playing State */
          <>
            {isYouTube ? (
              <div className="w-full h-full relative flex items-center justify-center bg-black pointer-events-auto">
                <div ref={ytContainerRef} className="w-full h-full" />
              </div>
            ) : isExternalIframe && parsedMedia?.embedUrl ? (
              <div className="w-full h-full relative flex flex-col bg-black">
                <div className="flex items-center justify-between px-4 py-2 bg-[#121218] border-b border-white/[0.08] text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlatformBadge platform={parsedMedia.platform as SupportedPlatform} />
                    <span className="text-[#f4f2ed] font-medium truncate">
                      {mediaState.title || parsedMedia.platformName}
                    </span>
                  </div>
                  <a
                    href={mediaState.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#e8b84b] hover:underline flex-shrink-0"
                  >
                    <span>Open on {parsedMedia.platformName}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <iframe
                  src={parsedMedia.embedUrl}
                  title={mediaState.title || parsedMedia.platformName}
                  className="w-full flex-1 border-0 bg-black"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-black">
                <video
                  ref={videoRef}
                  src={mediaState.url}
                  className="max-h-full max-w-full object-contain cursor-pointer"
                  playsInline
                  crossOrigin="anonymous"
                  onClick={handleTogglePlay}
                  onWaiting={() => setIsBuffering(true)}
                  onPlaying={() => {
                    setIsBuffering(false);
                    setIsPlaying(true);
                  }}
                  onTimeUpdate={() => {
                    if (videoRef.current) {
                      setCurrentTime(videoRef.current.currentTime);
                      if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
                        setDuration(videoRef.current.duration);
                      }
                    }
                  }}
                  onDurationChange={() => {
                    if (videoRef.current && !isNaN(videoRef.current.duration)) {
                      setDuration(videoRef.current.duration);
                    }
                  }}
                  onError={(e) => {
                    console.warn('[WatchTogether] Video playback error:', e);
                    setUrlError('Failed to decode video file. Ensure the format or audio codec is compatible.');
                  }}
                  onEnded={() => setIsPlaying(false)}
                />
              </div>
            )}

            {/* Buffering Indicator */}
            {isBuffering && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none z-10">
                <div className="px-4 py-2.5 rounded-lg bg-[#121218] border border-white/15 flex items-center gap-2.5">
                  <Loader2 className="h-4 w-4 text-[#e8b84b] animate-spin" />
                  <span className="text-xs font-mono text-[#f4f2ed]">Buffering…</span>
                </div>
              </div>
            )}

            {/* Player Controls Overlay (YouTube & HTML5 video) */}
            {!isExternalIframe && (
              <div
                className={`absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-200 z-20 ${
                  showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              >
                <div className="max-w-5xl mx-auto flex flex-col gap-2">
                  <div className="relative flex items-center group/scrubber cursor-pointer">
                    <input
                      type="range"
                      min="0"
                      max={duration > 0 ? duration : 100}
                      step="0.1"
                      value={currentTime}
                      onChange={(e) => handleSeek(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-[#e8b84b] transition-all group-hover/scrubber:h-2"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="h-8 w-8 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] flex items-center justify-center transition-colors cursor-pointer"
                        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                      >
                        {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSeek(currentTime - 10)}
                        className="p-1.5 text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
                        title="Rewind 10s"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSeek(currentTime + 10)}
                        className="p-1.5 text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
                        title="Forward 10s"
                      >
                        <RotateCw className="h-4 w-4" />
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleToggleMute}
                          className="text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
                          title={isMuted ? 'Unmute' : 'Mute'}
                        >
                          {isMuted || volume === 0 ? <VolumeX className="h-4 w-4 text-[#e5484d]" /> : <Volume2 className="h-4 w-4" />}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={isMuted ? 0 : volume}
                          onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                          className="w-16 sm:w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#e8b84b]"
                          title="Volume"
                        />
                      </div>

                      <span className="font-mono text-[#9e9ca8] text-[11px] pl-2 border-l border-white/15">
                        {formatTime(currentTime)} / {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-[#f4f2ed] text-xs font-medium truncate max-w-[180px] sm:max-w-xs hidden sm:inline-block">
                        {mediaState.title || (isYouTube ? 'YouTube Stream' : 'Live Stream')}
                      </span>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setSpeedMenuOpen(!speedMenuOpen)}
                          className="px-2 py-1 rounded bg-[#121218] hover:bg-[#181821] text-[#9e9ca8] hover:text-[#f4f2ed] text-[11px] font-mono border border-white/10 cursor-pointer"
                        >
                          {playbackRate}x
                        </button>

                        {speedMenuOpen && (
                          <div className="absolute right-0 bottom-full mb-2 p-1 bg-[#121218] border border-white/15 rounded-lg shadow-xl flex flex-col gap-0.5 min-w-[64px] z-30">
                            {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                              <button
                                key={rate}
                                type="button"
                                onClick={() => handlePlaybackRateChange(rate)}
                                className={`px-2 py-1 text-[11px] rounded text-left font-mono transition-colors cursor-pointer ${
                                  playbackRate === rate
                                    ? 'bg-[#e8b84b] text-[#0b0b0f] font-semibold'
                                    : 'text-[#9e9ca8] hover:bg-white/[0.06] hover:text-[#f4f2ed]'
                                }`}
                              >
                                {rate}x
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 text-[#9e9ca8] hover:text-[#f4f2ed] transition-colors cursor-pointer"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                      >
                        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* ── MARQUEE LOUNGE EMPTY STAGE (Restrained, Compact, Editorial) ── */
          <div className="w-full h-full flex items-center justify-center p-6">
            <div className="w-full max-w-xl rounded-xl border border-white/[0.08] bg-[#121218] p-6 sm:p-8 text-center space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0b0b0f] border border-white/[0.08] text-[11px] font-mono text-[#30a46c]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30a46c]" />
                  <span>Stage ready · {participantCount} {participantCount === 1 ? 'person' : 'people'} in room</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-editorial font-semibold text-[#f4f2ed]">
                  Nothing screening yet
                </h2>
                <p className="text-xs sm:text-sm text-[#9e9ca8] max-w-md mx-auto leading-relaxed">
                  Load a YouTube, Twitch, Vimeo, Dailymotion, or Internet Archive link, or upload a local video file to watch in frame-accurate sync.
                </p>
              </div>

              {/* Compact Primary Actions */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleFocusUrlInput}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#e8b84b] hover:bg-[#f2c96b] text-[#0b0b0f] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Link2 className="h-4 w-4" />
                  <span>Paste Video URL</span>
                </button>

                <button
                  type="button"
                  onClick={handleTriggerUpload}
                  disabled={isUploading || isConverting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#181821] hover:bg-[#20202c] border border-white/10 hover:border-white/20 text-[#f4f2ed] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-4 w-4 text-[#e8b84b]" />
                  <span>Upload Local Video</span>
                </button>

                {onBrowseDiscover && (
                  <button
                    type="button"
                    onClick={onBrowseDiscover}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-transparent hover:bg-white/[0.05] border border-white/10 text-[#9e9ca8] hover:text-[#f4f2ed] text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Compass className="h-4 w-4 text-[#e8b84b]" />
                    <span>Browse Discover</span>
                  </button>
                )}
              </div>

              {/* Subtle Quick Pick Links */}
              <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-mono text-[#656370]">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-[#30a46c]" /> Play/Pause/Seek Sync
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-[#30a46c]" /> Range Streaming
                </span>
                <span className="flex items-center gap-1">
                  <Film className="h-3 w-3 text-[#e8b84b]" /> MP4 · MKV · WebM · MOV
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
