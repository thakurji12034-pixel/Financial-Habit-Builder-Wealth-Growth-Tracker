import { useEffect, useState, useCallback } from 'react';
import {
  Flame,
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  Trash2,
  Pencil,
  Bell,
} from 'lucide-react';
import { habitApi } from '../api/endpoints';
import { Modal } from '../components/Modal';
import { useToast } from '../context/ToastContext';

const HABIT_PRESETS = [
  { name: 'Save Rs 200 daily', frequency: 'daily', category: 'saving', reminderTime: '20:30' },
  { name: 'Track every expense daily', frequency: 'daily', category: 'tracking', reminderTime: '21:30' },
  { name: 'Invest Rs 5,000 SIP monthly', frequency: 'monthly', category: 'investing', reminderTime: '10:00' },
];

export function HabitsPage() {
  const { addToast } = useToast();
  const [habits, setHabits] = useState([]);
  const [overview, setOverview] = useState({
    totalHabits: 0,
    dueTodayCount: 0,
    completedTodayCount: 0,
    avgCompletionRate: 0,
    bestStreak: 0,
  });
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'saving',
    frequency: 'daily',
    reminderTime: '20:00',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, iRes] = await Promise.all([habitApi.list(), habitApi.insights()]);
      setHabits(hRes.habits || []);
      setOverview(hRes.overview || {});
      setInsights(iRes);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load habits', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleComplete = async (habitId) => {
    try {
      const res = await habitApi.complete(habitId);
      addToast(res.message);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update habit', 'error');
    }
  };

  const openCreate = (preset = null) => {
    setEditingHabit(null);
    setForm(
      preset
        ? { ...preset, description: '' }
        : {
            name: '',
            description: '',
            category: 'saving',
            frequency: 'daily',
            reminderTime: '20:00',
          }
    );
    setModalOpen(true);
  };

  const openEdit = (habit) => {
    setEditingHabit(habit);
    setForm({
      name: habit.name,
      description: habit.description || '',
      category: habit.category || 'saving',
      frequency: habit.frequency,
      reminderTime: habit.reminderTime || '20:00',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      addToast('Habit name must be at least 2 characters', 'error');
      return;
    }
    try {
      if (editingHabit) {
        await habitApi.update(editingHabit._id, form);
        addToast('Habit updated');
      } else {
        await habitApi.create(form);
        addToast('New financial habit created');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save habit', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await habitApi.remove(id);
      addToast('Habit deleted');
      loadData();
    } catch {
      addToast('Could not delete habit', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Financial Habit Builder</h2>
          <p className="text-sm text-slate-500">
            Build daily, weekly, and monthly saving & tracking streaks with reminders.
          </p>
        </div>
        <button
          onClick={() => openCreate()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Completed Today</p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {overview.completedTodayCount} / {overview.totalHabits}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Due Now</p>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{overview.dueTodayCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Avg Completion</p>
          <p className="text-2xl font-extrabold text-teal-600 mt-1">
            {overview.avgCompletionRate}%
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <p className="text-xs text-slate-500 font-semibold uppercase">Longest Streak</p>
          <p className="text-2xl font-extrabold text-orange-500 mt-1 flex items-center gap-1.5">
            {overview.bestStreak} <Trophy className="w-5 h-5" />
          </p>
        </div>
      </div>

      {/* Motivational Insight Banner */}
      {insights?.quote && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                "{insights.quote.quote}"
              </p>
              <p className="text-xs text-slate-500 mt-0.5">— {insights.quote.author}</p>
            </div>
          </div>
          {insights.topHabit && (
            <span className="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-600 text-white">
              Top Streak: {insights.topHabit.name} ({insights.topHabit.currentStreak}🔥)
            </span>
          )}
        </div>
      )}

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">Quick templates:</span>
        {HABIT_PRESETS.map((p) => (
          <button
            key={p.name}
            onClick={() => openCreate(p)}
            className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500 transition"
          >
            + {p.name}
          </button>
        ))}
      </div>

      {/* Habits Grid */}
      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading habits...</div>
      ) : habits.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <Flame className="w-10 h-10 text-amber-500 mx-auto mb-3" />
          <h3 className="font-bold text-base">Start your first financial habit</h3>
          <p className="text-sm text-slate-500 mt-1">
            Use a template above or create a custom daily, weekly, or monthly habit.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {habits.map((h) => (
            <div
              key={h._id}
              className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition ${
                h.completedToday
                  ? 'border-emerald-300 dark:border-emerald-800'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {h.frequency}
                    </span>
                    <span className="text-[11px] font-medium capitalize text-slate-500">
                      {h.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="w-3 h-3" /> {h.reminderTime}
                    </span>
                  </div>
                  <h3 className="font-bold text-base mt-2">{h.name}</h3>
                  {h.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{h.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(h)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600"
                    aria-label="Edit habit"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(h._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                    aria-label="Delete habit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">Completion Rate</span>
                  <span className="font-bold text-emerald-600">{h.completionRate}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                    style={{ width: `${h.completionRate}%` }}
                  />
                </div>
              </div>

              {/* Streak Badges & Complete Action */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 ${
                      h.currentStreak > 0 ? 'streak-badge-glow' : ''
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    {h.currentStreak} Streak
                  </span>
                  <span className="text-xs text-slate-500">Best: {h.longestStreak}</span>
                </div>

                <button
                  onClick={() => handleComplete(h._id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    h.completedToday
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-900 dark:bg-emerald-600 text-white hover:opacity-90'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{h.completedToday ? 'Completed ✓' : 'Mark Complete'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reminder Notifications Panel */}
      {insights?.notifications?.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-sm">Today's Scheduled Reminders</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {insights.notifications.map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
              >
                <p className="font-semibold">{n.title}</p>
                <p className="text-slate-500 mt-0.5">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create/Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingHabit ? 'Edit Financial Habit' : 'Create Financial Habit'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Habit Name</label>
            <input
              type="text"
              placeholder="e.g., Save Rs 200 daily"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description (optional)</label>
            <input
              type="text"
              placeholder="Why this matters or how to do it"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Frequency</label>
              <select
                value={form.frequency}
                onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="saving">Saving</option>
                <option value="tracking">Tracking</option>
                <option value="budgeting">Budgeting</option>
                <option value="investing">Investing</option>
                <option value="learning">Learning</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Reminder Time</label>
              <input
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {editingHabit ? 'Save Habit' : 'Create Habit'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
