# FinLedger — Personal Finance Management App

A full-stack personal finance management application built with **FastAPI**, **SQLAlchemy 2.0**, **Pydantic v2**, **React 18**, **TypeScript**, **Vite**, and **Tailwind CSS**.

Track income and expenses, manage monthly category budgets with threshold warnings, monitor savings goals, automate recurring bills, export transactions to CSV, and explore real-time cash flow analytics — all backed by JWT authentication and strict per-user data isolation.

---

## Features

- **Authentication & Security**
  - User registration and OAuth2 password-flow login returning signed HS256 JWT tokens.
  - Argon2 password hashing via `pwdlib`.
  - Split-screen login/register UI with inline validation, password visibility toggle, and session restoration via `GET /api/auth/me`.
  - Strict per-user scoping on every resource query and mutation.
- **Dashboard**
  - Real-time KPI cards: Total Balance, Total Income, Total Expenses, Savings Rate, and Transaction Count.
  - Interactive 6-month Income vs. Expenses bar chart with hover tooltips.
  - Budget threshold alert banner when any category reaches ≥ 80% or exceeds 100%.
  - Spending by category, budget utilization progress, savings goals overview, recent transactions, and quick actions.
- **Transactions**
  - Full CRUD (add, edit, delete) with inline actions and category autocomplete.
  - Search by category or description, filter by type/category/date range, and sort by date or amount.
  - Responsive desktop table and mobile card layout.
  - Server-side **CSV export** (`GET /api/transactions/export`) with formula-injection protection.
- **Budgets**
  - Monthly category budgets with unified progress cards, remaining balance calculations, and warning badges (`On track`, `Near limit`, `Exceeded`).
- **Savings Goals**
  - Create, edit, and delete savings milestones with target dates, notes, and one-click fund contributions.
- **Recurring Transactions**
  - Define `daily`, `weekly`, `monthly`, or `yearly` income/expense schedules.
  - One-click **Post now** records a concrete transaction and safely advances the next due date (handling month-end and leap years).
- **Analytics & Insights**
  - Monthly income/expense trend (3, 6, or 12 months), category distribution donut & bar breakdown, savings rate gauge, budget vs. actual comparison, and factual insights computed directly from real API data.

---

## Architecture

```text
personal-finance-api/
├── app/
│   ├── api/
│   │   ├── dependencies.py         # JWT auth dependency (get_current_user)
│   │   └── routes/                 # auth, transactions, budgets, goals, recurring, analytics
│   ├── core/
│   │   ├── config.py               # Pydantic Settings (.env + CORS_ORIGINS)
│   │   └── security.py             # Argon2 password hashing & JWT helpers
│   ├── db/
│   │   ├── database.py             # SQLAlchemy engine (SQLite & PostgreSQL compatible)
│   │   ├── init_db.py              # Table initialization script
│   │   └── models.py               # User, Transaction, Budget, SavingsGoal, RecurringTransaction
│   ├── schemas/                    # Pydantic v2 request/response schemas
│   ├── services/                   # Business logic & Decimal-safe aggregations
│   └── main.py                     # FastAPI app, CORS, global exception handlers
├── frontend/
│   └── src/
│       ├── api/                    # Fetch wrapper, error parsing, CSV blob downloader
│       ├── components/             # Layout, UI primitives, charts & widgets
│       ├── context/                # AuthContext (JWT storage & /api/auth/me check)
│       ├── hooks/                  # useApi async state hook
│       ├── pages/                  # Auth, Dashboard, Transactions, Budgets, Goals, Recurring, Analytics
│       ├── types/                  # TypeScript API contracts
│       └── utils/                  # Currency, date, percentage & validation helpers
├── tests/                          # Pytest suites with isolated temporary SQLite DBs
├── Dockerfile                      # Production backend container
├── requirements.txt                # UTF-8 Python dependencies
└── .env.example
```

---

## Local Setup

### 1. Backend (FastAPI)

```bash
python -m venv .venv
source .venv/bin/activate        # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env and set a strong SECRET_KEY

python -m app.db.init_db
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env             # Ensure VITE_API_BASE_URL=http://localhost:8000
npm run dev
```

Open `http://localhost:5173`.

---

## Running Tests & Build

### Backend Tests

```bash
pytest -q
```

### Frontend Type Check & Production Build

```bash
cd frontend
npm run build
```

---

## API Overview

| Group | Method & Path | Description |
| --- | --- | --- |
| Health | `GET /`, `GET /health` | Service status |
| Auth | `POST /api/auth/register` | Register a new account |
| Auth | `POST /api/auth/login` | Login (OAuth2 form-encoded) and receive JWT |
| Auth | `GET /api/auth/me` | Retrieve current authenticated user |
| Transactions | `GET/POST /api/transactions/` | List or create transactions |
| Transactions | `GET /api/transactions/export` | Export user transactions as CSV |
| Transactions | `GET/PUT/DELETE /api/transactions/{id}` | Manage a transaction |
| Budgets | `GET/POST /api/budgets/` | List or create budgets |
| Budgets | `GET/PUT/DELETE /api/budgets/{id}` | Manage a budget |
| Savings Goals | `GET/POST /api/goals/` | List or create savings goals |
| Savings Goals | `GET/PUT/DELETE /api/goals/{id}` | Manage a savings goal |
| Savings Goals | `POST /api/goals/{id}/contribute` | Add funds to a goal |
| Recurring | `GET/POST /api/recurring/` | List or create recurring rules |
| Recurring | `GET/PUT/DELETE /api/recurring/{id}` | Manage a recurring rule |
| Recurring | `POST /api/recurring/{id}/post` | Record transaction & advance next due date |
| Analytics | `GET /api/analytics/summary` | Income, expenses, balance, count |
| Analytics | `GET /api/analytics/categories` | Spending breakdown by category |
| Analytics | `GET /api/analytics/trend` | Monthly income vs. expenses (1–12 months) |
| Analytics | `GET /api/analytics/budget-vs-actual` | Budget utilization for `YYYY-MM` |
| Analytics | `GET /api/analytics/savings-rate` | Savings amount and percentage |

---

## Docker Deployment (Backend)

```bash
docker build -t personal-finance-api .
docker run -p 8000:8000 \
  -e DATABASE_URL=sqlite:///./finance.db \
  -e SECRET_KEY=your-strong-secret-key \
  -e ACCESS_TOKEN_EXPIRE_MINUTES=30 \
  -e CORS_ORIGINS=https://your-frontend-domain.com \
  personal-finance-api
```

For production PostgreSQL deployments, set `DATABASE_URL=postgresql://user:pass@host:5432/dbname` (`psycopg2-binary` is included in `requirements.txt`).

---

## Screenshots

> Add screenshots of your live app here (`docs/screenshots/login.png`, `docs/screenshots/dashboard.png`, `docs/screenshots/transactions.png`, `docs/screenshots/analytics.png`).
