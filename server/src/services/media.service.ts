import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Path to ffmpeg binary from @ffmpeg-installer/ffmpeg
let ffmpegPath: string = '';
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
  ffmpegPath = ffmpegInstaller.path;
} catch (e) {
  console.warn('[MediaService] @ffmpeg-installer/ffmpeg not found or failed to load:', e);
}

export interface ConversionJob {
  id: string;
  originalName: string;
  sourceFile: string;
  outputFilename: string;
  outputUrl: string;
  status: 'pending' | 'processing' | 'ready' | 'error';
  progress: number; // 0 - 100
  error?: string;
  createdAt: number;
}

const NATIVE_EXTENSIONS = new Set(['.mp4', '.webm', '.ogg']);
const ALL_SUPPORTED_EXTENSIONS = new Set([
  '.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v', '.3gp', '.wmv', '.flv', '.mpeg', '.mpg', '.ts', '.ogv', '.ogg'
]);

class MediaService {
  private jobs: Map<string, ConversionJob> = new Map();
  private uploadDir: string;

  constructor() {
    this.uploadDir = path.resolve(__dirname, '../../uploads/videos');
    fs.mkdirSync(this.uploadDir, { recursive: true });
  }

  public getUploadDir(): string {
    return this.uploadDir;
  }

  public isExtensionSupported(ext: string): boolean {
    return ALL_SUPPORTED_EXTENSIONS.has(ext.toLowerCase());
  }

  public isNativelySupported(ext: string): boolean {
    return NATIVE_EXTENSIONS.has(ext.toLowerCase());
  }

  public getJob(jobId: string): ConversionJob | undefined {
    return this.jobs.get(jobId);
  }

  /**
   * Determine safe filename and sanitize original base name
   */
  public generateSafeFilename(originalName: string, targetExt?: string): string {
    const ext = targetExt || path.extname(originalName).toLowerCase() || '.mp4';
    const safeBase = path.basename(originalName, path.extname(originalName))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 32);
    const randomSuffix = crypto.randomBytes(6).toString('hex');
    return `${safeBase}-${Date.now()}-${randomSuffix}${ext}`;
  }

  /**
   * Start asynchronous conversion for non-native video containers/codecs into faststart MP4.
   */
  public startConversion(
    sourceFilePath: string,
    originalName: string,
    baseUrl: string
  ): ConversionJob {
    const jobId = `job_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const outputFilename = this.generateSafeFilename(originalName, '.mp4');
    const outputPath = path.join(this.uploadDir, outputFilename);
    const outputUrl = `${baseUrl}/api/media/stream/${outputFilename}`;

    const job: ConversionJob = {
      id: jobId,
      originalName,
      sourceFile: sourceFilePath,
      outputFilename,
      outputUrl,
      status: 'processing',
      progress: 0,
      createdAt: Date.now(),
    };

    this.jobs.set(jobId, job);

    if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
      console.warn('[MediaService] FFmpeg binary unavailable. Falling back to direct streaming.');
      job.status = 'ready';
      job.outputFilename = path.basename(sourceFilePath);
      job.outputUrl = `${baseUrl}/api/media/stream/${path.basename(sourceFilePath)}`;
      job.progress = 100;
      return job;
    }

    // Run FFmpeg conversion in background
    this.runFfmpeg(sourceFilePath, outputPath, job);

    return job;
  }

  private runFfmpeg(sourcePath: string, outputPath: string, job: ConversionJob) {
    let totalDurationSec = 0;

    // Fast-start MP4 with H.264 video and AAC audio for 100% universal browser decoding
    const args = [
      '-i', sourcePath,
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '23',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-y',
      outputPath,
    ];

    console.log(`[MediaService] Starting FFmpeg conversion for job ${job.id}: ${sourcePath} -> ${outputPath}`);
    const proc = spawn(ffmpegPath, args);

    proc.stderr.on('data', (chunk: Buffer) => {
      const text = chunk.toString();

      // Parse Total Duration: "Duration: 00:02:45.32"
      if (!totalDurationSec) {
        const durationMatch = text.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}\.\d+)/);
        if (durationMatch) {
          const hours = parseFloat(durationMatch[1]);
          const mins = parseFloat(durationMatch[2]);
          const secs = parseFloat(durationMatch[3]);
          totalDurationSec = hours * 3600 + mins * 60 + secs;
        }
      }

      // Parse Current Progress Time: "time=00:01:12.45"
      if (totalDurationSec > 0) {
        const timeMatch = text.match(/time=(\d{2}):(\d{2}):(\d{2}\.\d+)/);
        if (timeMatch) {
          const hours = parseFloat(timeMatch[1]);
          const mins = parseFloat(timeMatch[2]);
          const secs = parseFloat(timeMatch[3]);
          const currentSec = hours * 3600 + mins * 60 + secs;
          const pct = Math.min(99, Math.round((currentSec / totalDurationSec) * 100));
          job.progress = Math.max(job.progress, pct);
        }
      }
    });

    proc.on('error', (err) => {
      console.error(`[MediaService] FFmpeg process error for job ${job.id}:`, err);
      job.status = 'error';
      job.error = err.message || 'Transcoding process failed';
    });

    proc.on('close', (code) => {
      if (code === 0 && fs.existsSync(outputPath)) {
        console.log(`[MediaService] Conversion successful for job ${job.id}. Output: ${outputPath}`);
        job.status = 'ready';
        job.progress = 100;
      } else {
        console.error(`[MediaService] FFmpeg exited with code ${code} for job ${job.id}`);
        // Fallback: If conversion failed, allow trying direct playback of the original file
        if (fs.existsSync(sourcePath)) {
          job.status = 'ready';
          job.outputFilename = path.basename(sourcePath);
          job.progress = 100;
        } else {
          job.status = 'error';
          job.error = `Transcoding exited with code ${code}`;
        }
      }
    });
  }
}

export const mediaService = new MediaService();
