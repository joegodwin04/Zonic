import { Router, Request, Response, NextFunction } from 'express';
import multer, { FileFilterCallback } from 'multer';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { mediaService } from '../services/media.service';

const uploadRouter = Router();

// Require authentication on all upload endpoints
uploadRouter.use((req: Request, res: Response, next: NextFunction) => {
  if (!(req.session as any).userId) {
    res.status(401).json({ success: false, error: 'Authentication required to upload files.' });
    return;
  }
  next();
});

// Rate-limit: max 10 uploads per hour per IP
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { success: false, error: 'Upload limit reached. Please wait before uploading again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const UPLOAD_DIR = mediaService.getUploadDir();
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Allowed extensions across all major media formats
const ALLOWED_EXTS = new Set([
  '.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v',
  '.3gp', '.wmv', '.flv', '.mpeg', '.mpg', '.ts', '.ogv', '.ogg'
]);

// Configure Multer disk storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    const uniqueFilename = mediaService.generateSafeFilename(file.originalname, ext);
    cb(null, uniqueFilename);
  },
});

// File filter validator: extension must be in ALLOWED_EXTS AND MIME must be video/* or octet-stream
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isVideoMime = file.mimetype.startsWith('video/') || file.mimetype === 'application/octet-stream';
  const isAllowedExt = ALLOWED_EXTS.has(ext);

  // Both extension AND MIME type must pass (defense-in-depth)
  if (isAllowedExt && isVideoMime) {
    cb(null, true);
  } else if (!isAllowedExt) {
    cb(new Error(`Unsupported video format "${ext}". Supported: MP4, WebM, MOV, MKV, AVI, M4V, WMV, FLV, 3GP, MPEG.`));
  } else {
    cb(new Error(`Unexpected MIME type "${file.mimetype}" for video upload.`));
  }
};

// 2GB upload limit for large video files / movies
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024, // 2 GB
    files: 1,
  },
});

/**
 * POST /api/upload/video
 * Upload a local video file (MP4, MKV, AVI, WebM, MOV, etc.) for Watch Together.
 */
uploadRouter.post(
  '/video',
  uploadLimiter,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('video')(req, res, (err: any) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            error: 'File size exceeds maximum 2GB limit.',
          });
        }
        return res.status(400).json({
          success: false,
          error: `Upload error: ${err.message}`,
        });
      } else if (err) {
        return res.status(400).json({
          success: false,
          error: err.message || 'File upload failed.',
        });
      }
      next();
    });
  },
  (req: Request, res: Response) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No video file was uploaded.',
      });
    }

    const host = req.get('host') || 'localhost:5000';
    const protocol = req.protocol;
    const baseUrl = `${protocol}://${host}`;
    const ext = path.extname(req.file.originalname).toLowerCase();
    const isNative = mediaService.isNativelySupported(ext);
    const mediaStreamUrl = `${baseUrl}/api/media/stream/${req.file.filename}`;

    if (isNative) {
      // Browser can play natively without any conversion
      return res.status(201).json({
        success: true,
        data: {
          status: 'ready',
          url: mediaStreamUrl,
          filename: req.file.filename,
          originalName: req.file.originalname,
          size: req.file.size,
          mimeType: req.file.mimetype,
          needsConversion: false,
        },
      });
    }

    // Incompatible format (e.g. MKV, AVI, WMV, MOV) -> Kick off FFmpeg conversion to faststart web MP4
    const job = mediaService.startConversion(req.file.path, req.file.originalname, baseUrl);

    return res.status(201).json({
      success: true,
      data: {
        status: job.status,
        jobId: job.id,
        url: mediaStreamUrl, // original direct file link (some browsers may decode MOV/WebM)
        streamUrl: job.outputUrl, // converted faststart MP4 link
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        needsConversion: true,
      },
    });
  }
);

/**
 * GET /api/upload/status/:jobId
 * Check conversion status of an uploaded movie.
 */
uploadRouter.get('/status/:jobId', (req: Request, res: Response) => {
  const param = req.params.jobId;
  const jobId = Array.isArray(param) ? param[0] : param;
  const job = mediaService.getJob(jobId);
  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }
  return res.json({ data: job });
});

export default uploadRouter;
