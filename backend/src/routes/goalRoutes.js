import { Router } from 'express';
import {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
  addContribution,
} from '../controllers/goalController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { goalSchema, contributionSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/', getGoals);
router.post('/', validate(goalSchema), createGoal);
router.put('/:id', validate(goalSchema.partial()), updateGoal);
router.delete('/:id', deleteGoal);
router.post('/:id/contribute', validate(contributionSchema), addContribution);

export default router;
