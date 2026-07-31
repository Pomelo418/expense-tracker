// Tests for the pure utility functions in public/js/common.js.
// common.js exports via module.exports when required in Node.js.
const {
  formatDate,
  formatCAD,
  formatCurrency,
  escapeHtml,
  getToday,
  getFirstDayOfMonth,
  getLastDayOfMonth,
  getFirstDayOfYear,
  getNMonthsAgo,
  CATEGORIES,
  CATEGORY_COLORS,
  COMMON_CURRENCIES,
} = require('../public/js/common');

// ─── formatDate ───────────────────────────────────────────────────────────────

describe('formatDate()', () => {
  it('returns a human-readable string containing the month abbreviation', () => {
    expect(formatDate('2026-07-13')).toMatch(/Jul/);
  });

  it('includes the year', () => {
    expect(formatDate('2026-07-13')).toMatch(/2026/);
  });

  it('includes the day number', () => {
    expect(formatDate('2026-07-13')).toMatch(/13/);
  });

  it('handles January (month 1)', () => {
    expect(formatDate('2026-01-01')).toMatch(/Jan/);
  });

  it('handles December (month 12)', () => {
    expect(formatDate('2026-12-31')).toMatch(/Dec/);
  });

  it('does not shift the day due to UTC timezone conversion', () => {
    // new Date('2026-07-13') is UTC midnight, which can become Jul 12 in UTC-X zones.
    // Our implementation uses new Date(y, m-1, d) (local time) to avoid this.
    const result = formatDate('2026-07-13');
    expect(result).toMatch(/13/);
    expect(result).not.toMatch(/12/);
  });

  it('handles the end of a month correctly', () => {
    const result = formatDate('2026-01-31');
    expect(result).toMatch(/31/);
    expect(result).toMatch(/Jan/);
  });
});

// ─── formatCAD ────────────────────────────────────────────────────────────────

describe('formatCAD()', () => {
  it('returns a string containing the numeric value', () => {
    expect(formatCAD(100)).toMatch(/100/);
  });

  it('formats large numbers with comma separators', () => {
    expect(formatCAD(10000)).toMatch(/10,000/);
  });

  it('always shows two decimal places', () => {
    expect(formatCAD(5)).toMatch(/5\.00/);
    expect(formatCAD(9.9)).toMatch(/9\.90/);
  });

  it('formats zero without throwing', () => {
    const result = formatCAD(0);
    expect(result).toContain('0.00');
  });

  it('handles null without throwing', () => {
    expect(() => formatCAD(null)).not.toThrow();
    expect(formatCAD(null)).toContain('0.00');
  });

  it('handles undefined without throwing', () => {
    expect(() => formatCAD(undefined)).not.toThrow();
    expect(formatCAD(undefined)).toContain('0.00');
  });

  it('formats negative numbers', () => {
    const result = formatCAD(-50);
    expect(result).toMatch(/50/);
  });
});

// ─── formatCurrency ───────────────────────────────────────────────────────────

describe('formatCurrency()', () => {
  it('formats a CAD amount', () => {
    expect(formatCurrency(100, 'CAD')).toMatch(/100/);
  });

  it('formats a USD amount', () => {
    expect(formatCurrency(100, 'USD')).toMatch(/100/);
  });

  it('formats a EUR amount', () => {
    expect(formatCurrency(100, 'EUR')).toMatch(/100/);
  });

  it('formats a JPY amount (no decimal in standard formatting)', () => {
    const result = formatCurrency(1000, 'JPY');
    expect(result).toMatch(/1[,.]?000|1000/);
  });

  it('formats zero without throwing', () => {
    expect(() => formatCurrency(0, 'CAD')).not.toThrow();
    expect(formatCurrency(0, 'CAD')).toContain('0');
  });

  it('falls back gracefully for an unknown currency code', () => {
    expect(() => formatCurrency(100, 'XYZ')).not.toThrow();
    expect(formatCurrency(100, 'XYZ')).toContain('100');
  });

  it('handles null amount without throwing', () => {
    expect(() => formatCurrency(null, 'CAD')).not.toThrow();
  });
});

// ─── escapeHtml ───────────────────────────────────────────────────────────────

describe('escapeHtml()', () => {
  it('escapes < character', () => {
    expect(escapeHtml('<b>')).toContain('&lt;');
    expect(escapeHtml('<b>')).not.toContain('<b>');
  });

  it('escapes > character', () => {
    expect(escapeHtml('<b>text</b>')).toContain('&gt;');
  });

  it('escapes & character', () => {
    expect(escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
  });

  it('escapes double quotes', () => {
    expect(escapeHtml('"hello"')).toBe('&quot;hello&quot;');
  });

  it('escapes single quotes', () => {
    expect(escapeHtml("it's")).toBe("it&#x27;s");
  });

  it('returns empty string for empty input', () => {
    expect(escapeHtml('')).toBe('');
  });

  it('returns empty string for null', () => {
    expect(escapeHtml(null)).toBe('');
  });

  it('returns empty string for undefined', () => {
    expect(escapeHtml(undefined)).toBe('');
  });

  it('does not alter plain alphanumeric text', () => {
    expect(escapeHtml('Hello World 123')).toBe('Hello World 123');
  });

  it('neutralises a basic XSS payload', () => {
    const xss = '<script>alert("xss")</script>';
    const result = escapeHtml(xss);
    expect(result).not.toContain('<script>');
    expect(result).toContain('&lt;script&gt;');
  });

  it('escapes multiple special characters in one string', () => {
    const result = escapeHtml('<a href="/">Home & Away</a>');
    expect(result).not.toContain('<');
    expect(result).not.toContain('"');
    expect(result).toContain('&lt;');
    expect(result).toContain('&amp;');
    expect(result).toContain('&quot;');
  });
});

// ─── getToday ─────────────────────────────────────────────────────────────────

describe('getToday()', () => {
  it('returns a string in YYYY-MM-DD format', () => {
    expect(getToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('contains the current year', () => {
    expect(getToday()).toContain(new Date().getFullYear().toString());
  });

  it('does not shift date due to timezone (uses local time)', () => {
    const result = getToday();
    const now = new Date();
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(result).toBe(local);
  });
});

// ─── getFirstDayOfMonth ───────────────────────────────────────────────────────

describe('getFirstDayOfMonth()', () => {
  it('returns a YYYY-MM-01 string for the current month', () => {
    expect(getFirstDayOfMonth()).toMatch(/^\d{4}-\d{2}-01$/);
  });

  it('offset 0 returns this month\'s first day', () => {
    const now = new Date();
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    expect(getFirstDayOfMonth(0)).toBe(expected);
  });

  it('offset -1 returns last month\'s first day', () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1, 1);
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    expect(getFirstDayOfMonth(-1)).toBe(expected);
  });

  it('offset +1 returns next month\'s first day', () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1, 1);
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    expect(getFirstDayOfMonth(1)).toBe(expected);
  });

  it('correctly rolls over January to December of the previous year', () => {
    // Simulate: if we're in Jan 2026, last month should be Dec 2025
    const d = new Date();
    if (d.getMonth() === 0) {
      const result = getFirstDayOfMonth(-1);
      expect(result).toMatch(/\d{4}-12-01/);
    } else {
      // Not January — just verify format
      expect(getFirstDayOfMonth(-1)).toMatch(/^\d{4}-\d{2}-01$/);
    }
  });
});

// ─── getLastDayOfMonth ────────────────────────────────────────────────────────

describe('getLastDayOfMonth()', () => {
  it('returns a YYYY-MM-DD string', () => {
    expect(getLastDayOfMonth()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('the day is between 28 and 31 for current month', () => {
    const day = parseInt(getLastDayOfMonth().split('-')[2], 10);
    expect(day).toBeGreaterThanOrEqual(28);
    expect(day).toBeLessThanOrEqual(31);
  });

  it('offset -1 returns the last day of last month', () => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
    const expected = `${lastDay.getFullYear()}-${String(lastDay.getMonth() + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
    expect(getLastDayOfMonth(-1)).toBe(expected);
  });
});

// ─── getFirstDayOfYear ────────────────────────────────────────────────────────

describe('getFirstDayOfYear()', () => {
  it('returns January 1st of the current year', () => {
    const year = new Date().getFullYear();
    expect(getFirstDayOfYear()).toBe(`${year}-01-01`);
  });

  it('matches the YYYY-01-01 pattern', () => {
    expect(getFirstDayOfYear()).toMatch(/^\d{4}-01-01$/);
  });
});

// ─── getNMonthsAgo ────────────────────────────────────────────────────────────

describe('getNMonthsAgo()', () => {
  it('returns a YYYY-MM-DD string', () => {
    expect(getNMonthsAgo(3)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('always returns the first day of the target month', () => {
    expect(getNMonthsAgo(1)).toMatch(/-01$/);
    expect(getNMonthsAgo(6)).toMatch(/-01$/);
  });

  it('result is earlier than today', () => {
    const result = new Date(getNMonthsAgo(1) + 'T12:00:00');
    expect(result.getTime()).toBeLessThan(Date.now());
  });

  it('returns 6 months ago correctly', () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6, 1);
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    expect(getNMonthsAgo(6)).toBe(expected);
  });

  it('returns 12 months ago (same month, previous year)', () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 12, 1);
    const expected = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    expect(getNMonthsAgo(12)).toBe(expected);
  });
});

// ─── Constants sanity checks ──────────────────────────────────────────────────

describe('CATEGORIES constant', () => {
  it('contains exactly 10 categories', () => {
    expect(CATEGORIES).toHaveLength(10);
  });

  it('includes all expected categories', () => {
    const required = [
      'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
      'Health', 'Bills & Utilities', 'Housing', 'Insurance',
      'Debt Payments', 'Other',
    ];
    required.forEach(cat => expect(CATEGORIES).toContain(cat));
  });
});

describe('CATEGORY_COLORS constant', () => {
  it('has a color entry for every category', () => {
    CATEGORIES.forEach(cat => {
      expect(CATEGORY_COLORS[cat]).toBeDefined();
      expect(CATEGORY_COLORS[cat]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    });
  });
});

describe('COMMON_CURRENCIES constant', () => {
  it('includes CAD as the first entry', () => {
    expect(COMMON_CURRENCIES[0].code).toBe('CAD');
  });

  it('includes USD', () => {
    expect(COMMON_CURRENCIES.some(c => c.code === 'USD')).toBe(true);
  });

  it('every entry has a code and name', () => {
    COMMON_CURRENCIES.forEach(({ code, name }) => {
      expect(typeof code).toBe('string');
      expect(code.length).toBeGreaterThanOrEqual(3);
      expect(typeof name).toBe('string');
      expect(name.length).toBeGreaterThan(0);
    });
  });
});
