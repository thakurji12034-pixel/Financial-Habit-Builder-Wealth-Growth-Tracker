import { Router } from 'express';
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getMonthlyReport,
  exportTransactionsCsv,
} from '../controllers/transactionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { transactionSchema } from '../utils/validators.js';

const router = Router();
router.use(protect);

router.get('/report/monthly', getMonthlyReport);
router.get('/report/csv', exportTransactionsCsv);
router.get('/', getTransactions);
router.post('/', validate(transactionSchema), createTransaction);
router.put('/:id', validate(transactionSchema.partial()), updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
