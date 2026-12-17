import { Router } from 'express';
import {
  getAssets,
  createAsset,
  updateAsset,
  deleteAsset,
  getSnapshots,
  recordSnapshot,
  getWealthAnalytics,
} from '../controllers/wealthController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { assetSchema, snapshotSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/analytics', getWealthAnalytics);
router.get('/assets', getAssets);
router.post('/assets', validate(assetSchema), createAsset);
router.put('/assets/:id', validate(assetSchema.partial()), updateAsset);
router.delete('/assets/:id', deleteAsset);
router.get('/snapshots', getSnapshots);
router.post('/snapshots', validate(snapshotSchema), recordSnapshot);

export default router;
