# Expense Tracker

A personal finance web app for logging and visualizing spending across multiple currencies. Built with Node.js, Express, and SQLite — runs entirely on your machine with no cloud dependencies required.

![Dashboard showing spending charts by category](https://placehold.co/900x400/1e293b/94a3b8?text=Dashboard+Preview)

## Features

- **Expense CRUD** — add, edit, and delete expenses with amount, category, description, and date
- **Multi-currency** — enter expenses in any of 26 currencies; amounts are auto-converted to CAD using live exchange rates (cached 1 hour)
- **Dashboard** — doughnut + bar charts by category, a 6-month trend chart, and top-line stat cards
- **Filtering** — filter by date range, category, or keyword search; quick presets for this month, last month, 3 months, and this year
- **User accounts** — session-based auth with bcrypt-hashed passwords; each user sees only their own data
- **Test suite** — 112 Jest tests across auth, expenses, dashboard, and utility functions

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20+ |
| Framework | Express 4 |
| Database | SQLite via `better-sqlite3` (WAL mode) |
| Sessions | `express-session` + `connect-sqlite3` |
| Auth | `bcryptjs` (cost factor 12) |
| Exchange rates | [open.er-api.com](https://www.exchangerate-api.com/) |
| Frontend | Vanilla JS + Tailwind CSS (CDN) + Chart.js 4 |
| Tests | Jest 29 + Supertest |

## Prerequisites

- Node.js v20 or later
- npm

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/Pomelo418/expense-tracker.git
cd expense-tracker

# 2. Install dependencies
npm install

# 3. Start the dev server (auto-restarts on file changes)
npm run dev

# 4. Open the app
open http://localhost:3000
```

Create an account on the login page and start tracking.

## Running Tests

```bash
# Run the full test suite once
npm test

# Watch mode (re-runs on file save)
npm run test:watch

# Coverage report
npm run test:coverage
```

Tests use an in-memory SQLite database so they never touch your data file. The exchange rate API is mocked via `jest.spyOn` — no network requests are made during testing.

## Project Structure

```
expense-tracker/
├── server.js              # Express app entry point
├── db.js                  # SQLite setup (WAL mode, schema, indexes)
├── middleware/
│   └── authenticate.js    # Session guard for protected routes
├── routes/
│   ├── auth.js            # Register, login, logout, /me
│   ├── expenses.js        # CRUD endpoints for expenses
│   └── dashboard.js       # Summary stats and exchange rate proxy
├── public/
│   ├── login.html         # Sign-in / sign-up page
│   ├── dashboard.html     # Spending overview and charts
│   ├── expenses.html      # Full expense list with filters
│   └── js/
│       └── common.js      # Shared constants and utilities (also required by tests)
└── tests/
    ├── setup.js           # Sets NODE_ENV=test before any module loads
    ├── helpers.js         # clearDb() and registerUser() test utilities
    ├── auth.test.js       # 22 auth endpoint tests
    ├── expenses.test.js   # 29 expense CRUD tests
    ├── dashboard.test.js  # 15 dashboard and rates tests
    └── utils.test.js      # 46 pure utility function tests
```

## API Reference

All endpoints under `/api/expenses` and `/api/dashboard` require an active session (login first).

### Auth

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Create account `{ username, password }` |
| `POST` | `/api/auth/login` | Sign in `{ username, password }` |
| `POST` | `/api/auth/logout` | End session |
| `GET` | `/api/auth/me` | Return current user or 401 |

### Expenses

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/expenses` | List expenses (supports `startDate`, `endDate`, `category`, `search`) |
| `POST` | `/api/expenses` | Create expense |
| `PUT` | `/api/expenses/:id` | Update expense |
| `DELETE` | `/api/expenses/:id` | Delete expense |

**Expense body:**
```json
{
  "amount": 12.50,
  "currency": "USD",
  "amount_cad": 16.89,
  "category": "Food & Dining",
  "description": "Lunch",
  "date": "2026-08-01"
}
```

**Categories:** `Food & Dining` · `Transport` · `Shopping` · `Entertainment` · `Health` · `Bills & Utilities` · `Housing` · `Insurance` · `Debt Payments` · `Other`

### Dashboard

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/dashboard/summary` | Totals by category + 6-month trend (supports `startDate`, `endDate`) |
| `GET` | `/api/dashboard/rates` | CAD exchange rates (cached 1 hour) |

## Environment Variables

The app runs without any `.env` file. For production, set these:

| Variable | Default | Description |
|---|---|---|
| `SESSION_SECRET` | `expense-tracker-dev-secret-change-in-prod` | Secret for signing session cookies |
| `PORT` | `3000` | Port to listen on |

## Database

SQLite stores data in `expenses.db` in the project root (created automatically on first run). WAL journal mode is enabled — you may see `expenses.db-wal` and `expenses.db-shm` sidecar files while the server is running; these are checkpointed automatically when the server stops.

To inspect the database visually, use [DB Browser for SQLite](https://sqlitebrowser.org/).

## Scaling Considerations

SQLite is well-suited for a personal or single-user deployment. For a multi-user hosted environment, the natural next step is swapping `better-sqlite3` for a PostgreSQL client (e.g. `pg` or Drizzle ORM). The query layer is already structured for this — every query filters by `user_id`, and the two composite indexes on `(user_id, date)` and `(user_id, category)` translate directly to PostgreSQL.

## License

MIT
