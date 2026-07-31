const express = require('express');
const db = require('../db');
const authenticate = require('../middleware/authenticate');

const router = express.Router();

const CATEGORIES = new Set([
  'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
  'Health', 'Bills & Utilities', 'Housing', 'Insurance',
  'Debt Payments', 'Other'
]);

router.use(authenticate);

router.get('/', (req, res) => {
  const { startDate, endDate, category, search } = req.query;
  const params = [req.session.userId];
  let where = 'WHERE user_id = ?';

  if (startDate) { where += ' AND date >= ?'; params.push(startDate); }
  if (endDate) { where += ' AND date <= ?'; params.push(endDate); }
  if (category) { where += ' AND category = ?'; params.push(category); }
  if (search) { where += ' AND description LIKE ?'; params.push(`%${search}%`); }

  const expenses = db.prepare(
    `SELECT * FROM expenses ${where} ORDER BY date DESC, created_at DESC`
  ).all(...params);

  res.json(expenses);
});

router.post('/', (req, res) => {
  const { amount, currency, amount_cad, category, description, date } = req.body;
  if (!amount || !currency || amount_cad === undefined || !category || !date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (!CATEGORIES.has(category)) {
    return res.status(400).json({ error: 'Invalid category' });
  }
  const result = db.prepare(
    'INSERT INTO expenses (user_id, amount, currency, amount_cad, category, description, date) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(req.session.userId, +amount, currency.toUpperCase(), +amount_cad, category, description || '', date);

  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(result.lastInsertRowid));
});

router.put('/:id', (req, res) => {
  const id = +req.params.id;
  const { amount, currency, amount_cad, category, description, date } = req.body;

  const existing = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(id, req.session.userId);
  if (!existing) return res.status(404).json({ error: 'Expense not found' });
  if (category && !CATEGORIES.has(category)) return res.status(400).json({ error: 'Invalid category' });

  db.prepare(
    'UPDATE expenses SET amount = ?, currency = ?, amount_cad = ?, category = ?, description = ?, date = ? WHERE id = ? AND user_id = ?'
  ).run(+amount, currency.toUpperCase(), +amount_cad, category, description || '', date, id, req.session.userId);

  res.json(db.prepare('SELECT * FROM expenses WHERE id = ?').get(id));
});

router.delete('/:id', (req, res) => {
  const id = +req.params.id;
  const existing = db.prepare('SELECT id FROM expenses WHERE id = ? AND user_id = ?').get(id, req.session.userId);
  if (!existing) return res.status(404).json({ error: 'Expense not found' });
  db.prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?').run(id, req.session.userId);
  res.json({ success: true });
});

module.exports = router;
