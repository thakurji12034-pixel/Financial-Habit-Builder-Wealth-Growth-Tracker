import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Habit from '../models/Habit.js';
import SavingsGoal from '../models/SavingsGoal.js';
import Asset from '../models/Asset.js';
import NetWorthSnapshot from '../models/NetWorthSnapshot.js';
import IncomeSource from '../models/IncomeSource.js';
import Feedback from '../models/Feedback.js';
import { computeHabitStats } from '../utils/habitHelpers.js';

export async function getAdminKpis(req, res, next) {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);
    const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      engagedUsersCount,
      habits,
      goals,
      monthlyActivityAgg,
      feedbackCounts,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', status: 'active' }),
      User.countDocuments({ role: 'user', status: 'blocked' }),
      User.countDocuments({ role: 'user', status: 'active', lastActiveAt: { $gte: thirtyDaysAgo } }),
      Habit.find({}).lean(),
      SavingsGoal.find({}).lean(),
      Transaction.aggregate([
        { $match: { date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
            },
            transactionsCount: { $sum: 1 },
            totalVolume: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Feedback.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const habitCompletionRate =
      habits.length > 0
        ? Math.round(
            habits.reduce((sum, h) => sum + computeHabitStats(h, now).completionRate, 0) /
              habits.length
          )
        : 0;

    const avgGoalCompletionRate =
      goals.length > 0
        ? Math.round(
            goals.reduce(
              (sum, g) =>
                sum +
                (g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0),
              0
            ) / goals.length
          )
        : 0;

    // Also include users who logged transactions/habits recently as engaged if lastActiveAt wasn't touched
    const recentTxUsers = await Transaction.distinct('user', { date: { $gte: thirtyDaysAgo } });
    const effectiveEngaged = Math.min(totalUsers, Math.max(engagedUsersCount, recentTxUsers.length));
    const userEngagementRate =
      totalUsers > 0 ? Math.round((effectiveEngaged / totalUsers) * 100) : 0;

    const monthlyFinancialActivity = monthlyActivityAgg.map((row) => ({
      month: `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
      transactionsCount: row.transactionsCount,
      totalVolume: row.totalVolume,
    }));

    const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const currentMonthActivity = monthlyFinancialActivity.find((m) => m.month === currentMonthKey);

    res.json({
      success: true,
      kpis: {
        totalUsers,
        activeUsers,
        blockedUsers,
        habitCompletionRate,
        avgGoalCompletionRate,
        userEngagementRate,
        totalHabitsTracked: habits.length,
        totalSavingsGoals: goals.length,
        monthlyTransactionCount: currentMonthActivity?.transactionsCount || 0,
        monthlyTransactionVolume: currentMonthActivity?.totalVolume || 0,
      },
      monthlyFinancialActivity,
      feedbackSummary: {
        open: feedbackCounts.find((f) => f._id === 'open')?.count || 0,
        in_progress: feedbackCounts.find((f) => f._id === 'in_progress')?.count || 0,
        resolved: feedbackCounts.find((f) => f._id === 'resolved')?.count || 0,
        closed: feedbackCounts.find((f) => f._id === 'closed')?.count || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const filter = { role: 'user' };

    if (req.query.status && ['active', 'blocked'].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const safeRegex = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: safeRegex }, { email: safeRegex }, { 'profile.occupation': safeRegex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const [txCounts, habitCounts, goalCounts] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: { $in: userIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
      Habit.aggregate([
        { $match: { user: { $in: userIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
      SavingsGoal.aggregate([
        { $match: { user: { $in: userIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
    ]);

    const txMap = new Map(txCounts.map((r) => [r._id.toString(), r.count]));
    const habitMap = new Map(habitCounts.map((r) => [r._id.toString(), r.count]));
    const goalMap = new Map(goalCounts.map((r) => [r._id.toString(), r.count]));

    const enrichedUsers = users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      status: u.status,
      profile: u.profile,
      lastActiveAt: u.lastActiveAt,
      createdAt: u.createdAt,
      stats: {
        transactions: txMap.get(u._id.toString()) || 0,
        habits: habitMap.get(u._id.toString()) || 0,
        goals: goalMap.get(u._id.toString()) || 0,
      },
    }));

    res.json({
      success: true,
      users: enrichedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'user' });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.status = req.body.status;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.status === 'blocked' ? 'blocked' : 'activated'} successfully`,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUserByAdmin(req, res, next) {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'user' });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await Promise.all([
      Transaction.deleteMany({ user: user._id }),
      Habit.deleteMany({ user: user._id }),
      SavingsGoal.deleteMany({ user: user._id }),
      Asset.deleteMany({ user: user._id }),
      NetWorthSnapshot.deleteMany({ user: user._id }),
      IncomeSource.deleteMany({ user: user._id }),
      Feedback.deleteMany({ user: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);

    res.json({
      success: true,
      message: 'User and all associated financial data deleted.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminFeedback(req, res, next) {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const items = await Feedback.find(filter)
      .populate('user', 'name email profile.occupation')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, feedback: items });
  } catch (err) {
    next(err);
  }
}

export async function updateFeedbackStatus(req, res, next) {
  try {
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      {
        status: req.body.status,
        ...(req.body.adminNotes !== undefined ? { adminNotes: req.body.adminNotes } : {}),
      },
      { new: true, runValidators: true }
    ).populate('user', 'name email');

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback record not found' });
    }

    res.json({
      success: true,
      message: 'Feedback status updated',
      feedback,
    });
  } catch (err) {
    next(err);
  }
}
