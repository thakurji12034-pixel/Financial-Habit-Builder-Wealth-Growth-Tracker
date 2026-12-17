import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Download,
  Search,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Briefcase,
} from 'lucide-react';
import { transactionApi, userApi } from '../api/endpoints';
import {
  formatINR,
  formatShortDate,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ALL_CATEGORIES,
  getCurrentMonthKey,
} from '../utils/formatters';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';

export function TransactionsPage() {
  const { addToast } = useToast();
  const [transactions, setTransactions] = useState([]);
  const [totals, setTotals] = useState({ income: 0, expense: 0, net: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    type: '',
    category: 'all',
    startDate: '',
    endDate: '',
    search: '',
    page: 1,
  });

  const [reportMonth, setReportMonth] = useState(getCurrentMonthKey());
  const [monthlyReport, setMonthlyReport] = useState(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [txForm, setTxForm] = useState({
    type: 'expense',
    category: 'food',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    note: '',
    paymentMethod: 'UPI',
  });

  const [incomeSources, setIncomeSources] = useState([]);
  const [srcModalOpen, setSrcModalOpen] = useState(false);
  const [srcForm, setSrcForm] = useState({
    name: '',
    amount: '',
    frequency: 'monthly',
    category: 'salary',
  });

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await transactionApi.list({
        ...filters,
        limit: 10,
      });
      setTransactions(data.transactions);
      setTotals(data.totals);
      setPagination(data.pagination);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load transactions', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, addToast]);

  const loadMonthlyReport = useCallback(async () => {
    try {
      const res = await transactionApi.monthlyReport(reportMonth);
      setMonthlyReport(res.report);
    } catch {
      // ignore
    }
  }, [reportMonth]);

  const loadIncomeSources = useCallback(async () => {
    try {
      const res = await userApi.getIncomeSources();
      setIncomeSources(res.incomeSources || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    loadMonthlyReport();
  }, [loadMonthlyReport]);

  useEffect(() => {
    loadIncomeSources();
  }, [loadIncomeSources]);

  const openAddModal = (defaultType = 'expense') => {
    setEditingTx(null);
    setTxForm({
      type: defaultType,
      category: defaultType === 'income' ? 'salary' : 'food',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      note: '',
      paymentMethod: 'UPI',
    });
    setTxModalOpen(true);
  };

  const openEditModal = (tx) => {
    setEditingTx(tx);
    setTxForm({
      type: tx.type,
      category: tx.category,
      amount: tx.amount,
      date: new Date(tx.date).toISOString().split('T')[0],
      note: tx.note || '',
      paymentMethod: tx.paymentMethod || 'UPI',
    });
    setTxModalOpen(true);
  };

  const handleSaveTx = async (e) => {
    e.preventDefault();
    if (!txForm.amount || Number(txForm.amount) <= 0) {
      addToast('Amount must be greater than ₹0', 'error');
      return;
    }
    try {
      if (editingTx) {
        await transactionApi.update(editingTx._id, {
          ...txForm,
          amount: Number(txForm.amount),
        });
        addToast('Transaction updated');
      } else {
        await transactionApi.create({
          ...txForm,
          amount: Number(txForm.amount),
        });
        addToast('Transaction added');
      }
      setTxModalOpen(false);
      loadTransactions();
      loadMonthlyReport();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error saving transaction', 'error');
    }
  };

  const handleDeleteTx = async (id) => {
    try {
      await transactionApi.remove(id);
      addToast('Transaction deleted');
      loadTransactions();
      loadMonthlyReport();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not delete transaction', 'error');
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const blob = await transactionApi.downloadCsv({
        type: filters.type,
        category: filters.category,
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `finhabit-transactions-${reportMonth}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      addToast('CSV report downloaded');
    } catch {
      addToast('Failed to download CSV', 'error');
    }
  };

  const handleAddIncomeSource = async (e) => {
    e.preventDefault();
    if (!srcForm.name.trim() || Number(srcForm.amount) <= 0) {
      addToast('Enter a valid source name and positive amount', 'error');
      return;
    }
    try {
      await userApi.createIncomeSource({ ...srcForm, amount: Number(srcForm.amount) });
      addToast('Income source saved');
      setSrcModalOpen(false);
      setSrcForm({ name: '', amount: '', frequency: 'monthly', category: 'salary' });
      loadIncomeSources();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add income source', 'error');
    }
  };

  const handleDeleteIncomeSource = async (id) => {
    try {
      await userApi.deleteIncomeSource(id);
      addToast('Income source removed');
      loadIncomeSources();
    } catch {
      addToast('Failed to remove income source', 'error');
    }
  };

  const availableCategories =
    txForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Expense & Income Tracker</h2>
          <p className="text-sm text-slate-500">
            Log daily spends, manage income sources, and export monthly INR reports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => openAddModal('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Add Income</span>
          </button>
          <button
            onClick={() => openAddModal('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Filtered Income</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{formatINR(totals.income)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Filtered Expenses</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1">{formatINR(totals.expense)}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 uppercase font-semibold">Net Cashflow</p>
          <p
            className={`text-xl font-extrabold mt-1 ${
              totals.net >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {formatINR(totals.net)}
          </p>
        </div>
      </div>

      {/* Main Content + Monthly Report Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: Filters + Transactions Table */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search note or method..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">All Types</option>
              <option value="expense">Expenses</option>
              <option value="income">Income</option>
            </select>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value, page: 1 })}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm capitalize"
            >
              <option value="all">All Categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              title="From date"
            />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading transactions...</div>
            ) : transactions.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                No transactions match your filters. Click "Add Expense" to log one!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((tx) => (
                  <div
                    key={tx._id}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-2.5 rounded-xl shrink-0 ${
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
                        <p className="text-sm font-semibold truncate">{tx.note || tx.category}</p>
                        <p className="text-xs text-slate-500 capitalize">
                          {tx.category} · {tx.paymentMethod || 'UPI'} · {formatShortDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatINR(tx.amount)}
                      </span>
                      <button
                        onClick={() => openEditModal(tx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Edit transaction"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteTx(tx._id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Delete transaction"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                    className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                    className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Monthly Spending Report + Income Sources */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base">Monthly Report</h3>
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            {monthlyReport ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Savings Rate
                  </span>
                  <span className="text-lg font-extrabold text-emerald-600">
                    {monthlyReport.savingsRate}%
                  </span>
                </div>

                <div className="space-y-2.5">
                  {monthlyReport.categories.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">
                      No expenses recorded for {reportMonth}.
                    </p>
                  ) : (
                    monthlyReport.categories.map((cat) => (
                      <div key={cat.category}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="capitalize font-medium">{cat.category}</span>
                          <span className="text-slate-500">
                            {formatINR(cat.total)} ({cat.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${cat.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Loading report...</p>
            )}
          </div>

          {/* Recurring Income Sources */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-teal-600" />
                <h3 className="font-bold text-base">Income Sources</h3>
              </div>
              <button
                onClick={() => setSrcModalOpen(true)}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                + Add Source
              </button>
            </div>
            <div className="space-y-2.5">
              {incomeSources.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 text-center">
                  Add your salary, stipend, or freelance stream.
                </p>
              ) : (
                incomeSources.map((src) => (
                  <div
                    key={src._id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold">{src.name}</p>
                      <p className="text-xs text-slate-500 capitalize">
                        {src.frequency} · {src.category}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-emerald-600">
                        {formatINR(src.amount)}
                      </span>
                      <button
                        onClick={() => handleDeleteIncomeSource(src._id)}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Record Transaction'}
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="flex gap-2">
            {['expense', 'income'].map((t) => (
              <button
                type="button"
                key={t}
                onClick={() =>
                  setTxForm({
                    ...txForm,
                    type: t,
                    category: t === 'income' ? 'salary' : 'food',
                  })
                }
                className={`flex-1 py-2 rounded-xl text-sm font-semibold capitalize border ${
                  txForm.type === t
                    ? t === 'income'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-rose-600 text-white border-rose-600'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Amount (INR)</label>
              <input
                type="number"
                min="1"
                required
                value={txForm.amount}
                onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={txForm.category}
                onChange={(e) => setTxForm({ ...txForm, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm capitalize"
              >
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input
                type="date"
                required
                value={txForm.date}
                onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Payment Method</label>
              <select
                value={txForm.paymentMethod}
                onChange={(e) => setTxForm({ ...txForm, paymentMethod: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {['UPI', 'Bank Transfer', 'Credit Card', 'Debit Card', 'Cash', 'Other'].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Note</label>
            <input
              type="text"
              placeholder="e.g., BigBasket groceries / Metro recharge"
              value={txForm.note}
              onChange={(e) => setTxForm({ ...txForm, note: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTxModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {editingTx ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Income Source Modal */}
      <Modal open={srcModalOpen} onClose={() => setSrcModalOpen(false)} title="Add Income Source">
        <form onSubmit={handleAddIncomeSource} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Source Name</label>
            <input
              type="text"
              placeholder="e.g., Monthly Salary / Internship Stipend"
              value={srcForm.name}
              onChange={(e) => setSrcForm({ ...srcForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Amount (INR)</label>
              <input
                type="number"
                min="1"
                value={srcForm.amount}
                onChange={(e) => setSrcForm({ ...srcForm, amount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Frequency</label>
              <select
                value={srcForm.frequency}
                onChange={(e) => setSrcForm({ ...srcForm, frequency: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="freelance">Freelance</option>
                <option value="one-time">One-time</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSrcModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
            >
              Save Source
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
