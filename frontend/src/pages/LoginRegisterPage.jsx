import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sprout, Flame, TrendingUp, Target, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function LoginRegisterPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    occupation: '',
    monthlyIncome: '',
  });

  const { login, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const validateForm = () => {
    if (mode === 'register' && form.name.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (mode === 'register' && form.monthlyIncome && Number(form.monthlyIncome) < 0) {
      return 'Monthly income cannot be negative.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login({ email: form.email.trim(), password: form.password });
        addToast(`Welcome back, ${user.name}!`);
        navigate(user.role === 'admin' ? '/admin' : '/');
      } else {
        const user = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          phone: form.phone.trim(),
          occupation: form.occupation.trim(),
          monthlyIncome: Number(form.monthlyIncome) || 0,
        });
        addToast('Account created! Welcome to FinHabit.');
        navigate(user.role === 'admin' ? '/admin' : '/');
      }
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to authenticate. Please verify your details.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setError('');
    setForm((f) => ({ ...f, email, password }));
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-slate-50 dark:bg-slate-950">
      {/* Left Hero Panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="absolute -left-24 -bottom-24 w-96 h-96 rounded-full bg-teal-300/10 blur-3xl" />

        <div className="flex items-center gap-3 relative z-10">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
            <Sprout className="w-6 h-6 text-emerald-200" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">FinHabit</h1>
            <p className="text-xs text-emerald-200">Financial Habit Builder & Wealth Tracker</p>
          </div>
        </div>

        <div className="space-y-8 relative z-10 max-w-lg">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-100 text-xs font-semibold mb-4">
              Built for Students & Young Professionals in India
            </span>
            <h2 className="text-4xl font-extrabold leading-tight">
              Turn small daily money habits into lasting wealth.
            </h2>
            <p className="mt-4 text-emerald-100/90 text-base leading-relaxed">
              Build unstoppable saving & expense-tracking streaks, crush INR savings goals, and
              watch your net worth compound month after month.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Flame className="w-5 h-5 text-amber-300 mb-2" />
              <p className="text-sm font-bold">Habit Streaks</p>
              <p className="text-xs text-emerald-100/80 mt-0.5">Daily & weekly reminders</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <Target className="w-5 h-5 text-emerald-300 mb-2" />
              <p className="text-sm font-bold">Goal Buckets</p>
              <p className="text-xs text-emerald-100/80 mt-0.5">Emergency, Goa, Laptop</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10">
              <TrendingUp className="w-5 h-5 text-teal-200 mb-2" />
              <p className="text-sm font-bold">Net Worth</p>
              <p className="text-xs text-emerald-100/80 mt-0.5">SIPs, FDs, Gold & Cash</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-emerald-200/75 relative z-10">
          Secure JWT Auth · INR Reporting · Exportable Monthly CSV
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl p-6 sm:p-8">
          <div className="flex lg:hidden items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <Sprout className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl">FinHabit</span>
          </div>

          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'login' ? 'Welcome back' : 'Start your financial streak'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
            {mode === 'login'
              ? 'Sign in to check your habits, goals, and net worth.'
              : 'Create your free FinHabit account in seconds.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Aarav Sharma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Occupation</label>
                  <input
                    type="text"
                    placeholder="Student / Engineer"
                    value={form.occupation}
                    onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Monthly Income (INR)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="35000"
                    value={form.monthlyIncome}
                    onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 disabled:opacity-60 transition"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In to FinHabit'
                  : 'Create Free Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('aarav@finhabit.in', 'FinHabit@123')}
                  className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 text-xs transition"
                >
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Sample User</p>
                  <p className="text-slate-500 truncate">aarav@finhabit.in</p>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin@finhabit.in', 'Admin@FinHabit2026')}
                  className="text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs transition"
                >
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Admin Demo</p>
                  <p className="text-slate-500 truncate">admin@finhabit.in</p>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
