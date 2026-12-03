import express from 'express';
import mongoose from 'mongoose';

const router = express.Router();

router.get('/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(200).json({
    status: 'ok',
    database: databaseConnected ? 'connected' : 'disconnected',
  });
});

export default router;