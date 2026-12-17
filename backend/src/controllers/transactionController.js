import Transaction from '../models/Transaction.js';
import { buildTransactionsCsv } from '../utils/csv.js';

function buildTransactionFilter(userId, query) {
  const filter = { user: userId };

  if (query.type && ['income', 'expense'].includes(query.type)) {
    filter.type = query.type;
  }
  if (query.category && query.category !== 'all') {
    filter.category = query.category.toLowerCase();
  }
  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) {
      filter.date.$gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }
  if (query.search) {
    const safeRegex = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ note: safeRegex }, { category: safeRegex }, { paymentMethod: safeRegex }];
  }

  return filter;
}

export async function getTransactions(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const filter = buildTransactionFilter(req.user._id, req.query);

    const [transactions, total, totalsAgg] = await Promise.all([
      Transaction.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
    ]);

    const totalIncome = totalsAgg.find((t) => t._id === 'income')?.total || 0;
    const totalExpense = totalsAgg.find((t) => t._id === 'expense')?.total || 0;

    res.json({
      success: true,
      transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      totals: {
        income: totalIncome,
        expense: totalExpense,
        net: totalIncome - totalExpense,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createTransaction(req, res, next) {
  try {
    const payload = {
      ...req.body,
      user: req.user._id,
      date: req.body.date ? new Date(req.body.date) : new Date(),
    };

    const transaction = await Transaction.create(payload);
    res.status(201).json({
      success: true,
      message: 'Transaction recorded',
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(req, res, next) {
  try {
    const updateData = { ...req.body };
    if (updateData.date) {
      updateData.date = new Date(updateData.date);
    }

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({
      success: true,
      message: 'Transaction updated',
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(req, res, next) {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    next(err);
  }
}

export async function getMonthlyReport(req, res, next) {
  try {
    const now = new Date();
    const monthParam = req.query.month; // YYYY-MM
    let year = now.getUTCFullYear();
    let month = now.getUTCMonth() + 1;

    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      [year, month] = monthParam.split('-').map(Number);
    }

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));

    const [byCategory, byType] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id, type: 'expense', date: { $gte: start, $lt: end } } },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalIncome = byType.find((t) => t._id === 'income')?.total || 0;
    const totalExpense = byType.find((t) => t._id === 'expense')?.total || 0;

    res.json({
      success: true,
      report: {
        month: `${year}-${String(month).padStart(2, '0')}`,
        totalIncome,
        totalExpense,
        netSavings: totalIncome - totalExpense,
        savingsRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpense) / totalIncome) * 100) : 0,
        categories: byCategory.map((c) => ({
          category: c._id,
          total: c.total,
          count: c.count,
          percentage: totalExpense > 0 ? Math.round((c.total / totalExpense) * 100) : 0,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function exportTransactionsCsv(req, res, next) {
  try {
    const filter = buildTransactionFilter(req.user._id, req.query);
    if (req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)) {
      const [year, month] = req.query.month.split('-').map(Number);
      filter.date = {
        $gte: new Date(Date.UTC(year, month - 1, 1)),
        $lt: new Date(Date.UTC(year, month, 1)),
      };
    }

    const transactions = await Transaction.find(filter).sort({ date: -1 }).lean();
    const csv = buildTransactionsCsv(transactions);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="finhabit-transactions-report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
