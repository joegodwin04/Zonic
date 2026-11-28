import { Router } from 'express';
import healthRouter from './health.router';
import roomRouter from './room.router';
import uploadRouter from './upload.router';
import authRouter from './auth.router';
import mediaRouter from './media.router';
import discoverRouter from './discover.router';

const router = Router();

router.use('/health', healthRouter);
router.use('/rooms', roomRouter);
router.use('/upload', uploadRouter);
router.use('/auth', authRouter);
router.use('/media', mediaRouter);
router.use('/discover', discoverRouter);

export default router;
