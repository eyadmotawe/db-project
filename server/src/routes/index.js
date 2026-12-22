import { Router } from 'express';
import { checkDbConnection } from '../config/db.js';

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

export default router;
