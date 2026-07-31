const express = require('express');
const session = require('express-session');
const path = require('path');

require('./db');

const authRoutes = require('./routes/auth');
const expenseRoutes = require('./routes/expenses');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'expense-tracker-dev-secret-change-in-prod',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 }
};

if (process.env.NODE_ENV !== 'test') {
  const SQLiteStore = require('connect-sqlite3')(session);
  sessionConfig.store = new SQLiteStore({ db: 'sessions.db', dir: __dirname });
}

app.use(session(sessionConfig));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, 'public', 'dashboard.html')));
app.get('/expenses', (req, res) => res.sendFile(path.join(__dirname, 'public', 'expenses.html')));
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\nExpense Tracker running at http://localhost:${PORT}\n`);
  });
}

module.exports = app;
