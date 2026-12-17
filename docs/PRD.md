# Product Requirements Document (PRD)
## FinHabit — Financial Habit Builder & Wealth Growth Tracker

**Version:** 1.0  
**Target Audience:** College Students, Interns, and Young Professionals (India / INR context)  
**Author:** Senior Full-Stack Engineering Team

---

## 1. Problem Statement
Most personal finance apps (Mint, YNAB, Personal Capital) focus exclusively on passive expense logging or complex account aggregation. Students and young professionals in India frequently fail to improve their financial health not because they lack spreadsheets, but because they lack **consistent daily and weekly financial habits** (setting aside small savings, logging daily UPI spends, investing monthly SIPs on time). Without habit loops, streak reinforcement, and clear goal milestones, expense trackers are abandoned within two weeks.

## 2. Objectives
1. **Habit-First Financial Discipline:** Help users create, track, and sustain daily, weekly, and monthly financial habits using streak counters, completion percentages, due-today reminder banners, and motivational insights.
2. **Simple Cashflow Visibility:** Provide friction-free income and expense logging in INR (`₹` / `Rs`) with category filtering, monthly spending reports, and CSV exports.
3. **Goal-Oriented Saving:** Enable users to fund tangible milestones (e.g., *Emergency Fund ₹50,000*, *Goa Trip ₹25,000*, *New Laptop ₹60,000*) with animated progress bars and contribution logs.
4. **Long-Term Wealth Awareness:** Track assets and investments (Mutual Funds, SIPs, Fixed Deposits, Gold, Stocks, PPF) alongside monthly net worth snapshots and visual analytics.
5. **Platform Governance:** Equip administrators with real-time KPIs (active users, habit completion rate, goal completion rate, engagement rate), user moderation, and feedback resolution workflows.

## 3. Scope
### In Scope
- JWT-based authentication (`user` and `admin` roles), bcrypt password hashing, and financial profile setup.
- 7 mobile-responsive pages: Login/Register, Financial Dashboard, Expense & Income Tracker, Habit Tracker, Savings Goals, Wealth Analytics, and Admin Panel.
- In-app habit reminders, due-today banner, motivational finance quotes, and feedback/complaint submission.
- Monthly spending reports and RFC-4180 CSV export.
- Realistic Indian-context seed dataset and cloud deployment (MongoDB Atlas + Render + Vercel).

### Out of Scope
- Live bank account aggregation / Account Aggregator (AA) / Plaid integration.
- Automatic SMS or UPI transaction scraping.
- Real-money stock/mutual fund order execution or trading.
- AI-powered personalized investment advisory.

## 4. Functional Requirements

### 4.1 User & Profile Module
- **FR-1:** Users can register with name, email, password, phone, occupation, and monthly income, or log in securely.
- **FR-2:** Users can update their financial profile (occupation, monthly income, financial goals) and manage recurring income sources (salary, stipend, freelance).

### 4.2 Expense & Income Tracker
- **FR-3:** Users can add, edit, and delete income and expense transactions across categories (`food`, `transport`, `rent`, `shopping`, `bills`, `entertainment`, `health`, `education`, `salary`, `freelance`, `investment`, `other`).
- **FR-4:** Users can filter transactions by type, category, date range, and search query, with server-side pagination.
- **FR-5:** Users can view a Monthly Spending Report (savings rate + category breakdown) and export filtered transactions as a `.csv` file.

### 4.3 Financial Habit Builder
- **FR-6:** Users can create financial habits with frequency (`daily`, `weekly`, `monthly`), category, and reminder time (`HH:MM`).
- **FR-7:** Users can mark habits complete for the current period; the backend idempotently computes `currentStreak`, `longestStreak`, and `completionRate`.
- **FR-8:** Users receive in-app reminder notifications in the header bell and a "Due Today" banner on the dashboard.

### 4.4 Savings Goals
- **FR-9:** Users can create savings goals with target amount (INR), initial amount, category, and deadline.
- **FR-10:** Users can log contributions toward a goal; status automatically transitions from `active` to `completed` once `currentAmount >= targetAmount`.

### 4.5 Wealth & Net Worth Analytics
- **FR-11:** Users can add, update, and remove assets/investments (`sip`, `mutual_fund`, `fd`, `gold`, `stocks`, `ppf`, `savings_account`, `other`) with invested amount and current value.
- **FR-12:** Users can record monthly `NetWorthSnapshot` entries and view interactive charts: Net Worth Growth line chart, Income vs Expense bar chart, Category-wise Expense pie chart, and Savings Trend area chart.

### 4.6 Feedback & Admin Module
- **FR-13:** Users can submit feedback, bug reports, feature requests, or complaints and track their status (`open`, `in_progress`, `resolved`, `closed`).
- **FR-14:** Admins can view platform KPIs, search/block/unblock/delete users, and resolve user feedback with response notes.

## 5. Non-Functional Requirements
- **Security:** Helmet HTTP headers, strict CORS allowlist, express-rate-limit on `/api` and `/api/auth`, Zod schema validation, MongoDB operator injection sanitization, and bcrypt (12 salt rounds).
- **Performance:** Indexed Mongoose queries (`{ user: 1, date: -1 }`), aggregation pipelines for dashboard/analytics, paginated lists, and UI loading skeletons.
- **Usability & Responsiveness:** Mobile-first Tailwind CSS layout with desktop sidebar and mobile bottom navigation bar + drawer, optional dark mode, and empty/error/loading states on every view.

## 6. User Flows
1. **Standard User Flow:** Register → Complete Financial Profile → Add Income Source & Log Expenses → Create Daily/Monthly Financial Habits → Mark Habit Complete (Build Streak) → Set Savings Goal & Add Contribution → Record Assets & Monthly Net Worth Snapshot → Inspect Wealth Analytics → Submit Feedback.
2. **Admin Flow:** Login as Admin → Inspect Platform KPIs & 6-Month Activity Chart → Review & Block/Unblock Users → Triage & Resolve User Feedback Tickets.

## 7. Data Requirements
- `User`, `IncomeSource`, `Transaction`, `Habit`, `SavingsGoal`, `Asset`, `NetWorthSnapshot`, `Feedback` stored in MongoDB Atlas with strict user ownership isolation (`user: ObjectId`).

## 8. Key Performance Indicators (KPIs)
| KPI | Definition |
| --- | --- |
| **Active Users** | Number of non-blocked user accounts (`status === 'active'`). |
| **Habit Completion Rate** | Platform-wide average completion percentage across all tracked habits. |
| **Avg Savings Goal Completion Rate** | Mean percentage progress (`currentAmount / targetAmount`) across all goals. |
| **User Engagement Rate** | Percentage of total users active (login or transaction) within the last 30 days. |
| **Monthly Financial Activity** | Total count and INR volume of transactions logged per month. |

## 9. Assumptions & Constraints
- All monetary figures are denominated in Indian Rupees (`INR` / `₹`).
- Users manually log transactions and investment values; no automated bank sync is assumed.
- Hosted on free/starter tiers (Render, Vercel, MongoDB Atlas), so cold-start latency (~15–30s on Render free tier after inactivity) may occur.

## 10. Future Enhancements
- Web Push / Email / WhatsApp habit reminders via scheduled cron jobs.
- Gamified community savings challenges and milestone badges.
- Recurring transaction auto-entry rules (e.g., monthly rent & SIP reminders).
- Multi-currency support for NRIs and international students.
