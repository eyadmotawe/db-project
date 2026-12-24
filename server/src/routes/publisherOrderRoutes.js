import { Router } from 'express';
import {
  confirmPublisherOrder,
  listPublisherOrders,
} from '../controllers/publisherOrderController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireAdmin, listPublisherOrders);
router.patch('/:id/confirm', requireAuth, requireAdmin, confirmPublisherOrder);

export default router;