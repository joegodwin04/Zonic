import { Router } from 'express';
import { getRooms, getRoomByCode, createRoom, endRoom } from '../controllers/room.controller';

const router = Router();

router.get('/', getRooms);
router.post('/', createRoom);
router.get('/:code', getRoomByCode);
router.post('/:code/end', endRoom);
router.delete('/:code', endRoom);

export default router;
