import { Router } from 'express';
import {
  getHabits,
  createHabit,
  updateHabit,
  deleteHabit,
  completeHabit,
  getHabitInsights,
} from '../controllers/habitController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { habitSchema, habitCompleteSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/insights', getHabitInsights);
router.get('/', getHabits);
router.post('/', validate(habitSchema), createHabit);
router.put('/:id', validate(habitSchema.partial()), updateHabit);
router.delete('/:id', deleteHabit);
router.post('/:id/complete', validate(habitCompleteSchema), completeHabit);

export default router;
