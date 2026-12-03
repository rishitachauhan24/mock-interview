import express from 'express';
import { testGeminiConnection } from '../services/geminiService.js';

const router = express.Router();

router.post('/gemini/test', async (req, res, next) => {
  try {
    const result = await testGeminiConnection();

    res.status(200).json({
      status: 'ok',
      gemini: result,
    });
  } catch (error) {
    next(error);
  }
});

export default router;