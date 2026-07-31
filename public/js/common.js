const CATEGORIES = [
  'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
  'Health', 'Bills & Utilities', 'Housing', 'Insurance',
  'Debt Payments', 'Other'
];

const CATEGORY_COLORS = {
  'Food & Dining':     '#FF6384',
  'Transport':         '#36A2EB',
  'Shopping':          '#FFCE56',
  'Entertainment':     '#4BC0C0',
  'Health':            '#9966FF',
  'Bills & Utilities': '#FF9F40',
  'Housing':           '#4CAF50',
  'Insurance':         '#00BCD4',
  'Debt Payments':     '#F44336',
  'Other':             '#9E9E9E',
};

const CATEGORY_BADGE = {
  'Food & Dining':     'bg-red-100 text-red-800',
  'Transport':         'bg-blue-100 text-blue-800',
  'Shopping':          'bg-yellow-100 text-yellow-800',
  'Entertainment':     'bg-teal-100 text-teal-800',
  'Health':            'bg-purple-100 text-purple-800',
  'Bills & Utilities': 'bg-orange-100 text-orange-800',
  'Housing':           'bg-green-100 text-green-800',
  'Insurance':         'bg-cyan-100 text-cyan-800',
  'Debt Payments':     'bg-red-100 text-red-900',
  'Other':             'bg-gray-100 text-gray-800',
};

const COMMON_CURRENCIES = [
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'INR', name: 'Indian Rupee' },
  { code: 'MXN', name: 'Mexican Peso' },
  { code: 'SEK', name: 'Swedish Krona' },
  { code: 'NOK', name: 'Norwegian Krone' },
  { code: 'DKK', name: 'Danish Krone' },
  { code: 'NZD', name: 'New Zealand Dollar' },
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'HKD', name: 'Hong Kong Dollar' },
  { code: 'BRL', name: 'Brazilian Real' },
  { code: 'ZAR', name: 'South African Rand' },
  { code: 'KRW', name: 'South Korean Won' },
  { code: 'TWD', name: 'New Taiwan Dollar' },
  { code: 'PHP', name: 'Philippine Peso' },
  { code: 'THB', name: 'Thai Baht' },
  { code: 'MYR', name: 'Malaysian Ringgit' },
  { code: 'IDR', name: 'Indonesian Rupiah' },
  { code: 'PKR', name: 'Pakistani Rupee' },
  { code: 'EGP', name: 'Egyptian Pound' },
];

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (res.status === 401) { window.location.href = '/'; return null; }
  return res;
}

async function checkAuth() {
  const res = await fetch('/api/auth/me');
  if (!res.ok) { window.location.href = '/'; return null; }
  return res.json();
}

async function logout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.href = '/';
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

function formatCAD(amount) {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(amount || 0);
}

function formatCurrency(amount, currency) {
  try {
    return new Intl.NumberFormat('en-CA', { style: 'currency', currency }).format(amount || 0);
  } catch {
    return `${currency} ${(amount || 0).toFixed(2)}`;
  }
}

// String-based implementation — no DOM dependency, works in Node.js for tests
function escapeHtml(str) {
  return (str == null ? '' : String(str))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// Uses local date components to avoid UTC timezone shifts
function _toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getToday() {
  return _toLocalDateStr(new Date());
}

function getFirstDayOfMonth(offset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offset, 1);
  return _toLocalDateStr(d);
}

function getLastDayOfMonth(offset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offset + 1, 0);
  return _toLocalDateStr(d);
}

function getFirstDayOfYear() {
  return `${new Date().getFullYear()}-01-01`;
}

function getNMonthsAgo(n) {
  const d = new Date();
  d.setMonth(d.getMonth() - n, 1);
  return _toLocalDateStr(d);
}

// Allows require() in Node.js (tests) while still working as a browser script
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    CATEGORIES,
    CATEGORY_COLORS,
    CATEGORY_BADGE,
    COMMON_CURRENCIES,
    formatDate,
    formatCAD,
    formatCurrency,
    escapeHtml,
    getToday,
    getFirstDayOfMonth,
    getLastDayOfMonth,
    getFirstDayOfYear,
    getNMonthsAgo,
  };
}
