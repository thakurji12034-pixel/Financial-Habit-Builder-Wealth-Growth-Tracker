import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import IncomeSource from '../models/IncomeSource.js';
import Transaction from '../models/Transaction.js';
import Habit from '../models/Habit.js';
import SavingsGoal from '../models/SavingsGoal.js';
import Asset from '../models/Asset.js';
import NetWorthSnapshot from '../models/NetWorthSnapshot.js';
import Feedback from '../models/Feedback.js';
import { getPeriodKey, computeHabitStats } from '../utils/habitHelpers.js';

function daysAgo(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d;
}

function monthsAgoDate(monthsBack, dayOfMonth = 5) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, dayOfMonth));
}

function monthKey(monthsBack) {
  const d = monthsAgoDate(monthsBack, 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function daysFromNow(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function buildDailyLogs(streakDays, skipToday = false) {
  const logs = [];
  const startOffset = skipToday ? 1 : 0;
  for (let i = startOffset; i < streakDays + startOffset; i += 1) {
    const dt = daysAgo(i);
    logs.push({
      date: dt,
      periodKey: getPeriodKey(dt, 'daily'),
      note: 'Completed on schedule',
    });
  }
  return logs;
}

function buildWeeklyLogs(streakWeeks, skipThisWeek = false) {
  const logs = [];
  const startOffset = skipThisWeek ? 1 : 0;
  for (let w = startOffset; w < streakWeeks + startOffset; w += 1) {
    const dt = daysAgo(w * 7);
    logs.push({
      date: dt,
      periodKey: getPeriodKey(dt, 'weekly'),
      note: 'Weekly financial check-in',
    });
  }
  return logs;
}

function buildMonthlyLogs(streakMonths) {
  const logs = [];
  for (let m = 0; m < streakMonths; m += 1) {
    const dt = monthsAgoDate(m, 7);
    logs.push({
      date: dt,
      periodKey: getPeriodKey(dt, 'monthly'),
      note: 'SIP & savings transfer done',
    });
  }
  return logs;
}

const SAMPLE_USERS = [
  {
    name: 'Aarav Sharma',
    email: 'aarav@finhabit.in',
    phone: '+91 98765 43210',
    occupation: 'Software Engineer',
    monthlyIncome: 78000,
    financialGoals: ['Build 6-month emergency fund', 'Invest ₹15,000/month in SIPs'],
    rent: 18500,
    sipAmount: 15000,
    streakBase: 18,
    baseAssets: 195000,
  },
  {
    name: 'Priya Nair',
    email: 'priya@finhabit.in',
    phone: '+91 98201 55421',
    occupation: 'Product Analyst',
    monthlyIncome: 65000,
    financialGoals: ['Save for Goa trip', 'Buy a MacBook Air'],
    rent: 16000,
    sipAmount: 12000,
    streakBase: 14,
    baseAssets: 142000,
  },
  {
    name: 'Rohan Deshmukh',
    email: 'rohan@finhabit.in',
    phone: '+91 97654 11209',
    occupation: 'MBA Student (Intern)',
    monthlyIncome: 22000,
    financialGoals: ['Zero credit card debt', 'Emergency fund of Rs 50,000'],
    rent: 7500,
    sipAmount: 3000,
    streakBase: 11,
    baseAssets: 38000,
  },
  {
    name: 'Ananya Iyer',
    email: 'ananya@finhabit.in',
    phone: '+91 99001 88776',
    occupation: 'UX Designer',
    monthlyIncome: 58000,
    financialGoals: ['Build freelance buffer', 'Invest in Gold & Nifty 50'],
    rent: 14500,
    sipAmount: 10000,
    streakBase: 22,
    baseAssets: 168000,
  },
  {
    name: 'Kabir Malhotra',
    email: 'kabir@finhabit.in',
    phone: '+91 98112 33445',
    occupation: 'Chartered Accountant (Junior)',
    monthlyIncome: 48000,
    financialGoals: ['Max out PPF limit', 'Track every expense daily'],
    rent: 12000,
    sipAmount: 9000,
    streakBase: 9,
    baseAssets: 118000,
  },
  {
    name: 'Sneha Kulkarni',
    email: 'sneha@finhabit.in',
    phone: '+91 94440 22991',
    occupation: 'M.Tech Scholar & Freelancer',
    monthlyIncome: 30000,
    financialGoals: ['Upgrade work laptop', 'Save 30% of freelance income'],
    rent: 8500,
    sipAmount: 5000,
    streakBase: 15,
    baseAssets: 64000,
  },
];

export async function seedDatabase({ clearExisting = true } = {}) {
  if (clearExisting) {
    await Promise.all([
      User.deleteMany({}),
      IncomeSource.deleteMany({}),
      Transaction.deleteMany({}),
      Habit.deleteMany({}),
      SavingsGoal.deleteMany({}),
      Asset.deleteMany({}),
      NetWorthSnapshot.deleteMany({}),
      Feedback.deleteMany({}),
    ]);
  }

  const adminHash = await bcrypt.hash('Admin@FinHabit2026', 12);
  const userHash = await bcrypt.hash('FinHabit@123', 12);

  const admin = await User.create({
    name: 'Vikramaditya Rao',
    email: 'admin@finhabit.in',
    passwordHash: adminHash,
    phone: '+91 98000 00001',
    role: 'admin',
    status: 'active',
    profile: {
      occupation: 'Platform Administrator',
      monthlyIncome: 120000,
      financialGoals: ['Ensure healthy community engagement'],
      currency: 'INR',
    },
  });

  const createdUsers = [];

  for (let idx = 0; idx < SAMPLE_USERS.length; idx += 1) {
    const spec = SAMPLE_USERS[idx];
    const user = await User.create({
      name: spec.name,
      email: spec.email,
      passwordHash: userHash,
      phone: spec.phone,
      role: 'user',
      status: 'active',
      profile: {
        occupation: spec.occupation,
        monthlyIncome: spec.monthlyIncome,
        financialGoals: spec.financialGoals,
        currency: 'INR',
      },
      lastActiveAt: daysAgo(idx % 3),
    });
    createdUsers.push(user);

    // Income sources
    await IncomeSource.insertMany([
      {
        user: user._id,
        name: spec.occupation.includes('Student') ? 'Monthly Internship Stipend' : 'Primary Monthly Salary',
        amount: spec.monthlyIncome,
        frequency: 'monthly',
        category: spec.occupation.includes('Student') ? 'stipend' : 'salary',
        isActive: true,
      },
      {
        user: user._id,
        name: 'Weekend Freelance / Consulting',
        amount: Math.round(spec.monthlyIncome * 0.15),
        frequency: 'freelance',
        category: 'freelance',
        isActive: true,
      },
    ]);

    // 6 months of realistic Indian transactions
    const txBatch = [];
    for (let m = 5; m >= 0; m -= 1) {
      const salaryDate = monthsAgoDate(m, 1);
      txBatch.push({
        user: user._id,
        type: 'income',
        category: 'salary',
        amount: spec.monthlyIncome,
        date: salaryDate,
        note: spec.occupation.includes('Student') ? 'Monthly internship stipend credited' : 'Monthly salary credited',
        paymentMethod: 'Bank Transfer',
      });

      if (m % 2 === 0) {
        txBatch.push({
          user: user._id,
          type: 'income',
          category: 'freelance',
          amount: Math.round(spec.monthlyIncome * 0.12),
          date: monthsAgoDate(m, 16),
          note: 'Side project milestone payout',
          paymentMethod: 'Bank Transfer',
        });
      }

      txBatch.push(
        {
          user: user._id,
          type: 'expense',
          category: 'rent',
          amount: spec.rent,
          date: monthsAgoDate(m, 3),
          note: 'Monthly house / PG rent via UPI',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'food',
          amount: 4200 + idx * 350 + (m % 2) * 450,
          date: monthsAgoDate(m, 8),
          note: 'BigBasket groceries & Swiggy/Zomato orders',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'transport',
          amount: 1800 + idx * 200,
          date: monthsAgoDate(m, 11),
          note: 'Metro card recharge, Uber & petrol',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'bills',
          amount: 2100 + idx * 150,
          date: monthsAgoDate(m, 14),
          note: 'JioFiber broadband, mobile & electricity bill',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'shopping',
          amount: 2400 + (m % 3) * 800,
          date: monthsAgoDate(m, 18),
          note: 'Myntra essentials & Amazon household items',
          paymentMethod: 'Credit Card',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'entertainment',
          amount: 1100 + (m % 2) * 400,
          date: monthsAgoDate(m, 21),
          note: 'BookMyShow weekend movie & OTT subscriptions',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'health',
          amount: 950 + (m % 2) * 300,
          date: monthsAgoDate(m, 23),
          note: 'Pharmacy & gym membership',
          paymentMethod: 'UPI',
        },
        {
          user: user._id,
          type: 'expense',
          category: 'education',
          amount: 1200 + idx * 100,
          date: monthsAgoDate(m, 25),
          note: 'Upskilling course & technical books',
          paymentMethod: 'Debit Card',
        }
      );
    }

    // Add a transaction from today/yesterday so current month dashboard looks fresh
    txBatch.push(
      {
        user: user._id,
        type: 'expense',
        category: 'food',
        amount: 340,
        date: daysAgo(1),
        note: 'Swiggy lunch bowl & filter coffee',
        paymentMethod: 'UPI',
      },
      {
        user: user._id,
        type: 'expense',
        category: 'transport',
        amount: 220,
        date: new Date(),
        note: 'Metro & auto commute',
        paymentMethod: 'UPI',
      }
    );

    await Transaction.insertMany(txBatch);

    // Habits with real streaks
    const habitDefs = [
      {
        name: 'Save Rs 200 daily in micro-jar',
        description: 'Transfer Rs 200 to savings pocket before evening',
        category: 'saving',
        frequency: 'daily',
        startDate: daysAgo(45),
        completionLogs: buildDailyLogs(spec.streakBase, idx % 2 === 0),
        reminderTime: '20:30',
      },
      {
        name: 'Track every UPI expense daily',
        description: 'Log Swiggy, Metro, and chai spends before sleep',
        category: 'tracking',
        frequency: 'daily',
        startDate: daysAgo(40),
        completionLogs: buildDailyLogs(Math.max(4, spec.streakBase - 3), false),
        reminderTime: '21:30',
      },
      {
        name: 'Review weekly spending budget',
        description: 'Check category limits every Sunday evening',
        category: 'budgeting',
        frequency: 'weekly',
        startDate: daysAgo(60),
        completionLogs: buildWeeklyLogs(6, idx % 3 === 0),
        reminderTime: '18:00',
      },
      {
        name: 'Invest monthly SIP on time',
        description: `Auto-debit Rs ${spec.sipAmount.toLocaleString('en-IN')} into Nifty 50 Index fund`,
        category: 'investing',
        frequency: 'monthly',
        startDate: monthsAgoDate(5, 1),
        completionLogs: buildMonthlyLogs(5),
        reminderTime: '10:00',
      },
    ];

    for (const hDef of habitDefs) {
      const stats = computeHabitStats(hDef, new Date());
      await Habit.create({
        ...hDef,
        user: user._id,
        currentStreak: stats.currentStreak,
        longestStreak: Math.max(stats.longestStreak, stats.currentStreak + 2),
      });
    }

    // Savings Goals (Emergency Fund Rs 50,000, Goa Trip Rs 25,000, New Laptop Rs 60,000)
    const emergencySaved = Math.min(50000, 22000 + idx * 4500);
    const goaSaved = idx === 0 ? 25000 : 9500 + idx * 2500;
    const laptopSaved = 18000 + idx * 5000;

    await SavingsGoal.insertMany([
      {
        user: user._id,
        title: 'Emergency Fund',
        category: 'emergency',
        targetAmount: 50000,
        currentAmount: emergencySaved,
        deadline: daysFromNow(120),
        status: emergencySaved >= 50000 ? 'completed' : 'active',
        contributions: [
          { amount: Math.round(emergencySaved * 0.6), date: monthsAgoDate(2, 5), note: 'Bonus allocation' },
          { amount: Math.round(emergencySaved * 0.4), date: monthsAgoDate(0, 4), note: 'Monthly savings transfer' },
        ],
      },
      {
        user: user._id,
        title: 'Goa Trip',
        category: 'travel',
        targetAmount: 25000,
        currentAmount: goaSaved,
        deadline: daysFromNow(75),
        status: goaSaved >= 25000 ? 'completed' : 'active',
        contributions: [
          { amount: goaSaved, date: monthsAgoDate(1, 10), note: 'Travel jar deposit' },
        ],
      },
      {
        user: user._id,
        title: 'New Laptop',
        category: 'gadget',
        targetAmount: 60000,
        currentAmount: laptopSaved,
        deadline: daysFromNow(180),
        status: laptopSaved >= 60000 ? 'completed' : 'active',
        contributions: [
          { amount: laptopSaved, date: monthsAgoDate(1, 20), note: 'Tech upgrade fund' },
        ],
      },
    ]);

    // Assets & Investments
    const mfInvested = Math.round(spec.baseAssets * 0.45);
    const fdInvested = Math.round(spec.baseAssets * 0.30);
    const goldInvested = Math.round(spec.baseAssets * 0.15);
    const stocksInvested = Math.round(spec.baseAssets * 0.10);

    await Asset.insertMany([
      {
        user: user._id,
        name: 'UTI Nifty 50 Index Fund (SIP)',
        type: 'sip',
        investedAmount: mfInvested,
        currentValue: Math.round(mfInvested * 1.14),
        notes: 'Monthly SIP on 5th',
      },
      {
        user: user._id,
        name: 'HDFC / SBI Fixed Deposit',
        type: 'fd',
        investedAmount: fdInvested,
        currentValue: Math.round(fdInvested * 1.07),
        notes: '7.1% p.a. emergency ladder FD',
      },
      {
        user: user._id,
        name: 'Sovereign Gold Bond / Digital Gold',
        type: 'gold',
        investedAmount: goldInvested,
        currentValue: Math.round(goldInvested * 1.18),
        notes: '24K gold hedge',
      },
      {
        user: user._id,
        name: 'Zerodha Bluechip Equity Basket',
        type: 'stocks',
        investedAmount: stocksInvested,
        currentValue: Math.round(stocksInvested * 1.11),
        notes: 'Long-term large cap holdings',
      },
    ]);

    // 6-month Net Worth Snapshots showing steady growth
    const totalGoalSaved = emergencySaved + goaSaved + laptopSaved;
    const currentAssetsTotal = Math.round(
      mfInvested * 1.14 + fdInvested * 1.07 + goldInvested * 1.18 + stocksInvested * 1.11
    );

    const snapshots = [];
    for (let m = 5; m >= 0; m -= 1) {
      const growthFactor = 1 - m * 0.085;
      const snapAssets = Math.round(currentAssetsTotal * growthFactor);
      const snapSavings = Math.round(totalGoalSaved * growthFactor);
      snapshots.push({
        user: user._id,
        month: monthKey(m),
        totalAssets: snapAssets,
        totalSavings: snapSavings,
        netWorth: snapAssets + snapSavings,
        monthlyIncome: spec.monthlyIncome,
        monthlyExpense: Math.round(spec.rent + 12500 + idx * 600),
      });
    }
    await NetWorthSnapshot.insertMany(snapshots);
  }

  // Realistic Feedback items
  await Feedback.insertMany([
    {
      user: createdUsers[0]._id,
      subject: 'Add dark mode chart contrast toggle',
      category: 'feature',
      message: 'The wealth growth line chart looks great, would love slightly brighter gridlines in dark mode.',
      status: 'resolved',
      adminNotes: 'Improved chart gridline opacity in v1.0 release.',
    },
    {
      user: createdUsers[1]._id,
      subject: 'CSV export includes all filtered transactions accurately',
      category: 'feedback',
      message: 'Downloaded my monthly report for CA filing and the INR columns opened cleanly in Excel.',
      status: 'closed',
      adminNotes: 'Thank you for the positive feedback!',
    },
    {
      user: createdUsers[2]._id,
      subject: 'Custom reminder sound option for daily habit',
      category: 'feature',
      message: 'As an MBA student I check expenses at 10 PM; browser notification sound would be helpful.',
      status: 'in_progress',
      adminNotes: 'Queued for next notification sprint.',
    },
    {
      user: createdUsers[3]._id,
      subject: 'Goal milestone celebration badge',
      category: 'feedback',
      message: 'Hit 100% on my Goa Trip goal! A downloadable milestone card would be awesome.',
      status: 'open',
      adminNotes: '',
    },
  ]);

  console.log('Seeded FinHabit database successfully:');
  console.log(`- Admin: ${admin.email} / Admin@FinHabit2026`);
  console.log(`- Users (${createdUsers.length}): ${createdUsers.map((u) => u.email).join(', ')} (password: FinHabit@123)`);

  return { admin, users: createdUsers };
}

// Run when invoked directly via `node src/seed/seedData.js`
const isMainModule =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('src/seed/seedData.js');

if (isMainModule) {
  connectDB()
    .then(() => seedDatabase())
    .then(async () => {
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await mongoose.disconnect();
      process.exit(1);
    });
}
