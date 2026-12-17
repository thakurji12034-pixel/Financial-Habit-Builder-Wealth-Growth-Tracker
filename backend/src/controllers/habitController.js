import Habit from '../models/Habit.js';
import { computeHabitStats, getPeriodKey, MOTIVATIONAL_QUOTES } from '../utils/habitHelpers.js';

export async function getHabits(req, res, next) {
  try {
    const habits = await Habit.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    const now = new Date();

    const enriched = habits.map((habit) => ({
      ...habit,
      ...computeHabitStats(habit, now),
    }));

    const dueToday = enriched.filter((h) => h.isDueToday);
    const completedTodayCount = enriched.filter((h) => h.completedToday).length;
    const avgCompletionRate =
      enriched.length > 0
        ? Math.round(enriched.reduce((s, h) => s + h.completionRate, 0) / enriched.length)
        : 0;
    const bestStreak = enriched.reduce((m, h) => Math.max(m, h.longestStreak || 0), 0);

    res.json({
      success: true,
      habits: enriched,
      overview: {
        totalHabits: enriched.length,
        dueTodayCount: dueToday.length,
        completedTodayCount,
        avgCompletionRate,
        bestStreak,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createHabit(req, res, next) {
  try {
    const habit = await Habit.create({
      ...req.body,
      user: req.user._id,
      startDate: req.body.startDate ? new Date(req.body.startDate) : new Date(),
    });

    const stats = computeHabitStats(habit.toObject());
    res.status(201).json({
      success: true,
      message: 'Financial habit created',
      habit: { ...habit.toObject(), ...stats },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateHabit(req, res, next) {
  try {
    const updateData = { ...req.body };
    if (updateData.startDate) {
      updateData.startDate = new Date(updateData.startDate);
    }

    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!habit) {
      return res.status(404).json({ success: false, message: 'Habit not found' });
    }

    const stats = computeHabitStats(habit.toObject());
    res.json({
      success: true,
      message: 'Habit updated',
      habit: { ...habit.toObject(), ...stats },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteHabit(req, res, next) {
  try {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return res.status(404).json({ success: false, message: 'Habit not found' });
    }
    res.json({ success: true, message: 'Habit deleted' });
  } catch (err) {
    next(err);
  }
}

export async function completeHabit(req, res, next) {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
    if (!habit) {
      return res.status(404).json({ success: false, message: 'Habit not found' });
    }

    const targetDate = req.body.date ? new Date(req.body.date) : new Date();
    const periodKey = getPeriodKey(targetDate, habit.frequency);
    const existingIndex = habit.completionLogs.findIndex((l) => l.periodKey === periodKey);

    let action = 'completed';
    if (existingIndex >= 0) {
      // Toggle off if already completed in this period
      habit.completionLogs.splice(existingIndex, 1);
      action = 'unchecked';
    } else {
      habit.completionLogs.push({
        date: targetDate,
        periodKey,
        note: req.body.note || '',
      });
    }

    const stats = computeHabitStats(habit.toObject(), new Date());
    habit.currentStreak = stats.currentStreak;
    habit.longestStreak = Math.max(habit.longestStreak, stats.longestStreak);
    await habit.save();

    res.json({
      success: true,
      action,
      message:
        action === 'completed'
          ? `Great job! ${habit.name} marked complete (${habit.currentStreak} streak).`
          : `Unmarked ${habit.name} for current period.`,
      habit: { ...habit.toObject(), ...stats },
    });
  } catch (err) {
    next(err);
  }
}

export async function getHabitInsights(req, res, next) {
  try {
    const habits = await Habit.find({ user: req.user._id, isActive: true }).lean();
    const now = new Date();
    const enriched = habits.map((h) => ({ ...h, ...computeHabitStats(h, now) }));

    const dueToday = enriched.filter((h) => h.isDueToday);
    const topHabit = enriched.sort((a, b) => b.currentStreak - a.currentStreak)[0] || null;
    const quoteIndex = (now.getUTCDate() + enriched.length) % MOTIVATIONAL_QUOTES.length;

    const notifications = dueToday.map((h) => ({
      id: h._id,
      title: `Habit Due: ${h.name}`,
      frequency: h.frequency,
      reminderTime: h.reminderTime,
      message: `Reminder scheduled for ${h.reminderTime} — keep your ${h.currentStreak}-streak alive!`,
    }));

    res.json({
      success: true,
      quote: MOTIVATIONAL_QUOTES[quoteIndex],
      notifications,
      topHabit: topHabit
        ? { name: topHabit.name, currentStreak: topHabit.currentStreak, frequency: topHabit.frequency }
        : null,
    });
  } catch (err) {
    next(err);
  }
}
