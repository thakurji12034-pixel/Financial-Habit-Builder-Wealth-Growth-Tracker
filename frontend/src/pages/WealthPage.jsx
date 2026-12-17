import { useEffect, useState, useCallback } from 'react';
import {
  TrendingUp,
  Plus,
  Camera,
  Pencil,
  Trash2,
  Landmark,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { wealthApi } from '../api/endpoints';
import { formatINR, CATEGORY_COLORS, ASSET_TYPE_LABELS } from '../utils/formatters';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import { CardSkeleton, PanelSkeleton } from '../components/Skeletons';

export function WealthPage() {
  const { addToast } = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState({
    name: '',
    type: 'sip',
    investedAmount: '',
    currentValue: '',
    notes: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, listRes] = await Promise.all([wealthApi.analytics(), wealthApi.getAssets()]);
      setAnalytics(aRes);
      setAssets(listRes.assets || []);
    } catch {
      addToast('Failed to load wealth analytics', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleRecordSnapshot = async () => {
    try {
      const res = await wealthApi.recordSnapshot();
      addToast(res.message);
      loadAll();
    } catch {
      addToast('Could not record net worth snapshot', 'error');
    }
  };

  const openAddAsset = () => {
    setEditingAsset(null);
    setAssetForm({ name: '', type: 'sip', investedAmount: '', currentValue: '', notes: '' });
    setAssetModalOpen(true);
  };

  const openEditAsset = (asset) => {
    setEditingAsset(asset);
    setAssetForm({
      name: asset.name,
      type: asset.type,
      investedAmount: asset.investedAmount,
      currentValue: asset.currentValue,
      notes: asset.notes || '',
    });
    setAssetModalOpen(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    if (!assetForm.name.trim()) {
      addToast('Asset name is required', 'error');
      return;
    }
    try {
      const payload = {
        ...assetForm,
        investedAmount: Number(assetForm.investedAmount) || 0,
        currentValue: Number(assetForm.currentValue) || 0,
      };
      if (editingAsset) {
        await wealthApi.updateAsset(editingAsset._id, payload);
        addToast('Investment updated');
      } else {
        await wealthApi.createAsset(payload);
        addToast('Investment added');
      }
      setAssetModalOpen(false);
      loadAll();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error saving asset', 'error');
    }
  };

  const handleDeleteAsset = async (id) => {
    try {
      await wealthApi.removeAsset(id);
      addToast('Asset removed');
      loadAll();
    } catch {
      addToast('Could not remove asset', 'error');
    }
  };

  if (loading || !analytics) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PanelSkeleton height="h-72" />
          <PanelSkeleton height="h-72" />
        </div>
      </div>
    );
  }

  const { overview, netWorthHistory, incomeVsExpense, expenseByCategory } = analytics;
  const gainPositive = overview.investmentGain >= 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Wealth Analytics & Assets</h2>
          <p className="text-sm text-slate-500">
            Track SIPs, FDs, Gold, Equities, cashflow trends, and monthly net worth snapshots.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRecordSnapshot}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100"
          >
            <Camera className="w-4 h-4" />
            <span>Save Monthly Snapshot</span>
          </button>
          <button
            onClick={openAddAsset}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Asset / Investment</span>
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Current Net Worth</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {formatINR(overview.currentNetWorth)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Total Investments</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {formatINR(overview.totalAssetsValue)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Invested: {formatINR(overview.totalInvested)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Portfolio Gain / Loss</p>
          <p
            className={`text-2xl font-extrabold mt-1 ${
              gainPositive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {gainPositive ? '+' : ''}
            {formatINR(overview.investmentGain)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Goal Savings Corpus</p>
          <p className="text-2xl font-extrabold text-teal-600 mt-1">
            {formatINR(overview.totalGoalSavings)}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Net Worth Growth Line Chart */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-1">Net Worth Growth Over Time</h3>
          <p className="text-xs text-slate-500 mb-4">Assets + Goal Savings monthly snapshots</p>
          {netWorthHistory.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">
              Click "Save Monthly Snapshot" to start plotting your net worth history.
            </p>
          ) : (
            <div className="h-64 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height={256}>
                <LineChart data={netWorthHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="netWorth"
                    name="Net Worth"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalAssets"
                    name="Investments"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* 2. Income vs Expense Bar Chart */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-1">Income vs Expenses (6 Months)</h3>
          <p className="text-xs text-slate-500 mb-4">Monthly cash inflow and outflow comparison</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={incomeVsExpense}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Category-wise Expense Pie Chart */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-1">Category-wise Expense Breakdown</h3>
          <p className="text-xs text-slate-500 mb-4">Where your money went over the last 6 months</p>
          {expenseByCategory.length === 0 ? (
            <p className="text-sm text-slate-500 py-16 text-center">No expense data yet.</p>
          ) : (
            <div className="min-h-64 flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:w-2/3 h-64 min-w-0 overflow-hidden">
                <ResponsiveContainer width="100%" height={256}>
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      dataKey="value"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {expenseByCategory.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_COLORS[entry.category] || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatINR(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full sm:w-1/3 space-y-1.5 text-xs">
                {expenseByCategory.slice(0, 6).map((c) => (
                  <div key={c.category} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 capitalize truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[c.category] || '#64748b' }}
                      />
                      {c.category}
                    </span>
                    <span className="font-semibold">{formatINR(c.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 4. Monthly Savings Trend */}
        <div className="min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="font-bold text-base mb-1">Monthly Savings Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Net monthly surplus saved</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height={256}>
              <AreaChart data={incomeVsExpense}>
                <defs>
                  <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area
                  type="monotone"
                  dataKey="savings"
                  name="Monthly Savings"
                  stroke="#14b8a6"
                  strokeWidth={2.5}
                  fill="url(#savGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Assets & Investments Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-base">Assets & Investments Portfolio</h3>
          </div>
          <span className="text-xs text-slate-500">{assets.length} holdings</span>
        </div>

        {assets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No investments added yet. Add your SIP, Mutual Fund, FD, or Gold holdings!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Asset Name</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Invested</th>
                  <th className="px-5 py-3">Current Value</th>
                  <th className="px-5 py-3">Return</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assets.map((a) => {
                  const diff = a.currentValue - a.investedAmount;
                  const pct =
                    a.investedAmount > 0 ? Math.round((diff / a.investedAmount) * 1000) / 10 : 0;
                  return (
                    <tr key={a._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold">{a.name}</p>
                        {a.notes && <p className="text-xs text-slate-500">{a.notes}</p>}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 font-medium">
                          {ASSET_TYPE_LABELS[a.type] || a.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">{formatINR(a.investedAmount)}</td>
                      <td className="px-5 py-3.5 font-bold">{formatINR(a.currentValue)}</td>
                      <td
                        className={`px-5 py-3.5 font-semibold ${
                          diff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {diff >= 0 ? '+' : ''}
                        {formatINR(diff)} ({pct}%)
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => openEditAsset(a)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600"
                          aria-label="Edit asset"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteAsset(a._id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                          aria-label="Delete asset"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Asset Modal */}
      <Modal
        open={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        title={editingAsset ? 'Edit Investment' : 'Add Asset / Investment'}
      >
        <form onSubmit={handleSaveAsset} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Investment Name</label>
            <input
              type="text"
              placeholder="e.g., Nifty 50 Index SIP / SBI Fixed Deposit"
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Asset Type</label>
            <select
              value={assetForm.type}
              onChange={(e) => setAssetForm({ ...assetForm, type: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {Object.entries(ASSET_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Invested Amount (INR)</label>
              <input
                type="number"
                min="0"
                value={assetForm.investedAmount}
                onChange={(e) => setAssetForm({ ...assetForm, investedAmount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Current Value (INR)</label>
              <input
                type="number"
                min="0"
                value={assetForm.currentValue}
                onChange={(e) => setAssetForm({ ...assetForm, currentValue: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes (optional)</label>
            <input
              type="text"
              placeholder="e.g., Monthly auto-SIP via Groww"
              value={assetForm.notes}
              onChange={(e) => setAssetForm({ ...assetForm, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAssetModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
            >
              {editingAsset ? 'Update Asset' : 'Save Asset'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
