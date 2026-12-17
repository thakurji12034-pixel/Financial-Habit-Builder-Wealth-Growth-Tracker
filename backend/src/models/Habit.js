import mongoose from 'mongoose';

const completionLogSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    periodKey: {
      type: String,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
  },
  { _id: false }
);

const habitSchema = new mongoose.Schema(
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
    description: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    category: {
      type: String,
      enum: ['saving', 'budgeting', 'investing', 'tracking', 'learning'],
      default: 'saving',
    },
    frequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly'],
      default: 'daily',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    completionLogs: {
      type: [completionLogSchema],
      default: [],
    },
    currentStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    reminderTime: {
      type: String,
      default: '20:00',
      match: [/^\d{2}:\d{2}$/, 'Reminder time must be HH:MM format'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Habit', habitSchema);
