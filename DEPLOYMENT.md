# Zonic — Deployment Guide

> **Zonic** · Connect. Play. Hang Out.  
> A real-time social entertainment platform built with React, Vite, Node.js, Express, Socket.IO and SQLite.

---

## Prerequisites

| Requirement | Minimum version |
|-------------|----------------|
| Node.js | 18 LTS or newer |
| npm | 9+ |
| SQLite | Bundled via `better-sqlite3` (no install needed) |
| FFmpeg (optional) | Required only for MKV/AVI/WMV → MP4 transcoding |
| HTTPS certificate | Required for WebRTC + secure cookies in production |

---

## Quick Start (Development)

```bash
# Clone / open the workspace
cd /path/to/Zonic

# Install dependencies
npm --prefix server install
npm --prefix client install

# Start both servers (each in a separate terminal)
npm --prefix server run dev      # → http://localhost:5000
npm --prefix client run dev      # → http://localhost:5173
```

The backend hot-reloads via `tsx watch`. The frontend uses Vite HMR.

---

## Production Build

```bash
# Build both
npm --prefix client run build    # → client/dist/
npm --prefix server run build    # → server/dist/

# Start production server
cd server
NODE_ENV=production node dist/index.js
```

Serve `client/dist/` with Nginx (recommended) or any static file host.  
Point `CORS_ORIGIN` to your frontend's public URL.

---

## Environment Variables

Copy `server/.env.example` to `server/.env` before running the server.

```env
NODE_ENV=production
PORT=5000
SESSION_SECRET=<generate — see below>
CORS_ORIGIN=https://yourdomain.com
DB_PATH=./data/zonic.db
UPLOAD_DIR=./uploads/videos
MAX_UPLOAD_SIZE_MB=2048
YOUTUBE_API_KEY=        # optional — enables live YouTube discovery
```

**Generate `SESSION_SECRET`:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> [!CAUTION]
> Never commit `.env` to source control. The fallback session secret in `config/env.ts` is insecure — it is **rejected at startup** when `NODE_ENV=production` and `SESSION_SECRET` is not set.

---

## Nginx Reverse-Proxy Configuration

```nginx
server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    # SSL config ...

    # Serve React SPA (client/dist)
    root /var/www/zonic/client/dist;
    index index.html;
    try_files $uri $uri/ /index.html;

    # Proxy API and Socket.IO to Express
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location /socket.io/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 86400;   # keep WS connections alive
    }

    # Serve uploaded media files
    location /api/media/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header Range $http_range;
        proxy_set_header If-Range $http_if_range;
    }
}
```

---

## Twitch Embed — Required Configuration

Twitch embeds require the `parent=` hostname of the page that hosts the embed.

The frontend reads `window.location.hostname` automatically at runtime (see `client/src/lib/mediaProviders.ts`), so no code change is needed. However:

1. Your domain must be served over **HTTPS** — Twitch rejects HTTP pages.
2. Add your production domain to the Twitch Developer Console if required.

---

## YouTube Data API v3 (optional)

Without a key, the Discover page returns 12 curated demo items.

To enable live search:

1. Create a project at [Google Cloud Console](https://console.cloud.google.com/)
2. Enable **YouTube Data API v3**
3. Create an API key and restrict it to your server IP + YouTube Data API scope
4. Set `YOUTUBE_API_KEY=<your-key>` in `server/.env`

---

## SQLite — Production Considerations

- Use an **absolute path** for `DB_PATH` to avoid path-resolution issues.
- Back up `zonic.db` regularly — it is a single file containing all users, rooms and sessions.
- For high-traffic deployments consider migrating to PostgreSQL (requires replacing `better-sqlite3` with `pg` and rewriting `db/database.ts`).

---

## File Uploads & Storage

- Uploaded videos land in `UPLOAD_DIR` (default: `server/uploads/videos/`).
- Filenames are sanitised and randomised — no path traversal risk.
- Large files (MKV, AVI, WMV, MOV) are transcoded to faststart MP4 via FFmpeg if the binary is available.
- In production, mount `UPLOAD_DIR` on a persistent volume (not ephemeral container storage).
- Served over HTTP Range requests (`Accept-Ranges: bytes`) — browser seeking and resuming work out of the box.

---

## WebRTC — Camera & Microphone

WebRTC requires:

- **HTTPS** (browsers block `getUserMedia` on HTTP except `localhost`)
- Real physical camera/microphone devices in the browser
- No TURN server is currently configured — peer-to-peer connections work on the same LAN; for internet connections across NATs, add a TURN server (e.g. [Coturn](https://github.com/coturn/coturn)) and pass ICE server config to the `RTCPeerConnection`.

---

## Security Checklist

- [ ] `SESSION_SECRET` is a cryptographically random 32-byte hex string
- [ ] `NODE_ENV=production` is set
- [ ] `CORS_ORIGIN` is your exact frontend domain (not `*`)
- [ ] HTTPS is enforced (cookies use `secure: true`, `sameSite: strict` in prod)
- [ ] Rate limiting is active on `/api/auth/*` (20 req / 15 min) and `/api/upload/video` (10 / hour)
- [ ] Upload endpoint requires authentication
- [ ] `.env` is in `.gitignore`
- [ ] `YOUTUBE_API_KEY` is restricted to server IP and YouTube API scope

---

## Running the Multi-User Sync Test

```bash
# Install socket.io-client in the server dev dependencies (already installed)
# Run with backend server running on port 5000:
node scratch/multi_user_sync_test.mjs
```

Expected output: 11 `✓ PASS` assertions covering join, media sync, play, seek, pause, catch-up sync, chat, and disconnect cleanup.

---

## Production Process Manager (PM2)

```bash
npm install -g pm2

# Start server
pm2 start server/dist/index.js --name zonic-server --env production

# Save and enable autostart
pm2 save
pm2 startup
```
