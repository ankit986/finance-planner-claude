
# Backend Spec — FastAPI + Local PostgreSQL

Local development backend for the Finance Planner SPA.

---

## 1. Tech Stack

| Layer | Choice | Version |
|---|---|---|
| Runtime | Python | 3.12+ |
| Framework | FastAPI | 0.115+ |
| ASGI server | Uvicorn | 0.30+ |
| ORM | SQLAlchemy (async) | 2.0+ |
| DB driver | asyncpg | 0.29+ |
| Migrations | Alembic | 1.13+ |
| Validation | Pydantic v2 | 2.7+ |
| Auth | FastAPI + python-jose (JWT) | — |
| Password hashing | passlib + bcrypt | — |
| DB | PostgreSQL | 16+ |
| Env management | python-dotenv | — |

---

## 2. Project Structure

```
finance-planner/
├── finance-dashboard/          # Existing React frontend
└── backend/
    ├── app/
    │   ├── main.py             # FastAPI app, CORS, router registration
    │   ├── config.py           # Settings from .env via pydantic-settings
    │   ├── database.py         # Async engine, session factory
    │   ├── dependencies.py     # get_db(), get_current_user() deps
    │   │
    │   ├── models/             # SQLAlchemy ORM models
    │   │   ├── user.py
    │   │   ├── transaction.py
    │   │   ├── investment.py
    │   │   ├── budget.py
    │   │   └── goal.py
    │   │
    │   ├── schemas/            # Pydantic request/response models
    │   │   ├── user.py
    │   │   ├── transaction.py
    │   │   ├── investment.py
    │   │   ├── budget.py
    │   │   └── goal.py
    │   │
    │   ├── routers/            # Route handlers
    │   │   ├── auth.py         # /auth/register, /auth/login, /auth/me
    │   │   ├── transactions.py
    │   │   ├── investments.py
    │   │   ├── budgets.py
    │   │   └── goals.py
    │   │
    │   └── services/           # Business logic (separate from routes)
    │       ├── auth_service.py
    │       └── transaction_service.py
    │
    ├── alembic/                # DB migrations
    │   ├── env.py
    │   └── versions/
    ├── alembic.ini
    ├── requirements.txt
    ├── .env                    # Never commit — see .env.example
    └── .env.example
```

---

## 3. Environment Variables

`.env.example`:
```env
# Database
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/finance_planner

# JWT
SECRET_KEY=change-this-to-a-random-256-bit-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# CORS — frontend origin
FRONTEND_ORIGIN=http://localhost:8000
```

---

## 4. Database Schema

### 4.1 `users`
```sql
CREATE TABLE users (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email       VARCHAR(255) UNIQUE NOT NULL,
    name        VARCHAR(100) NOT NULL,
    hashed_password TEXT NOT NULL,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);
```

### 4.2 `transactions`
```sql
CREATE TABLE transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date            TIMESTAMPTZ NOT NULL,
    account         VARCHAR(100) NOT NULL,
    category        VARCHAR(100) NOT NULL,
    subcategory     VARCHAR(100),
    note            TEXT,
    amount          NUMERIC(15, 2) NOT NULL,   -- always positive
    type            VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
    currency        VARCHAR(10) NOT NULL DEFAULT 'INR',
    original_amount NUMERIC(15, 2),
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_date    ON transactions(date DESC);
CREATE INDEX idx_transactions_category ON transactions(category);
```

### 4.3 `investments`
```sql
CREATE TABLE investments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name        VARCHAR(200) NOT NULL,
    type        VARCHAR(50) NOT NULL,   -- 'stocks', 'mutual_fund', 'fd', 'crypto', 'other'
    buy_price   NUMERIC(15, 2) NOT NULL,
    quantity    NUMERIC(15, 6) NOT NULL,
    current_price NUMERIC(15, 2),
    currency    VARCHAR(10) NOT NULL DEFAULT 'INR',
    bought_at   DATE NOT NULL,
    notes       TEXT,
    created_at  TIMESTAMPTZ DEFAULT now(),
    updated_at  TIMESTAMPTZ DEFAULT now()
);
```

### 4.4 `budgets`
```sql
CREATE TABLE budgets (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category    VARCHAR(100) NOT NULL,
    amount      NUMERIC(15, 2) NOT NULL,
    period      VARCHAR(10) NOT NULL CHECK (period IN ('monthly', 'yearly')),
    start_date  DATE NOT NULL,
    end_date    DATE,
    created_at  TIMESTAMPTZ DEFAULT now(),
    UNIQUE (user_id, category, period, start_date)
);
```

### 4.5 `goals`
```sql
CREATE TABLE goals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(200) NOT NULL,
    target_amount   NUMERIC(15, 2) NOT NULL,
    current_amount  NUMERIC(15, 2) NOT NULL DEFAULT 0,
    target_date     DATE,
    status          VARCHAR(20) NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'completed', 'abandoned')),
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
```

---

## 5. Auth Spec

### Flow
1. `POST /auth/register` — creates user, returns JWT
2. `POST /auth/login` — validates credentials, returns JWT
3. All protected routes require `Authorization: Bearer <token>` header
4. Frontend stores token in `localStorage` (replaces current Zustand mock)

### JWT Payload
```json
{ "sub": "<user_id>", "exp": <unix_timestamp> }
```

### Acceptance Criteria
- [ ] Password stored as bcrypt hash, never plaintext
- [ ] Invalid credentials return `401` with generic message (no user enumeration)
- [ ] Expired token returns `401`
- [ ] `GET /auth/me` returns current user from token
- [ ] Frontend `authStore.login()` calls `POST /auth/login`, stores token, sets `isAuthenticated: true`
- [ ] Frontend `authStore.logout()` clears token from localStorage

---

## 6. API Endpoints

### Auth — `/auth`
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | No | Create account |
| POST | `/auth/login` | No | Returns JWT |
| GET | `/auth/me` | Yes | Current user info |

### Transactions — `/transactions`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/transactions` | Yes | List with filters (category, type, date_from, date_to, search, skip, limit) |
| POST | `/transactions` | Yes | Create single transaction |
| POST | `/transactions/bulk` | Yes | Bulk insert from Excel parse (dedup by date+amount+note) |
| PUT | `/transactions/{id}` | Yes | Update transaction |
| DELETE | `/transactions/{id}` | Yes | Delete transaction |
| DELETE | `/transactions` | Yes | Delete all for current user |
| GET | `/transactions/summary` | Yes | totalIncome, totalExpenses, netBalance, byCategory |

### Investments — `/investments`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/investments` | Yes | List all investments |
| POST | `/investments` | Yes | Add investment |
| PUT | `/investments/{id}` | Yes | Update (price, quantity) |
| DELETE | `/investments/{id}` | Yes | Remove |

### Budgets — `/budgets`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/budgets` | Yes | List budgets |
| POST | `/budgets` | Yes | Create budget |
| PUT | `/budgets/{id}` | Yes | Update |
| DELETE | `/budgets/{id}` | Yes | Delete |
| GET | `/budgets/status` | Yes | Budget vs actual spend per category |

### Goals — `/goals`
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/goals` | Yes | List goals |
| POST | `/goals` | Yes | Create goal |
| PUT | `/goals/{id}` | Yes | Update (amount, status) |
| DELETE | `/goals/{id}` | Yes | Delete |

---

## 7. CORS Configuration

FastAPI must allow requests from the frontend origin:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],  # http://localhost:8000
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

---

## 8. Frontend Integration Points

When backend is ready, these frontend files need updating:

| File | Change |
|---|---|
| `src/stores/authStore.ts` | Replace mock login with `POST /auth/login` call; store JWT |
| `src/stores/transactionStore.ts` | Replace localStorage with API calls; keep computed selectors |
| `src/lib/api.ts` | **New file** — axios/fetch wrapper that attaches `Authorization` header |
| `src/features/transactions/components/UploadZone.tsx` | Send parsed rows to `POST /transactions/bulk` |

---

## 9. Local Dev Setup (Step-by-Step)

```bash
# 1. PostgreSQL must be running locally on port 5432
# Create the database:
psql -U postgres -c "CREATE DATABASE finance_planner;"

# 2. Set up Python environment
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt

# 3. Configure env
cp .env.example .env
# Edit .env — set your postgres password and a random SECRET_KEY

# 4. Run migrations
alembic upgrade head

# 5. Start FastAPI dev server (port 8001 to avoid conflict with frontend)
uvicorn app.main:app --reload --port 8001

# API docs available at:
# http://localhost:8001/docs      (Swagger UI)
# http://localhost:8001/redoc     (ReDoc)
```

---

## 10. Implementation Order

1. `backend/` folder scaffold + `requirements.txt`
2. `config.py` + `database.py` (async engine)
3. SQLAlchemy models → Alembic initial migration
4. Pydantic schemas
5. Auth router (register + login + me)
6. Transactions router (CRUD + bulk + summary)
7. Frontend `api.ts` client + `authStore` integration
8. Frontend `transactionStore` integration
9. Investments, Budgets, Goals routers
10. Frontend feature pages for investments, budgets, goals
