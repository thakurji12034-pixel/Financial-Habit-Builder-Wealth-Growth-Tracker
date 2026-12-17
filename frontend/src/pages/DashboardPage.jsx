import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingDown,
  PiggyBank,
  Landmark,
  Flame,
  Target,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  BellRing,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { dashboardApi, habitApi } from '../api/endpoints';
import { formatINR, formatShortDate } from '../utils/formatters';
import { CardSkeleton, PanelSkeleton } from '../components/Skeletons';
import { useToast } from '../context/ToastContext';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { addToast } = useToast();

  const fetchDashboard = async () => {
    try {
      setError('');
      const res = await dashboardApi.getSummary();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleQuickComplete = async (habitId) => {
    try {
      const res = await habitApi.complete(habitId);
      addToast(res.message);
      fetchDashboard();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update habit', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PanelSkeleton height="h-72 lg:col-span-2" />
          <PanelSkeleton height="h-72" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
        <p className="font-semibold">{error}</p>
        <button
          onClick={fetchDashboard}
          className="mt-3 px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, dueTodayHabits, habits, goals, recentTransactions, netWorthTrend, quote } = data;

  const statCards = [
    {
      label: 'Monthly Income',
      value: formatINR(summary.monthlyIncome),
      sub: `All-time: ${formatINR(summary.totalIncomeAllTime)}`,
      icon: Wallet,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
    },
    {
      label: 'Monthly Expenses',
      value: formatINR(summary.monthlyExpense),
      sub: `Savings this month: ${formatINR(summary.monthlySavings)}`,
      icon: TrendingDown,
      color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      label: 'Total Goal Savings',
      value: formatINR(summary.totalSavings),
      sub: `${summary.activeGoalsCount} active goals · ${summary.avgGoalProgress}% avg`,
      icon: PiggyBank,
      color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      label: 'Total Net Worth',
      value: formatINR(summary.netWorth),
      sub: `Investments: ${formatINR(summary.totalAssetsValue)}`,
      icon: Landmark,
      color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Due-Today Habit Reminder Banner */}
      {dueTodayHabits.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-4 sm:p-5 shadow-lg shadow-emerald-600/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-white/15 shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base">
                {dueTodayHabits.length} Financial Habit{dueTodayHabits.length > 1 ? 's' : ''} Due Today!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50/90 mt-0.5">
                Keep your momentum going: {dueTodayHabits.map((h) => h.name).join(' · ')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => handleQuickComplete(dueTodayHabits[0]._id)}
              className="px-3.5 py-2 rounded-xl bg-white text-emerald-700 font-semibold text-xs hover:bg-emerald-50 transition"
            >
              Complete "{dueTodayHabits[0].name.slice(0, 22)}"
            </button>
            <Link
              to="/habits"
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition"
            >
              View All
            </Link>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{card.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Main Grid: Net Worth Growth + Habit Streaks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Net Worth Trend Chart */}
        <div className="lg:col-span-2 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Wealth Growth Trajectory</h3>
              <p className="text-xs text-slate-500">Monthly net worth progression (INR)</p>
            </div>
            <Link
              to="/wealth"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Full Analytics →
            </Link>
          </div>
          {netWorthTrend.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-slate-500">
              <p>No monthly snapshots recorded yet.</p>
              <Link to="/wealth" className="mt-2 text-emerald-600 font-semibold hover:underline">
                Record your first Net Worth Snapshot →
              </Link>
            </div>
          ) : (
            <div className="h-60 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={netWorthTrend}>
                  <defs>
                    <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Area
                    type="monotone"
                    dataKey="netWorth"
                    name="Net Worth"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fill="url(#nwGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Active Habit Streaks */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-base">Active Habit Streaks</h3>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
              Best: {summary.topStreak}
            </span>
          </div>

          <div className="space-y-3 flex-1">
            {habits.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                No habits created yet. Build your first daily saving habit!
              </p>
            ) : (
              habits.map((h) => (
                <div
                  key={h._id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{h.name}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {h.frequency} · {h.completionRate}% consistency
                    </p>
                  </div>
                  <button
                    onClick={() => handleQuickComplete(h._id)}
                    className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      h.completedToday
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{h.currentStreak}🔥</span>
                  </button>
                </div>
              ))
            )}
          </div>

          <Link
            to="/habits"
            className="mt-4 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Manage All Habits ({summary.totalHabits}) →
          </Link>
        </div>
      </div>

      {/* Bottom Grid: Savings Goals Progress + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Goal Progress */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-base">Savings Goal Progress</h3>
            </div>
            <Link to="/goals" className="text-xs font-semibold text-emerald-600 hover:underline">
              All Goals →
            </Link>
          </div>
          {goals.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No savings goals yet. Set an Emergency Fund or Travel goal!
            </p>
          ) : (
            <div className="space-y-4">
              {goals.map((g) => (
                <div key={g._id}>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="font-semibold">{g.title}</span>
                    <span className="text-xs text-slate-500">
                      {formatINR(g.currentAmount)} / {formatINR(g.targetAmount)} ({g.progressPercent}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                      style={{ width: `${g.progressPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base">Recent Transactions</h3>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-emerald-600 hover:underline"
            >
              Add / View All →
            </Link>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No transactions logged yet. Start by adding your income or today's expenses!
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentTransactions.map((tx) => (
                <div key={tx._id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {tx.note || tx.category}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {tx.category} · {formatShortDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold shrink-0 ${
                      tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Motivational Quote Footer */}
      {quote && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <span className="font-semibold">"{quote.quote}"</span>{' '}
            <span className="text-slate-500 dark:text-slate-400">— {quote.author}</span>
          </p>
        </div>
      )}
    </div>
  );
}
