import express from 'express';
import { rateLimit } from '../middlewares/rateLimit.js';
import { answer } from '../services/chatService.js';

const router = express.Router();

// POST /chat
router.post('/', rateLimit({ windowMs: 60_000, max: 15 }), async (req, res) => {
  const { message, history, lang, context } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ message: 'Message required' });
  }
  try {
    res.json(await answer(message.trim().slice(0, 1000), Array.isArray(history) ? history : [], lang === 'ar' ? 'ar' : 'en', context));
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(502).json({ message: 'Assistant unavailable' });
  }
});

export default router;
