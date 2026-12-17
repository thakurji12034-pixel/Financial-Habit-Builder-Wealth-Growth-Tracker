# System Architecture & Database Design

## 1. High-Level Architecture

FinHabit follows a clean three-tier MERN architecture with strict separation between the React SPA client, the Express REST API (MVC), and MongoDB Atlas.

```mermaid
flowchart LR
    U["User / Admin Browser (Desktop & Mobile)"] -->|HTTPS / REST JSON + JWT| V["Vercel (React + Vite + Tailwind + Recharts)"]
    V -->|Axios API Calls + Bearer Token| R["Render (Node.js + Express MVC API)"]
    R -->|Helmet, CORS, Rate Limit, Zod, Sanitize| C["Controllers & Business Logic"]
    C -->|Mongoose ODM + Aggregations| M[("MongoDB Atlas")]
```

### Backend Layering (MVC + Middleware)
1. **Security & Middleware Pipeline (`app.js`):**
   - `helmet()` sets secure HTTP headers.
   - `cors()` enforces `CLIENT_URL` allowlist.
   - `express-rate-limit` throttles `/api` (300 req/15m) and `/api/auth` (40 req/15m).
   - `sanitizeInput` strips `<script>` tags and rejects `$` / `.` MongoDB operator keys.
   - `validate(zodSchema)` validates every payload before controllers run.
   - `protect` verifies JWT bearer tokens and checks `user.status !== 'blocked'`.
   - `requireAdmin` enforces `role === 'admin'` on `/api/admin/*`.
2. **Controllers & Services:** Domain-separated controllers (`auth`, `user`, `dashboard`, `transaction`, `habit`, `goal`, `wealth`, `feedback`, `admin`) plus deterministic utilities (`habitHelpers.js` for period keys & streak math, `csv.js` for formula-safe CSV export).

### Frontend Architecture
- **Routing (`App.jsx`):** Public auth routes (`/login`, `/register`), protected user layout (`/`, `/transactions`, `/habits`, `/goals`, `/wealth`), and role-protected admin route (`/admin`).
- **State & Contexts:** `AuthContext` (JWT persistence & session hydration), `ThemeContext` (light/dark class persistence), `ToastContext` (non-blocking user feedback).
- **Responsive Shell (`Layout.jsx`):** Fixed sidebar on `md+` screens, slide-out drawer + 5-tab bottom navigation bar on mobile, and live in-app habit reminder dropdown in the header.

---

## 2. Database Schema & Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ INCOME_SOURCE : has
    USER ||--o{ TRANSACTION : records
    USER ||--o{ HABIT : tracks
    USER ||--o{ SAVINGS_GOAL : sets
    USER ||--o{ ASSET : owns
    USER ||--o{ NET_WORTH_SNAPSHOT : snapshots
    USER ||--o{ FEEDBACK : submits

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string phone
        string role "user | admin"
        string status "active | blocked"
        object profile "occupation, monthlyIncome, financialGoals"
        date lastActiveAt
    }

    INCOME_SOURCE {
        ObjectId _id PK
        ObjectId user FK
        string name
        number amount
        string frequency
        string category
        boolean isActive
    }

    TRANSACTION {
        ObjectId _id PK
        ObjectId user FK
        string type "income | expense"
        string category
        number amount
        date date
        string note
        string paymentMethod
    }

    HABIT {
        ObjectId _id PK
        ObjectId user FK
        string name
        string frequency "daily | weekly | monthly"
        date startDate
        array completionLogs "date, periodKey, note"
        number currentStreak
        number longestStreak
        string reminderTime
    }

    SAVINGS_GOAL {
        ObjectId _id PK
        ObjectId user FK
        string title
        number targetAmount
        number currentAmount
        date deadline
        string status "active | completed"
        array contributions "amount, date, note"
    }

    ASSET {
        ObjectId _id PK
        ObjectId user FK
        string name
        string type "sip | mutual_fund | fd | gold | stocks | ppf | other"
        number investedAmount
        number currentValue
    }

    NET_WORTH_SNAPSHOT {
        ObjectId _id PK
        ObjectId user FK
        string month "YYYY-MM"
        number totalAssets
        number totalSavings
        number netWorth
    }

    FEEDBACK {
        ObjectId _id PK
        ObjectId user FK
        string subject
        string category
        string message
        string status "open | in_progress | resolved | closed"
        string adminNotes
    }
```

### Indexing Strategy
- `User.email`: Unique index for fast authentication lookups.
- `Transaction`: Compound indexes `{ user: 1, date: -1 }` and `{ user: 1, type: 1, category: 1 }` for sub-50ms paginated filtering and monthly aggregations.
- `NetWorthSnapshot`: Unique compound index `{ user: 1, month: 1 }` enabling idempotent monthly upserts.
- `Habit`, `SavingsGoal`, `Asset`, `IncomeSource`, `Feedback`: Indexed on `user` for strict tenant isolation.
