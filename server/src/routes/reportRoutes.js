import { Router } from 'express';
import {
  getBookOrderCount,
  getDashboardSummary,
  getPendingOrders,
  getSalesReport,
  getTopBooks,
  getTopCustomers,
} from '../controllers/reportController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard-summary', requireAuth, requireAdmin, getDashboardSummary);
router.get('/sales', requireAuth, requireAdmin, getSalesReport);
router.get('/top-customers', requireAuth, requireAdmin, getTopCustomers);
router.get('/top-books', requireAuth, requireAdmin, getTopBooks);
router.get('/book-orders/:isbn', requireAuth, requireAdmin, getBookOrderCount);
router.get('/pending-orders', requireAuth, requireAdmin, getPendingOrders);

export default router;