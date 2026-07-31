const express = require('express');
const https = require('https');
const db = require('../db');
const authenticate = require('../middleware/authenticate');

const router = express.Router();
router.use(authenticate);

let ratesCache = null;
let ratesCacheTime = 0;

function fetchRates() {
  return new Promise((resolve, reject) => {
    https.get('https://open.er-api.com/v6/latest/CAD', (res) => {
      let raw = '';
      res.on('data', c => raw += c);
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); }
        catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

router.get('/rates', async (req, res) => {
  const now = Date.now();
  if (ratesCache && now - ratesCacheTime < 3_600_000) {
    return res.json(ratesCache);
  }
  try {
    const data = await fetchRates();
    if (data.result === 'success') {
      ratesCache = data;
      ratesCacheTime = now;
    }
    res.json(data);
  } catch (err) {
    if (ratesCache) return res.json(ratesCache);
    res.status(500).json({ error: 'Failed to fetch exchange rates' });
  }
});

router.get('/summary', (req, res) => {
  const { startDate, endDate } = req.query;
  const userId = req.session.userId;
  const params = [userId];
  let dateFilter = '';

  if (startDate) { dateFilter += ' AND date >= ?'; params.push(startDate); }
  if (endDate) { dateFilter += ' AND date <= ?'; params.push(endDate); }

  const byCategory = db.prepare(`
    SELECT category, SUM(amount_cad) as total, COUNT(*) as count
    FROM expenses WHERE user_id = ?${dateFilter}
    GROUP BY category ORDER BY total DESC
  `).all(...params);

  const totals = db.prepare(`
    SELECT SUM(amount_cad) as total, COUNT(*) as count
    FROM expenses WHERE user_id = ?${dateFilter}
  `).get(...params);

  const monthlyTrend = db.prepare(`
    SELECT strftime('%Y-%m', date) as month, SUM(amount_cad) as total
    FROM expenses WHERE user_id = ?
    GROUP BY month ORDER BY month DESC LIMIT 6
  `).all(userId);

  res.json({
    byCategory,
    total: totals.total || 0,
    count: totals.count || 0,
    monthlyTrend: monthlyTrend.reverse()
  });
});

module.exports = router;
