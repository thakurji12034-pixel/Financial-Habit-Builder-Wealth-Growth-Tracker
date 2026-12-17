import mongoose from 'mongoose';

const netWorthSnapshotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    month: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Month must be YYYY-MM format'],
    },
    totalAssets: {
      type: Number,
      required: true,
      default: 0,
    },
    totalSavings: {
      type: Number,
      required: true,
      default: 0,
    },
    netWorth: {
      type: Number,
      required: true,
      default: 0,
    },
    monthlyIncome: {
      type: Number,
      default: 0,
    },
    monthlyExpense: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

netWorthSnapshotSchema.index({ user: 1, month: 1 }, { unique: true });

export default mongoose.model('NetWorthSnapshot', netWorthSnapshotSchema);
