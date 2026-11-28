export type MediaPlatform =
  | 'youtube'
  | 'twitch'
  | 'vimeo'
  | 'dailymotion'
  | 'archive'
  | 'direct'
  | 'drm-external';

export interface ParsedMedia {
  platform: MediaPlatform;
  platformName: string;
  embeddable: boolean;
  embedUrl?: string;
  youtubeId?: string;
  drmReason?: string;
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i,
    /^[a-zA-Z0-9_-]{11}$/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) return match[1];
    if (match && match[0].length === 11) return match[0];
  }
  return null;
}

export function detectMediaProvider(url: string): ParsedMedia {
  const trimmed = (url || '').trim();
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    return {
      platform: 'youtube',
      platformName: 'YouTube',
      embeddable: true,
      youtubeId: ytId,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      platform: 'direct',
      platformName: 'Video',
      embeddable: true,
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const path = parsed.pathname;

  // DRM-protected platforms that cannot be embedded
  if (
    host.includes('netflix.com') ||
    host.includes('primevideo.com') ||
    host.includes('disneyplus.com') ||
    host.includes('hulu.com') ||
    host.includes('max.com') ||
    host.includes('hbomax.com')
  ) {
    return {
      platform: 'drm-external',
      platformName: host.split('.')[0].toUpperCase(),
      embeddable: false,
      drmReason: 'This streaming service uses DRM protection and cannot be embedded. Open it externally or use Screen Share.',
    };
  }

  // Twitch
  if (host === 'twitch.tv' || host === 'm.twitch.tv' || host === 'player.twitch.tv') {
    const parent = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
    const videoMatch = path.match(/^\/videos\/(\d+)/);
    if (videoMatch) {
      return {
        platform: 'twitch',
        platformName: 'Twitch',
        embeddable: true,
        embedUrl: `https://player.twitch.tv/?video=${videoMatch[1]}&parent=${parent}&autoplay=true`,
      };
    }
    const channel = path.replace(/^\/+/, '').split('/')[0];
    if (channel) {
      return {
        platform: 'twitch',
        platformName: 'Twitch',
        embeddable: true,
        embedUrl: `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${parent}&autoplay=true`,
      };
    }
  }

  // Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const vimeoMatch = path.match(/\/(?:video\/)?(\d+)/);
    if (vimeoMatch) {
      return {
        platform: 'vimeo',
        platformName: 'Vimeo',
        embeddable: true,
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
      };
    }
  }

  // Dailymotion
  if (host === 'dailymotion.com' || host === 'dai.ly') {
    const dmMatch = host === 'dai.ly' ? path.match(/^\/([a-zA-Z0-9]+)/) : path.match(/\/video\/([a-zA-Z0-9]+)/);
    if (dmMatch) {
      return {
        platform: 'dailymotion',
        platformName: 'Dailymotion',
        embeddable: true,
        embedUrl: `https://www.dailymotion.com/embed/video/${dmMatch[1]}?autoplay=1`,
      };
    }
  }

  // Internet Archive
  if (host === 'archive.org') {
    const archiveMatch = path.match(/\/(?:details|embed)\/([^\/]+)/);
    if (archiveMatch) {
      return {
        platform: 'archive',
        platformName: 'Internet Archive',
        embeddable: true,
        embedUrl: `https://archive.org/embed/${archiveMatch[1]}?autoplay=1`,
      };
    }
  }

  return {
    platform: 'direct',
    platformName: 'Direct Stream',
    embeddable: true,
  };
}
