import mongoose from 'mongoose';

export const ASSET_TYPES = [
  'mutual_fund',
  'sip',
  'fd',
  'gold',
  'stocks',
  'ppf',
  'savings_account',
  'other',
];

const assetSchema = new mongoose.Schema(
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
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ASSET_TYPES,
      required: true,
    },
    investedAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currentValue: {
      type: Number,
      required: true,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Asset', assetSchema);
