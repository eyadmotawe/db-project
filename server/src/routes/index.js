import { Router } from 'express';
import { checkDbConnection } from '../config/db.js';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import catalogRoutes from './catalogRoutes.js';
import publisherOrderRoutes from './publisherOrderRoutes.js';
import reportRoutes from './reportRoutes.js';
import cartRoutes from './cartRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

router.get('/health/db', async (_req, res) => {
  try {
    const connected = await checkDbConnection();
    res.json({ status: connected ? 'ok' : 'error', database: connected });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: false,
      message: error.message,
    });
  }
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/publisher-orders', publisherOrderRoutes);
router.use('/reports', reportRoutes);
router.use('/', catalogRoutes);
router.use('/cart', cartRoutes);


export default router;