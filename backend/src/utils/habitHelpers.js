export function getPeriodKey(dateInput, frequency = 'daily') {
  const d = new Date(dateInput);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');

  if (frequency === 'monthly') {
    return `${year}-${month}`;
  }

  if (frequency === 'weekly') {
    // ISO week number
    const temp = new Date(Date.UTC(year, d.getUTCMonth(), d.getUTCDate()));
    const dayNum = temp.getUTCDay() || 7;
    temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((temp - yearStart) / 86400000 + 1) / 7);
    return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  return `${year}-${month}-${day}`;
}

export function getPreviousPeriodKey(periodKey, frequency = 'daily') {
  if (frequency === 'monthly') {
    const [y, m] = periodKey.split('-').map(Number);
    const prev = new Date(Date.UTC(y, m - 2, 1));
    return getPeriodKey(prev, 'monthly');
  }

  if (frequency === 'weekly') {
    const [yearStr, weekStr] = periodKey.split('-W');
    const year = Number(yearStr);
    const week = Number(weekStr);
    // Approximate Monday of ISO week, subtract 7 days
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const dayNum = jan4.getUTCDay() || 7;
    const week1Monday = new Date(jan4);
    week1Monday.setUTCDate(jan4.getUTCDate() - (dayNum - 1));
    const targetMonday = new Date(week1Monday);
    targetMonday.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7 - 7);
    return getPeriodKey(targetMonday, 'weekly');
  }

  const [y, m, d] = periodKey.split('-').map(Number);
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  return getPeriodKey(prev, 'daily');
}

export function computeHabitStats(habit, now = new Date()) {
  const logs = habit.completionLogs || [];
  const periodSet = new Set(logs.map((l) => l.periodKey));
  const currentPeriod = getPeriodKey(now, habit.frequency);
  const prevPeriod = getPreviousPeriodKey(currentPeriod, habit.frequency);
  const completedToday = periodSet.has(currentPeriod);

  // Compute current consecutive streak ending at currentPeriod or prevPeriod
  let currentStreak = 0;
  let cursor = completedToday ? currentPeriod : prevPeriod;
  while (periodSet.has(cursor)) {
    currentStreak += 1;
    cursor = getPreviousPeriodKey(cursor, habit.frequency);
  }

  // Compute longest streak over all logged periods
  let longestStreak = Math.max(habit.longestStreak || 0, currentStreak);
  if (periodSet.size > 0) {
    const sorted = Array.from(periodSet).sort();
    let run = 1;
    for (let i = 1; i < sorted.length; i += 1) {
      if (getPreviousPeriodKey(sorted[i], habit.frequency) === sorted[i - 1]) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longestStreak) longestStreak = run;
    }
  }

  // Completion rate since startDate
  const start = new Date(habit.startDate || habit.createdAt || now);
  let expectedPeriods = 1;
  const diffMs = Math.max(0, now.getTime() - start.getTime());
  if (habit.frequency === 'daily') {
    expectedPeriods = Math.max(1, Math.floor(diffMs / 86400000) + 1);
  } else if (habit.frequency === 'weekly') {
    expectedPeriods = Math.max(1, Math.floor(diffMs / (7 * 86400000)) + 1);
  } else {
    expectedPeriods = Math.max(
      1,
      (now.getUTCFullYear() - start.getUTCFullYear()) * 12 +
        (now.getUTCMonth() - start.getUTCMonth()) +
        1
    );
  }
  const completionRate = Math.min(100, Math.round((periodSet.size / expectedPeriods) * 100));

  return {
    completedToday,
    isDueToday: !completedToday && habit.isActive !== false,
    currentStreak,
    longestStreak,
    completionRate,
    totalCompletions: periodSet.size,
  };
}

export const MOTIVATIONAL_QUOTES = [
  {
    quote: 'Do not save what is left after spending, but spend what is left after saving.',
    author: 'Warren Buffett',
  },
  {
    quote: 'Small daily drops of ₹100 invested consistently build an ocean of financial freedom.',
    author: 'FinHabit Wisdom',
  },
  {
    quote: 'A budget is telling your money where to go instead of wondering where it went.',
    author: 'Dave Ramsey',
  },
  {
    quote: 'Consistency beats intensity: a ₹2,000 monthly SIP started at 22 outperforms waiting for a big bonus.',
    author: 'FinHabit Insights',
  },
  {
    quote: 'Wealth is built quietly in daily habits—tracking every rupee is how clarity begins.',
    author: 'FinHabit Wisdom',
  },
  {
    quote: 'Beware of little expenses; a small leak will sink a great ship.',
    author: 'Benjamin Franklin',
  },
];
