# FinHabit — Financial Habit Builder & Wealth Growth Tracker

A full-stack MERN platform designed for students and young professionals in India to build consistent **daily, weekly, and monthly financial habits** while tracking **income, expenses, savings goals, investments, and net worth growth in INR (`₹`)**.

---

## Live Deployment

- **Live Web App (Vercel):** https://financial-habit-builder-wealth-grow-jade.vercel.app
- **Live REST API (Render):** https://finhabit-api-y1mj.onrender.com (Health check: `https://finhabit-api-y1mj.onrender.com/api/health`)
- **Project Explanation Video (With Voiceover):** [Watch Narrated Walkthrough (MP4)](https://github.com/thakurji12034-pixel/Financial-Habit-Builder-Wealth-Growth-Tracker/raw/main/docs/demo/FinHabit_Project_Explanation.mp4)
- **Database:** MongoDB Atlas (`finhabit` database)

### Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@finhabit.in` | `Admin@FinHabit2026` |
| **Standard User** | `aarav@finhabit.in` | `FinHabit@123` |

---

## Key Features

1. **Authentication & Financial Profile**
   - Secure JWT authentication + bcrypt password hashing + role-based access (`user` / `admin`).
   - Financial profile setup (occupation, monthly income/stipend, goals) and recurring income source management.
2. **Financial Dashboard**
   - Real-time INR summary cards (Monthly Income, Expenses, Goal Savings, Net Worth).
   - **Due-Today Habit Reminder Banner**, active streak badges, savings goal progress, net worth sparkline, recent transactions, and daily motivational finance quotes.
3. **Expense & Income Tracker**
   - Add, edit, and delete income/expenses across Indian spending categories (`food`, `transport`, `rent`, `shopping`, `bills`, `entertainment`, `health`, `education`, `salary`, `freelance`, `investment`, `other`).
   - Filter by date range, type, category, and search query with pagination.
   - Monthly Spending Report (savings rate + category breakdown) and **CSV Export**.
4. **Financial Habit Builder**
   - Create `daily`, `weekly`, and `monthly` habits with reminder times (`HH:MM`) and quick presets.
   - Streak counter (`currentStreak` and `longestStreak`), completion % progress bars, in-app header notification bell, and motivational insights.
5. **Savings Goals**
   - Create goals (*Emergency Fund ₹50,000*, *Goa Trip ₹25,000*, *New Laptop ₹60,000*), add contributions, track contribution history, and auto-complete at 100%.
6. **Wealth Analytics & Assets**
   - Track investments (Mutual Fund SIPs, Fixed Deposits, Gold/SGB, Stocks, PPF) with invested vs current value and return %.
   - Interactive Recharts visualizations: Net Worth Growth line chart, Income vs Expense bar chart, Category-wise Expense pie chart, and Savings Trend area chart.
   - One-click monthly Net Worth Snapshot saver.
7. **Admin Control Panel & User Feedback**
   - Platform KPIs: Active Users, Habit Completion Rate, Avg Goal Completion Rate, 30-Day Engagement Rate, Monthly Financial Activity.
   - User management (search, filter, block/unblock, delete) and Feedback/Complaint ticketing workflow.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router v6, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js (MVC), Zod validation, Helmet, CORS, Express Rate Limit, custom sanitization
- **Database:** MongoDB Atlas + Mongoose ODM
- **Testing:** Node built-in test runner (`node:test`), Supertest, MongoDB Memory Server

---

## Folder Structure

```text
Financial Habit Builder & Wealth Growth Tracker/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed/seedData.js
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── docs/
│   ├── PRD.md
│   └── ARCHITECTURE.md
├── render.yaml
└── README.md
```

---

## Environment Variables

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/finhabit?retryWrites=true&w=majority
JWT_SECRET=<your-64-char-random-secret>
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-vercel-app.vercel.app
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=https://your-render-api.onrender.com/api
```

---

## Local Setup & Seeding

1. **Backend setup:**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Add your MONGODB_URI and JWT_SECRET to .env
   npm run seed
   npm run dev
   ```
2. **Frontend setup:**
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. **Run Backend API Test Suite (uses in-memory MongoDB, no Atlas needed):**
   ```bash
   cd backend
   npm test
   ```

---

## Seeded Demo Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@finhabit.in` | `Admin@FinHabit2026` |
| **User (Software Engineer)** | `aarav@finhabit.in` | `FinHabit@123` |
| **User (Product Analyst)** | `priya@finhabit.in` | `FinHabit@123` |
| **User (MBA Intern)** | `rohan@finhabit.in` | `FinHabit@123` |

---

## Deployment Guide (MongoDB Atlas + Render + Vercel)

1. **Database (MongoDB Atlas):** Create a free M0 cluster, allow network access (`0.0.0.0/0` for Render), create a DB user, and copy the `MONGODB_URI`.
2. **Backend (Render):** Deploy the `backend/` folder as a Web Service (`npm install`, `npm start`), set `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, and `CLIENT_URL` (your Vercel URL), or use `render.yaml`. Seed the Atlas DB once via `npm run seed`.
3. **Frontend (Vercel):** Import the repository, set Root Directory to `frontend`, set `VITE_API_URL=https://<your-render-service>.onrender.com/api`, and deploy (`frontend/vercel.json` handles SPA rewrites).

---

## Screenshots

- **Login & Register:** Split hero fintech screen with demo account shortcuts and validation.
- **Financial Dashboard:** INR summary cards, Due-Today Habit Banner, Net Worth sparkline, and Active Streaks.
- **Expense & Income Tracker:** Searchable, filterable ledger with Monthly Report and CSV export.
- **Habit Tracker:** Streak glow badges, completion bars, and daily reminder cards.
- **Savings Goals:** Goal cards (*Emergency Fund*, *Goa Trip*, *New Laptop*) with contribution history.
- **Wealth Analytics:** Net Worth growth line chart, Income vs Expense bar chart, Expense pie chart, and Asset portfolio table.
- **Admin Panel:** Platform KPIs, user moderation table, and feedback ticket resolution.

---

## Documentation
- [Project Explanation Video (Narrated MP4)](./docs/demo/FinHabit_Project_Explanation.mp4)
- [Project Report (PDF)](./docs/report/FinHabit_Project_Report.pdf)
- [Project Report (Word DOCX)](./docs/report/FinHabit_Project_Report.docx)
- [Product Requirements Document (PRD)](./docs/PRD.md)
- [Architecture & Database Diagram](./docs/ARCHITECTURE.md)
