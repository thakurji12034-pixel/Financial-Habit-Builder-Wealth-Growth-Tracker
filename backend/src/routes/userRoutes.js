import { Router } from 'express';
import {
  updateProfile,
  changePassword,
  getIncomeSources,
  createIncomeSource,
  updateIncomeSource,
  deleteIncomeSource,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { profileSchema, incomeSourceSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.put('/profile', validate(profileSchema), updateProfile);
router.put('/password', changePassword);
router.get('/income-sources', getIncomeSources);
router.post('/income-sources', validate(incomeSourceSchema), createIncomeSource);
router.put('/income-sources/:id', validate(incomeSourceSchema.partial()), updateIncomeSource);
router.delete('/income-sources/:id', deleteIncomeSource);

export default router;
