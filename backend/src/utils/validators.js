import { z } from 'zod';
import { TRANSACTION_CATEGORIES } from '../models/Transaction.js';
import { ASSET_TYPES } from '../models/Asset.js';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().max(20).optional().default(''),
  occupation: z.string().max(80).optional().default(''),
  monthlyIncome: z.coerce.number().min(0).optional().default(0),
});

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const profileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().max(20).optional(),
  occupation: z.string().max(80).optional(),
  monthlyIncome: z.coerce.number().min(0).optional(),
  financialGoals: z.array(z.string().max(100)).max(10).optional(),
});

export const incomeSourceSchema = z.object({
  name: z.string().min(2, 'Source name is required').max(100),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  frequency: z.enum(['monthly', 'weekly', 'one-time', 'freelance']).default('monthly'),
  category: z.enum(['salary', 'stipend', 'freelance', 'business', 'dividend', 'rental', 'other']).default('salary'),
  isActive: z.boolean().optional().default(true),
});

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  category: z.enum(TRANSACTION_CATEGORIES),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  date: z.string().or(z.date()).optional(),
  note: z.string().max(250).optional().default(''),
  paymentMethod: z
    .enum(['UPI', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Cash', 'Other'])
    .optional()
    .default('UPI'),
});

export const habitSchema = z.object({
  name: z.string().min(2, 'Habit name is required').max(100),
  description: z.string().max(250).optional().default(''),
  category: z.enum(['saving', 'budgeting', 'investing', 'tracking', 'learning']).optional().default('saving'),
  frequency: z.enum(['daily', 'weekly', 'monthly']).default('daily'),
  startDate: z.string().or(z.date()).optional(),
  reminderTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Reminder time must be HH:MM')
    .optional()
    .default('20:00'),
  isActive: z.boolean().optional().default(true),
});

export const habitCompleteSchema = z.object({
  note: z.string().max(140).optional().default(''),
  date: z.string().optional(),
});

export const goalSchema = z.object({
  title: z.string().min(2, 'Goal title is required').max(120),
  category: z
    .enum(['emergency', 'travel', 'gadget', 'education', 'investment', 'home', 'other'])
    .optional()
    .default('emergency'),
  targetAmount: z.coerce.number().positive('Target amount must be greater than 0'),
  currentAmount: z.coerce.number().min(0).optional().default(0),
  deadline: z.string().or(z.date()),
});

export const contributionSchema = z.object({
  amount: z.coerce.number().positive('Contribution amount must be greater than 0'),
  note: z.string().max(150).optional().default(''),
  date: z.string().or(z.date()).optional(),
});

export const assetSchema = z.object({
  name: z.string().min(2, 'Asset name is required').max(120),
  type: z.enum(ASSET_TYPES),
  investedAmount: z.coerce.number().min(0, 'Invested amount cannot be negative'),
  currentValue: z.coerce.number().min(0, 'Current value cannot be negative'),
  notes: z.string().max(200).optional().default(''),
});

export const snapshotSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/, 'Month must be YYYY-MM').optional(),
  totalAssets: z.coerce.number().min(0).optional(),
  totalSavings: z.coerce.number().min(0).optional(),
});

export const feedbackSchema = z.object({
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(140),
  category: z.enum(['feedback', 'complaint', 'bug', 'feature']).optional().default('feedback'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(1500),
});

export const adminFeedbackUpdateSchema = z.object({
  status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
  adminNotes: z.string().max(500).optional(),
});

export const adminUserStatusSchema = z.object({
  status: z.enum(['active', 'blocked']),
});
