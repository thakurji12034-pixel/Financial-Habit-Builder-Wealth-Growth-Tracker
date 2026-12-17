import { useEffect, useState, useCallback } from 'react';
import {
  Users,
  Flame,
  Target,
  Activity,
  ShieldAlert,
  Ban,
  CheckCircle2,
  Trash2,
  Search,
  MessageSquare,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { adminApi } from '../api/endpoints';
import { formatINR, formatShortDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/Modal';

export function AdminPage() {
  const { addToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [kpiData, setKpiData] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedFeedback, setSelectedFeedback] = useState(null);
  const [fbStatus, setFbStatus] = useState('resolved');
  const [fbNotes, setFbNotes] = useState('');

  const loadKpis = useCallback(async () => {
    try {
      const res = await adminApi.kpis();
      setKpiData(res);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load KPIs', 'error');
    }
  }, [addToast]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await adminApi.users({
        search: userSearch,
        status: userStatusFilter,
        limit: 30,
      });
      setUsers(res.users || []);
    } catch {
      addToast('Failed to load users', 'error');
    }
  }, [userSearch, userStatusFilter, addToast]);

  const loadFeedback = useCallback(async () => {
    try {
      const res = await adminApi.feedback();
      setFeedbackList(res.feedback || []);
    } catch {
      addToast('Failed to load feedback', 'error');
    }
  }, [addToast]);

  useEffect(() => {
    Promise.all([loadKpis(), loadUsers(), loadFeedback()]).finally(() => setLoading(false));
  }, [loadKpis, loadUsers, loadFeedback]);

  const handleToggleBlock = async (u) => {
    const nextStatus = u.status === 'active' ? 'blocked' : 'active';
    try {
      const res = await adminApi.updateUserStatus(u.id, nextStatus);
      addToast(res.message);
      loadUsers();
      loadKpis();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update user status', 'error');
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.name}" and all their data permanently?`)) return;
    try {
      await adminApi.deleteUser(u.id);
      addToast(`Deleted user ${u.name}`);
      loadUsers();
      loadKpis();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not delete user', 'error');
    }
  };

  const handleUpdateFeedback = async (e) => {
    e.preventDefault();
    try {
      await adminApi.updateFeedback(selectedFeedback._id, {
        status: fbStatus,
        adminNotes: fbNotes,
      });
      addToast('Feedback ticket updated');
      setSelectedFeedback(null);
      loadFeedback();
      loadKpis();
    } catch {
      addToast('Could not update feedback', 'error');
    }
  };

  if (loading && !kpiData) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading Admin Panel...</div>;
  }

  const kpis = kpiData?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Admin Control & Platform KPIs</h2>
          <p className="text-sm text-slate-500">
            Monitor platform engagement, habit & goal completion KPIs, users, and support tickets.
          </p>
        </div>

        <div className="flex gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1">
          {[
            { id: 'analytics', label: 'KPIs & Analytics' },
            { id: 'users', label: `Users (${users.length})` },
            { id: 'feedback', label: `Feedback (${feedbackList.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip (Always visible) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Active Users</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold mt-2">
            {kpis.activeUsers || 0}{' '}
            <span className="text-xs font-normal text-slate-500">/ {kpis.totalUsers || 0}</span>
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{kpis.blockedUsers || 0} blocked</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Habit Completion</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 mt-2">
            {kpis.habitCompletionRate || 0}%
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {kpis.totalHabitsTracked || 0} habits tracked
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Avg Goal Progress</span>
            <Target className="w-4 h-4 text-teal-600" />
          </div>
          <p className="text-2xl font-extrabold text-teal-600 mt-2">
            {kpis.avgGoalCompletionRate || 0}%
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{kpis.totalSavingsGoals || 0} active/done</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Engagement Rate</span>
            <Activity className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-indigo-600 mt-2">
            {kpis.userEngagementRate || 0}%
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Active in last 30 days</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold uppercase">
            <span>Monthly Activity</span>
            <ShieldAlert className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold mt-2">{kpis.monthlyTransactionCount || 0} tx</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Vol: {formatINR(kpis.monthlyTransactionVolume || 0)}
          </p>
        </div>
      </div>

      {/* Tab 1: Platform Analytics */}
      {tab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
            <h3 className="font-bold text-base mb-1">Monthly Financial Activity (INR Volume)</h3>
            <p className="text-xs text-slate-500 mb-4">
              Aggregated transaction volume across all users over 6 months
            </p>
            <div className="h-64 w-full min-w-0 overflow-hidden">
              <ResponsiveContainer width="100%" height={256}>
                <BarChart data={kpiData?.monthlyFinancialActivity || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar
                    dataKey="totalVolume"
                    name="Transaction Volume"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-base">Support & Feedback Summary</h3>
            <div className="space-y-3 text-sm">
              {[
                { label: 'Open Tickets', key: 'open', color: 'bg-amber-100 text-amber-800' },
                { label: 'In Progress', key: 'in_progress', color: 'bg-sky-100 text-sky-800' },
                { label: 'Resolved', key: 'resolved', color: 'bg-emerald-100 text-emerald-800' },
                { label: 'Closed', key: 'closed', color: 'bg-slate-100 text-slate-700' },
              ].map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40"
                >
                  <span className="font-medium">{s.label}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${s.color}`}>
                    {kpiData?.feedbackSummary?.[s.key] || 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Manage Users */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search users by name, email, or occupation..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <select
              value={userStatusFilter}
              onChange={(e) => setUserStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Occupation & Income</th>
                  <th className="px-5 py-3">Usage Stats</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-medium">{u.profile?.occupation || 'Not set'}</p>
                      <p className="text-xs text-slate-500">
                        {formatINR(u.profile?.monthlyIncome || 0)}/mo
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {u.stats.transactions} tx · {u.stats.habits} habits · {u.stats.goals} goals
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        onClick={() => handleToggleBlock(u)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          u.status === 'active'
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {u.status === 'active' ? (
                          <>
                            <Ban className="w-3.5 h-3.5" /> Block
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Unblock
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: User Feedback & Complaints */}
      {tab === 'feedback' && (
        <div className="space-y-3">
          {feedbackList.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
              No feedback or complaints submitted yet.
            </div>
          ) : (
            feedbackList.map((f) => (
              <div
                key={f._id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800">
                      {f.category}
                    </span>
                    <span
                      className={`text-xs font-bold capitalize px-2.5 py-0.5 rounded-full ${
                        f.status === 'resolved' || f.status === 'closed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : f.status === 'in_progress'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {f.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400">
                      by {f.user?.name || 'User'} ({f.user?.email}) · {formatShortDate(f.createdAt)}
                    </span>
                  </div>
                  <h4 className="font-bold text-base">{f.subject}</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{f.message}</p>
                  {f.adminNotes && (
                    <p className="text-xs text-teal-700 dark:text-teal-300 pt-1">
                      Note: {f.adminNotes}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => {
                    setSelectedFeedback(f);
                    setFbStatus(f.status);
                    setFbNotes(f.adminNotes || '');
                  }}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Update Status</span>
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Update Feedback Modal */}
      <Modal
        open={Boolean(selectedFeedback)}
        onClose={() => setSelectedFeedback(null)}
        title="Update Feedback Status"
      >
        <form onSubmit={handleUpdateFeedback} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              value={fbStatus}
              onChange={(e) => setFbStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Admin Response / Notes</label>
            <textarea
              rows="3"
              value={fbNotes}
              onChange={(e) => setFbNotes(e.target.value)}
              placeholder="Write a helpful note for the user..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSelectedFeedback(null)}
              className="px-4 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-emerald-600 text-white"
            >
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
