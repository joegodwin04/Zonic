import { Router, Request, Response } from 'express';

const router = Router();

export interface DiscoveredVideo {
  id: string;
  platform: 'youtube' | 'twitch' | 'vimeo' | 'dailymotion' | 'archive';
  title: string;
  channel: string;
  thumbnail: string;
  url: string;
  duration: string;
  views?: string;
  category: string;
  isLive?: boolean;
  embeddable: boolean;
}

const DEMO_VIDEOS: DiscoveredVideo[] = [
  {
    id: '4xDzrJKXOOY',
    platform: 'youtube',
    title: 'synthwave radio 🌌 chill synth / retro beats',
    channel: 'Lofi Girl Synthwave',
    thumbnail: 'https://i.ytimg.com/vi/4xDzrJKXOOY/maxresdefault.jpg',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    duration: 'LIVE',
    views: '14M',
    category: 'Music',
    isLive: true,
    embeddable: true,
  },
  {
    id: 'aqz-KE-bpKQ',
    platform: 'youtube',
    title: 'Big Buck Bunny 60fps 4K - Blender Open Movie',
    channel: 'Blender Foundation',
    thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/maxresdefault.jpg',
    url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
    duration: '10:34',
    views: '25M',
    category: 'Movies',
    embeddable: true,
  },
  {
    id: 'Y-rmzh0PI3c',
    platform: 'youtube',
    title: 'Cosmos Laundromat - First Cycle (4K Blender Short)',
    channel: 'Blender Studio',
    thumbnail: 'https://i.ytimg.com/vi/Y-rmzh0PI3c/maxresdefault.jpg',
    url: 'https://www.youtube.com/watch?v=Y-rmzh0PI3c',
    duration: '12:10',
    views: '11M',
    category: 'Movies',
    embeddable: true,
  },
  {
    id: 'R6MlUcmOul8',
    platform: 'youtube',
    title: 'Tears of Steel - 4K Sci-Fi Open Movie',
    channel: 'Blender Foundation',
    thumbnail: 'https://i.ytimg.com/vi/R6MlUcmOul8/maxresdefault.jpg',
    url: 'https://www.youtube.com/watch?v=R6MlUcmOul8',
    duration: '12:14',
    views: '8.4M',
    category: 'Movies',
    embeddable: true,
  },
  {
    id: 'UDVtMYqUAyw',
    platform: 'youtube',
    title: 'Interstellar Main Theme - Extra Extended - Soundtrack by Hans Zimmer',
    channel: 'Cinematheque',
    thumbnail: 'https://i.ytimg.com/vi/UDVtMYqUAyw/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=UDVtMYqUAyw',
    duration: '58:44',
    views: '17M',
    category: 'Music',
    embeddable: true,
  },
  {
    id: '6avJHaC3C2U',
    platform: 'youtube',
    title: 'The Art of Code - Dylan Beattie',
    channel: 'NDC Conferences',
    thumbnail: 'https://i.ytimg.com/vi/6avJHaC3C2U/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=6avJHaC3C2U',
    duration: '1:00:48',
    views: '2.1M',
    category: 'Tech',
    embeddable: true,
  },
  {
    id: 'twitch-monstercat',
    platform: 'twitch',
    title: 'Monstercat 24/7 Electronic Music Radio',
    channel: 'monstercat',
    thumbnail: 'https://static-cdn.jtvnw.net/ttv-boxart/26936-600x800.jpg',
    url: 'https://www.twitch.tv/monstercat',
    duration: 'LIVE',
    category: 'Music',
    isLive: true,
    embeddable: true,
  },
  {
    id: 'twitch-nasa',
    platform: 'twitch',
    title: 'NASA Live: Earth From Space & ISS Feed',
    channel: 'nasa',
    thumbnail: 'https://static-cdn.jtvnw.net/ttv-boxart/509670-600x800.jpg',
    url: 'https://www.twitch.tv/nasa',
    duration: 'LIVE',
    category: 'Documentary',
    isLive: true,
    embeddable: true,
  },
  {
    id: 'vimeo-76979871',
    platform: 'vimeo',
    title: 'The New Vimeo Player (Staff Pick)',
    channel: 'Vimeo Staff',
    thumbnail: 'https://i.vimeocdn.com/video/452001751-82168e06c4b59f0c0f2d9b8f3a1e3e8a_640.jpg',
    url: 'https://vimeo.com/76979871',
    duration: '1:02',
    category: 'Tech',
    embeddable: true,
  },
  {
    id: 'dm-x8m8g5a',
    platform: 'dailymotion',
    title: 'Relaxing Ocean Waves & Coastal Sunset 4K',
    channel: 'Nature Vibes',
    thumbnail: 'https://www.dailymotion.com/thumbnail/video/x8m8g5a',
    url: 'https://www.dailymotion.com/video/x8m8g5a',
    duration: '15:00',
    category: 'Ambient',
    embeddable: true,
  },
  {
    id: 'archive-night-living-dead',
    platform: 'archive',
    title: 'Night of the Living Dead (1968) — Public Domain Classic',
    channel: 'Internet Archive',
    thumbnail: 'https://archive.org/services/img/night_of_the_living_dead',
    url: 'https://archive.org/details/night_of_the_living_dead',
    duration: '1:35:52',
    category: 'Movies',
    embeddable: true,
  },
  {
    id: 'archive-charade',
    platform: 'archive',
    title: 'Charade (1963) — Audrey Hepburn & Cary Grant',
    channel: 'Internet Archive',
    thumbnail: 'https://archive.org/services/img/Charade1963',
    url: 'https://archive.org/details/Charade1963',
    duration: '1:53:00',
    category: 'Movies',
    embeddable: true,
  },
];

function parseIsoDuration(iso: string): string {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  const s = parseInt(match[3] || '0', 10);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatViews(count?: string): string | undefined {
  if (!count) return undefined;
  const n = parseInt(count, 10);
  if (isNaN(n)) return undefined;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

router.get('/videos', async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const platform = typeof req.query.platform === 'string' ? req.query.platform.trim().toLowerCase() : 'all';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'All';

  const ytApiKey = process.env.YOUTUBE_API_KEY;

  // If YouTube API key is configured and user is searching YouTube or All
  if (ytApiKey && (platform === 'all' || platform === 'youtube')) {
    try {
      const searchQuery = q || (category !== 'All' ? `${category} popular` : 'music gaming chill live');
      const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
      searchUrl.searchParams.set('part', 'snippet');
      searchUrl.searchParams.set('type', 'video');
      searchUrl.searchParams.set('videoEmbeddable', 'true');
      searchUrl.searchParams.set('maxResults', '12');
      searchUrl.searchParams.set('q', searchQuery);
      searchUrl.searchParams.set('key', ytApiKey);

      const searchResp = await fetch(searchUrl.toString());
      if (searchResp.ok) {
        const searchData: any = await searchResp.json();
        const items: any[] = searchData.items || [];
        const videoIds = items.map((item) => item.id?.videoId).filter(Boolean).join(',');

        let detailsMap = new Map<string, any>();
        if (videoIds) {
          const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
          detailsUrl.searchParams.set('part', 'contentDetails,statistics');
          detailsUrl.searchParams.set('id', videoIds);
          detailsUrl.searchParams.set('key', ytApiKey);
          const detailsResp = await fetch(detailsUrl.toString());
          if (detailsResp.ok) {
            const detailsData: any = await detailsResp.json();
            for (const v of detailsData.items || []) {
              detailsMap.set(v.id, v);
            }
          }
        }

        const ytVideos: DiscoveredVideo[] = items
          .filter((item) => item.id?.videoId)
          .map((item) => {
            const vid = item.id.videoId;
            const detail = detailsMap.get(vid);
            const isLive = item.snippet?.liveBroadcastContent === 'live';
            return {
              id: vid,
              platform: 'youtube' as const,
              title: item.snippet?.title || 'YouTube Video',
              channel: item.snippet?.channelTitle || 'YouTube',
              thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url || `https://img.youtube.com/vi/${vid}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${vid}`,
              duration: isLive ? 'LIVE' : detail?.contentDetails?.duration ? parseIsoDuration(detail.contentDetails.duration) : '0:00',
              views: formatViews(detail?.statistics?.viewCount),
              category: category !== 'All' ? category : 'YouTube',
              isLive,
              embeddable: true,
            };
          });

        const otherPlatforms =
          platform === 'all'
            ? DEMO_VIDEOS.filter((v) => v.platform !== 'youtube')
            : [];

        return res.json({
          data: [...ytVideos, ...otherPlatforms],
          mode: 'live',
          youtubeConfigured: true,
        });
      }
    } catch (err) {
      console.warn('[Discover] YouTube Data API request failed, falling back to demo mode:', err);
    }
  }

  // Demo / Curated fallback mode
  const filtered = DEMO_VIDEOS.filter((v) => {
    if (platform !== 'all' && v.platform !== platform) return false;
    if (category !== 'All' && v.category.toLowerCase() !== category.toLowerCase()) return false;
    if (q) {
      const lower = q.toLowerCase();
      return (
        v.title.toLowerCase().includes(lower) ||
        v.channel.toLowerCase().includes(lower) ||
        v.platform.toLowerCase().includes(lower) ||
        v.category.toLowerCase().includes(lower)
      );
    }
    return true;
  });

  res.json({
    data: filtered,
    mode: 'demo',
    youtubeConfigured: Boolean(ytApiKey),
  });
});

export default router;
