import mongoose from 'mongoose';

export const TRANSACTION_CATEGORIES = [
  'food',
  'transport',
  'rent',
  'shopping',
  'bills',
  'entertainment',
  'health',
  'education',
  'salary',
  'freelance',
  'investment',
  'other',
];

const transactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    category: {
      type: String,
      enum: TRANSACTION_CATEGORIES,
      required: true,
      lowercase: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Cash', 'Other'],
      default: 'UPI',
    },
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, type: 1, category: 1 });

export default mongoose.model('Transaction', transactionSchema);
