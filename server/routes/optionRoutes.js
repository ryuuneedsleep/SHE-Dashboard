/**
 * SPLD SAFETY - Dynamic Options Routes
 * All endpoints strictly require Administrator authentication
 */

import { Router } from 'express';
import { optionController } from '../controllers/optionController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/', optionController.getOptions);
router.post('/finding-categories', optionController.createFindingCategory);
router.post('/hazard-categories', optionController.createHazardCategory);
router.post('/risk-levels', optionController.createRiskLevel);

export default router;
