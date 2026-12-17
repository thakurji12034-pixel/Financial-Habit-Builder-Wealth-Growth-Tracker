import Transaction from '../models/Transaction.js';
import Habit from '../models/Habit.js';
import SavingsGoal from '../models/SavingsGoal.js';
import Asset from '../models/Asset.js';
import NetWorthSnapshot from '../models/NetWorthSnapshot.js';
import { computeHabitStats, MOTIVATIONAL_QUOTES } from '../utils/habitHelpers.js';

export async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user._id;
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    const [monthlyAgg, allTimeAgg, recentTransactions, habits, goals, assets, snapshots] =
      await Promise.all([
        Transaction.aggregate([
          {
            $match: {
              user: userId,
              date: { $gte: monthStart, $lt: nextMonthStart },
            },
          },
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
            },
          },
        ]),
        Transaction.aggregate([
          { $match: { user: userId } },
          {
            $group: {
              _id: '$type',
              total: { $sum: '$amount' },
            },
          },
        ]),
        Transaction.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(6).lean(),
        Habit.find({ user: userId, isActive: true }).sort({ createdAt: -1 }).lean(),
        SavingsGoal.find({ user: userId }).sort({ createdAt: -1 }).lean(),
        Asset.find({ user: userId }).lean(),
        NetWorthSnapshot.find({ user: userId }).sort({ month: 1 }).limit(6).lean(),
      ]);

    const monthlyIncome = monthlyAgg.find((a) => a._id === 'income')?.total || 0;
    const monthlyExpense = monthlyAgg.find((a) => a._id === 'expense')?.total || 0;
    const monthlySavings = Math.max(0, monthlyIncome - monthlyExpense);

    const totalIncomeAllTime = allTimeAgg.find((a) => a._id === 'income')?.total || 0;
    const totalExpenseAllTime = allTimeAgg.find((a) => a._id === 'expense')?.total || 0;

    const totalAssetsValue = assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
    const totalGoalSavings = goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0);
    const cashSurplus = Math.max(0, totalIncomeAllTime - totalExpenseAllTime);
    const totalSavings = totalGoalSavings || cashSurplus;
    const netWorth = totalAssetsValue + totalGoalSavings;

    const enrichedHabits = habits.map((h) => ({
      ...h,
      ...computeHabitStats(h, now),
    }));

    const dueTodayHabits = enrichedHabits.filter((h) => h.isDueToday);
    const topStreakHabit = enrichedHabits.reduce(
      (best, h) => (!best || h.currentStreak > best.currentStreak ? h : best),
      null
    );
    const activeStreaksCount = enrichedHabits.filter((h) => h.currentStreak > 0).length;
    const avgHabitCompletion =
      enrichedHabits.length > 0
        ? Math.round(
            enrichedHabits.reduce((sum, h) => sum + h.completionRate, 0) / enrichedHabits.length
          )
        : 0;

    const enrichedGoals = goals.map((g) => ({
      ...g,
      progressPercent:
        g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0,
    }));

    const avgGoalProgress =
      enrichedGoals.length > 0
        ? Math.round(
            enrichedGoals.reduce((sum, g) => sum + g.progressPercent, 0) / enrichedGoals.length
          )
        : 0;

    const quote =
      MOTIVATIONAL_QUOTES[now.getUTCDate() % MOTIVATIONAL_QUOTES.length] || MOTIVATIONAL_QUOTES[0];

    res.json({
      success: true,
      summary: {
        monthlyIncome,
        monthlyExpense,
        monthlySavings,
        totalIncomeAllTime,
        totalExpenseAllTime,
        totalAssetsValue,
        totalSavings,
        netWorth,
        activeStreaksCount,
        topStreak: topStreakHabit ? topStreakHabit.currentStreak : 0,
        avgHabitCompletion,
        totalHabits: enrichedHabits.length,
        dueTodayCount: dueTodayHabits.length,
        avgGoalProgress,
        activeGoalsCount: enrichedGoals.filter((g) => g.status === 'active').length,
      },
      dueTodayHabits: dueTodayHabits.slice(0, 5),
      habits: enrichedHabits.slice(0, 5),
      goals: enrichedGoals.slice(0, 4),
      recentTransactions,
      netWorthTrend: snapshots,
      quote,
    });
  } catch (err) {
    next(err);
  }
}
