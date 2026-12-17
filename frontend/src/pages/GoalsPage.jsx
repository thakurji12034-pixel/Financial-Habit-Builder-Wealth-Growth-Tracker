import { useEffect, useState, useCallback } from 'react';
import {
  Target,
  Plus,
  CheckCircle2,
  Calendar,
  Pencil,
  Trash2,
  IndianRupee,
} from 'lucide-react';
import { goalApi } from '../api/endpoints';
import { formatINR, formatShortDate } from '../utils/formatters';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';

export function GoalsPage() {
  const { addToast } = useToast();
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({
    totalGoals: 0,
    completedCount: 0,
    activeCount: 0,
    totalSaved: 0,
    totalTarget: 0,
    overallPercent: 0,
  });
  const [loading, setLoading] = useState(true);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [goalForm, setGoalForm] = useState({
    title: '',
    category: 'emergency',
    targetAmount: '',
    currentAmount: '0',
    deadline: '',
  });

  const [contribGoal, setContribGoal] = useState(null);
  const [contribForm, setContribForm] = useState({ amount: '', note: '' });

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await goalApi.list();
      setGoals(res.goals || []);
      setSummary(res.summary || {});
    } catch {
      addToast('Failed to load savings goals', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const openCreateModal = () => {
    setEditingGoal(null);
    const defaultDeadline = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
    setGoalForm({
      title: '',
      category: 'emergency',
      targetAmount: '',
      currentAmount: '0',
      deadline: defaultDeadline,
    });
    setGoalModalOpen(true);
  };

  const openEditModal = (g) => {
    setEditingGoal(g);
    setGoalForm({
      title: g.title,
      category: g.category || 'emergency',
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      deadline: new Date(g.deadline).toISOString().split('T')[0],
    });
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e) => {
    e.preventDefault();
    if (!goalForm.title.trim() || Number(goalForm.targetAmount) <= 0 || !goalForm.deadline) {
      addToast('Please provide a title, positive target amount, and deadline', 'error');
      return;
    }
    try {
      const payload = {
        ...goalForm,
        targetAmount: Number(goalForm.targetAmount),
        currentAmount: Number(goalForm.currentAmount) || 0,
      };
      if (editingGoal) {
        await goalApi.update(editingGoal._id, payload);
        addToast('Savings goal updated');
      } else {
        await goalApi.create(payload);
        addToast('Savings goal created');
      }
      setGoalModalOpen(false);
      loadGoals();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save goal', 'error');
    }
  };

  const handleDeleteGoal = async (id) => {
    try {
      await goalApi.remove(id);
      addToast('Savings goal removed');
      loadGoals();
    } catch {
      addToast('Could not delete goal', 'error');
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribForm.amount || Number(contribForm.amount) <= 0) {
      addToast('Contribution amount must be positive', 'error');
      return;
    }
    try {
      const res = await goalApi.contribute(contribGoal._id, {
        amount: Number(contribForm.amount),
        note: contribForm.note,
      });
      addToast(res.message);
      setContribGoal(null);
      setContribForm({ amount: '', note: '' });
      loadGoals();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add contribution', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Savings Goals</h2>
          <p className="text-sm text-slate-500">
            Fund your Emergency Fund, Goa Trip, New Laptop, and future milestones.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Savings Goal</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Total Saved in Goals</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {formatINR(summary.totalSaved)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Target total: {formatINR(summary.totalTarget)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Overall Progress</p>
          <p className="text-2xl font-extrabold text-teal-600 mt-1">{summary.overallPercent}%</p>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
            <div
              className="h-full bg-teal-500 rounded-full transition-all duration-500"
              style={{ width: `${summary.overallPercent}%` }}
            />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Goal Status</p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
            {summary.completedCount} Completed
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{summary.activeCount} active in progress</p>
        </div>
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading savings goals...</div>
      ) : goals.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Target className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
          <h3 className="font-bold text-base">No savings goals yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Create a goal like "Emergency Fund Rs 50,000" to start tracking contributions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {goals.map((g) => (
            <div
              key={g._id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        g.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                      }`}
                    >
                      {g.status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                      {g.status}
                    </span>
                    <h3 className="font-bold text-lg mt-2">{g.title}</h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditModal(g)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600"
                      aria-label="Edit goal"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteGoal(g._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-xl font-extrabold text-emerald-600">
                      {formatINR(g.currentAmount)}
                    </span>
                    <span className="text-xs text-slate-500">
                      of {formatINR(g.targetAmount)} ({g.progressPercent}%)
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        g.status === 'completed'
                          ? 'bg-emerald-500'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                      }`}
                      style={{ width: `${g.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> Due {formatShortDate(g.deadline)}
                  </span>
                  <span>
                    {g.remainingAmount > 0
                      ? `${formatINR(g.remainingAmount)} left`
                      : 'Goal Reached!'}
                  </span>
                </div>

                {g.contributions?.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[11px] font-semibold uppercase text-slate-400 mb-1.5">
                      Recent Contributions
                    </p>
                    <div className="space-y-1 max-h-20 overflow-y-auto">
                      {g.contributions.slice(-3).reverse().map((c, i) => (
                        <div key={c._id || i} className="flex justify-between text-xs">
                          <span className="text-slate-500 truncate pr-2">
                            {c.note || 'Deposit'}
                          </span>
                          <span className="font-semibold text-emerald-600 shrink-0">
                            +{formatINR(c.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setContribGoal(g);
                  setContribForm({ amount: '', note: '' });
                }}
                className="mt-5 w-full py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Add Contribution</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Goal Title</label>
            <input
              type="text"
              placeholder="e.g., Emergency Fund, Goa Trip, New Laptop"
              value={goalForm.title}
              onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Target Amount (INR)</label>
              <input
                type="number"
                min="1"
                value={goalForm.targetAmount}
                onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Current Saved (INR)</label>
              <input
                type="number"
                min="0"
                value={goalForm.currentAmount}
                onChange={(e) => setGoalForm({ ...goalForm, currentAmount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={goalForm.category}
                onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="emergency">Emergency Fund</option>
                <option value="travel">Travel / Vacation</option>
                <option value="gadget">Gadget / Laptop</option>
                <option value="education">Education</option>
                <option value="investment">Investment Corpus</option>
                <option value="home">Home</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Target Deadline</label>
              <input
                type="date"
                value={goalForm.deadline}
                onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {editingGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Contribution Modal */}
      <Modal
        open={Boolean(contribGoal)}
        onClose={() => setContribGoal(null)}
        title={`Add Savings to "${contribGoal?.title || ''}"`}
      >
        <form onSubmit={handleContribute} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Contribution Amount (INR)</label>
            <input
              type="number"
              min="1"
              placeholder="e.g., 2500"
              value={contribForm.amount}
              onChange={(e) => setContribForm({ ...contribForm, amount: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Note (optional)</label>
            <input
              type="text"
              placeholder="e.g., Monthly salary allocation"
              value={contribForm.note}
              onChange={(e) => setContribForm({ ...contribForm, note: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContribGoal(null)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
            >
              Save Contribution
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
