import { Router } from 'express';
import { createFeedback, getMyFeedback } from '../controllers/feedbackController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { feedbackSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/my', getMyFeedback);
router.post('/', validate(feedbackSchema), createFeedback);

export default router;
