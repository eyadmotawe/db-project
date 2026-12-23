import './config/env.js';
import cors from 'cors';
import express from 'express';
import apiRoutes from './routes/index.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.use('/api', apiRoutes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
  const status = err.status || 500;
  return res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

export default app;
