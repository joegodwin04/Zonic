import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { mediaService } from '../services/media.service';

const mediaRouter = Router();

// MIME type map for video formats
const MIME_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.wmv': 'video/x-ms-wmv',
  '.flv': 'video/x-flv',
  '.3gp': 'video/3gpp',
  '.mpeg': 'video/mpeg',
  '.mpg': 'video/mpeg',
  '.ts': 'video/mp2t',
};

/**
 * GET /api/media/stream/:filename
 * High-performance HTTP Range-Request media streaming endpoint.
 * Supports partial content (206), browser seeking, pause, and large files.
 */
mediaRouter.get('/stream/:filename', (req: Request, res: Response) => {
  const param = req.params.filename;
  const rawFilename = Array.isArray(param) ? param[0] : param;
  // Security: prevent directory traversal
  const safeFilename = path.basename(rawFilename);
  const uploadDir = mediaService.getUploadDir();
  const filePath = path.join(uploadDir, safeFilename);

  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Media file not found' });
    return;
  }

  let stat: fs.Stats;
  try {
    stat = fs.statSync(filePath);
  } catch {
    res.status(500).json({ error: 'Failed to access media file' });
    return;
  }

  const fileSize = stat.size;
  const ext = path.extname(safeFilename).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'video/mp4';
  const range = req.headers.range;

  // CORS and Range headers
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');

  if (range) {
    // Parse Range: e.g. "bytes=1048576-" or "bytes=0-1048575"
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

    // Validate range
    if (isNaN(start) || isNaN(end) || start >= fileSize || end >= fileSize || start > end) {
      res.status(416); // Range Not Satisfiable
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.end();
      return;
    }

    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    res.setHeader('Content-Type', contentType);

    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', (err) => {
      console.warn(`[MediaRouter] Stream error for ${safeFilename}:`, err);
      if (!res.headersSent) res.status(500).end();
    });

    res.on('close', () => {
      stream.destroy();
    });

    stream.pipe(res);
  } else {
    // Standard 200 response for entire media
    res.status(200);
    res.setHeader('Content-Length', fileSize);
    res.setHeader('Content-Type', contentType);

    const stream = fs.createReadStream(filePath);
    stream.on('error', (err) => {
      console.warn(`[MediaRouter] Stream error for ${safeFilename}:`, err);
      if (!res.headersSent) res.status(500).end();
    });

    res.on('close', () => {
      stream.destroy();
    });

    stream.pipe(res);
  }
});

/**
 * GET /api/media/job/:jobId
 * Poll conversion/processing progress for uploaded media files.
 */
mediaRouter.get('/job/:jobId', (req: Request, res: Response) => {
  const param = req.params.jobId;
  const jobId = Array.isArray(param) ? param[0] : param;
  const job = mediaService.getJob(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }
  res.json({ data: job });
});

export default mediaRouter;
