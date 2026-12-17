import { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { userApi, feedbackApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatShortDate } from '../utils/formatters';

export function ProfileModal({ open, onClose }) {
  const { user, updateUserState } = useAuth();
  const { addToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    occupation: '',
    monthlyIncome: '',
    financialGoalsText: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user && open) {
      setForm({
        name: user.name || '',
        phone: user.phone || '',
        occupation: user.profile?.occupation || '',
        monthlyIncome: user.profile?.monthlyIncome ?? '',
        financialGoalsText: (user.profile?.financialGoals || []).join(', '),
      });
    }
  }, [user, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.name.trim().length < 2) {
      addToast('Name must be at least 2 characters', 'error');
      return;
    }
    setSaving(true);
    try {
      const goalsArray = form.financialGoalsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await userApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        occupation: form.occupation.trim(),
        monthlyIncome: Number(form.monthlyIncome) || 0,
        financialGoals: goalsArray,
      });
      updateUserState(res.user);
      addToast('Financial profile updated');
      onClose();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Financial Profile & Preferences">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Phone Number</label>
            <input
              type="text"
              placeholder="+91 98765 43210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Occupation / Role</label>
            <input
              type="text"
              placeholder="e.g., Software Engineer / Student"
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Monthly Income / Stipend (INR)</label>
          <input
            type="number"
            min="0"
            value={form.monthlyIncome}
            onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">
            Primary Financial Goals (comma separated)
          </label>
          <input
            type="text"
            placeholder="Emergency Fund, Start Nifty 50 SIP, Goa Trip"
            value={form.financialGoalsText}
            onChange={(e) => setForm({ ...form, financialGoalsText: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function FeedbackModal({ open, onClose }) {
  const { addToast } = useToast();
  const [tab, setTab] = useState('submit');
  const [form, setForm] = useState({ subject: '', category: 'feedback', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState([]);

  const loadHistory = async () => {
    try {
      const data = await feedbackApi.myFeedback();
      setHistory(data.feedback || []);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (open) loadHistory();
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.subject.trim().length < 3 || form.message.trim().length < 10) {
      addToast('Please provide a subject and detailed message (min 10 chars)', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await feedbackApi.create(form);
      addToast('Feedback submitted! Our team will review it.');
      setForm({ subject: '', category: 'feedback', message: '' });
      loadHistory();
      setTab('history');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not submit feedback', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Feedback & Support" maxWidth="max-w-xl">
      <div className="flex gap-2 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
        <button
          onClick={() => setTab('submit')}
          className={`px-3.5 py-1.5 rounded-lg text-sm font-medium ${
            tab === 'submit'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Send Feedback / Complaint
        </button>
        <button
          onClick={() => setTab('history')}
          className={`px-3.5 py-1.5 rounded-lg text-sm font-medium ${
            tab === 'history'
              ? 'bg-emerald-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          My Submissions ({history.length})
        </button>
      </div>

      {tab === 'submit' ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium mb-1">Subject</label>
              <input
                type="text"
                placeholder="e.g., Feature suggestion or issue"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="feedback">Feedback</option>
                <option value="complaint">Complaint</option>
                <option value="bug">Bug Report</option>
                <option value="feature">Feature Request</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Message</label>
            <textarea
              rows="4"
              placeholder="Describe your feedback, question, or issue..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">No feedback submitted yet.</p>
          ) : (
            history.map((item) => (
              <div
                key={item._id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-sm">{item.subject}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 capitalize">
                    {item.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.message}</p>
                {item.adminNotes && (
                  <p className="mt-2 text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 p-2 rounded-lg">
                    Admin response: {item.adminNotes}
                  </p>
                )}
                <p className="text-[11px] text-slate-400 mt-1.5">{formatShortDate(item.createdAt)}</p>
              </div>
            ))
          )}
        </div>
      )}
    </Modal>
  );
}
