import mongoose from 'mongoose';

const incomeSourceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be greater than 0'],
    },
    frequency: {
      type: String,
      enum: ['monthly', 'weekly', 'one-time', 'freelance'],
      default: 'monthly',
    },
    category: {
      type: String,
      enum: ['salary', 'stipend', 'freelance', 'business', 'dividend', 'rental', 'other'],
      default: 'salary',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('IncomeSource', incomeSourceSchema);
