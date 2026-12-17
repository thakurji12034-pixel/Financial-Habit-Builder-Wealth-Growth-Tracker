import Asset from '../models/Asset.js';
import NetWorthSnapshot from '../models/NetWorthSnapshot.js';
import Transaction from '../models/Transaction.js';
import SavingsGoal from '../models/SavingsGoal.js';

export async function getAssets(req, res, next) {
  try {
    const assets = await Asset.find({ user: req.user._id }).sort({ currentValue: -1 }).lean();
    const totalInvested = assets.reduce((sum, a) => sum + (a.investedAmount || 0), 0);
    const totalCurrentValue = assets.reduce((sum, a) => sum + (a.currentValue || 0), 0);
    const totalGain = totalCurrentValue - totalInvested;
    const gainPercent = totalInvested > 0 ? Math.round((totalGain / totalInvested) * 1000) / 10 : 0;

    res.json({
      success: true,
      assets,
      summary: {
        totalInvested,
        totalCurrentValue,
        totalGain,
        gainPercent,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createAsset(req, res, next) {
  try {
    const asset = await Asset.create({
      ...req.body,
      user: req.user._id,
      lastUpdated: new Date(),
    });
    res.status(201).json({ success: true, message: 'Asset added', asset });
  } catch (err) {
    next(err);
  }
}

export async function updateAsset(req, res, next) {
  try {
    const asset = await Asset.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { ...req.body, lastUpdated: new Date() },
      { new: true, runValidators: true }
    );
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, message: 'Asset updated', asset });
  } catch (err) {
    next(err);
  }
}

export async function deleteAsset(req, res, next) {
  try {
    const asset = await Asset.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!asset) {
      return res.status(404).json({ success: false, message: 'Asset not found' });
    }
    res.json({ success: true, message: 'Asset removed' });
  } catch (err) {
    next(err);
  }
}

export async function getSnapshots(req, res, next) {
  try {
    const snapshots = await NetWorthSnapshot.find({ user: req.user._id })
      .sort({ month: 1 })
      .lean();
    res.json({ success: true, snapshots });
  } catch (err) {
    next(err);
  }
}

export async function recordSnapshot(req, res, next) {
  try {
    const now = new Date();
    const currentMonth =
      req.body.month ||
      `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    const [assets, goals] = await Promise.all([
      Asset.find({ user: req.user._id }).lean(),
      SavingsGoal.find({ user: req.user._id }).lean(),
    ]);

    const computedAssets = assets.reduce((s, a) => s + (a.currentValue || 0), 0);
    const computedSavings = goals.reduce((s, g) => s + (g.currentAmount || 0), 0);

    const totalAssets = req.body.totalAssets ?? computedAssets;
    const totalSavings = req.body.totalSavings ?? computedSavings;
    const netWorth = totalAssets + totalSavings;

    const [year, monthNum] = currentMonth.split('-').map(Number);
    const mStart = new Date(Date.UTC(year, monthNum - 1, 1));
    const mEnd = new Date(Date.UTC(year, monthNum, 1));

    const monthTx = await Transaction.aggregate([
      { $match: { user: req.user._id, date: { $gte: mStart, $lt: mEnd } } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]);

    const monthlyIncome = monthTx.find((t) => t._id === 'income')?.total || 0;
    const monthlyExpense = monthTx.find((t) => t._id === 'expense')?.total || 0;

    const snapshot = await NetWorthSnapshot.findOneAndUpdate(
      { user: req.user._id, month: currentMonth },
      {
        user: req.user._id,
        month: currentMonth,
        totalAssets,
        totalSavings,
        netWorth,
        monthlyIncome,
        monthlyExpense,
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      success: true,
      message: `Net worth snapshot saved for ${currentMonth}`,
      snapshot,
    });
  } catch (err) {
    next(err);
  }
}

export async function getWealthAnalytics(req, res, next) {
  try {
    const userId = req.user._id;
    const now = new Date();
    const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [snapshots, monthlyCashflow, expenseByCategory, assets, goals] = await Promise.all([
      NetWorthSnapshot.find({ user: userId }).sort({ month: 1 }).lean(),
      Transaction.aggregate([
        { $match: { user: userId, date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: userId, type: 'expense', date: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Asset.find({ user: userId }).lean(),
      SavingsGoal.find({ user: userId }).lean(),
    ]);

    // Build continuous 6-month Income vs Expense & Savings Trend series
    const monthMap = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, {
        month: key,
        income: 0,
        expense: 0,
        savings: 0,
      });
    }

    for (const row of monthlyCashflow) {
      const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
      const entry = monthMap.get(key);
      if (entry) {
        if (row._id.type === 'income') entry.income = row.total;
        if (row._id.type === 'expense') entry.expense = row.total;
        entry.savings = Math.max(0, entry.income - entry.expense);
      }
    }

    const totalAssetsValue = assets.reduce((s, a) => s + (a.currentValue || 0), 0);
    const totalInvested = assets.reduce((s, a) => s + (a.investedAmount || 0), 0);
    const totalGoalSavings = goals.reduce((s, g) => s + (g.currentAmount || 0), 0);
    const currentNetWorth = totalAssetsValue + totalGoalSavings;

    const assetAllocationMap = {};
    for (const asset of assets) {
      assetAllocationMap[asset.type] = (assetAllocationMap[asset.type] || 0) + asset.currentValue;
    }

    res.json({
      success: true,
      overview: {
        currentNetWorth,
        totalAssetsValue,
        totalInvested,
        investmentGain: totalAssetsValue - totalInvested,
        totalGoalSavings,
      },
      netWorthHistory: snapshots,
      incomeVsExpense: Array.from(monthMap.values()),
      expenseByCategory: expenseByCategory.map((c) => ({
        category: c._id,
        value: c.total,
      })),
      assetAllocation: Object.entries(assetAllocationMap).map(([type, value]) => ({
        type,
        value,
      })),
    });
  } catch (err) {
    next(err);
  }
}
