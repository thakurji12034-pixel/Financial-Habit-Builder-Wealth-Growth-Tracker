import { Router } from 'express';
import {
  getAdminKpis,
  getAdminUsers,
  updateUserStatus,
  deleteUserByAdmin,
  getAdminFeedback,
  updateFeedbackStatus,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { adminUserStatusSchema, adminFeedbackUpdateSchema } from '../utils/validators.js';

const router = Router();
router.use(protect, requireAdmin);

router.get('/kpis', getAdminKpis);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', validate(adminUserStatusSchema), updateUserStatus);
router.delete('/users/:id', deleteUserByAdmin);
router.get('/feedback', getAdminFeedback);
router.patch('/feedback/:id', validate(adminFeedbackUpdateSchema), updateFeedbackStatus);

export default router;
