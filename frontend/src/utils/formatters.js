export function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatShortDate(dateInput) {
  if (!dateInput) return '-';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export const EXPENSE_CATEGORIES = [
  'food',
  'transport',
  'rent',
  'shopping',
  'bills',
  'entertainment',
  'health',
  'education',
  'other',
];

export const INCOME_CATEGORIES = ['salary', 'freelance', 'investment', 'other'];

export const ALL_CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  'salary',
  'freelance',
  'investment',
];

export const CATEGORY_COLORS = {
  food: '#10b981',
  transport: '#0ea5e9',
  rent: '#6366f1',
  shopping: '#f59e0b',
  bills: '#ec4899',
  entertainment: '#8b5cf6',
  health: '#ef4444',
  education: '#14b8a6',
  salary: '#059669',
  freelance: '#0d9488',
  investment: '#22c55e',
  other: '#64748b',
};

export const ASSET_TYPE_LABELS = {
  sip: 'Mutual Fund SIP',
  mutual_fund: 'Mutual Fund (Lumpsum)',
  fd: 'Fixed Deposit (FD)',
  gold: 'Gold / SGB',
  stocks: 'Direct Equities / Stocks',
  ppf: 'PPF / EPF',
  savings_account: 'High-Yield Savings',
  other: 'Other Asset',
};
