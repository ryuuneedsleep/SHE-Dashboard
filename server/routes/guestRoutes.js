/**
 * SPLD SAFETY - Guest Mode Read-Only Routes
 * Strictly limited to sanitized Dashboard GET requests with rate limiting
 */

import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { guestController } from '../controllers/guestController.js';

const router = Router();

// Rate limiter for public Guest Dashboard access
const guestDashboardLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // Generous for normal dashboard refreshes, blocks automated scraping
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Terlalu banyak permintaan dari perangkat ini. Silakan coba lagi nanti.',
  },
});

// GET /api/v1/guest/dashboard (Read-only sanitized summary)
router.get('/dashboard', guestDashboardLimiter, guestController.getDashboard);

export default router;
