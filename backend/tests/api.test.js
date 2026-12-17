import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_finhabit_suite';

import app from '../src/app.js';
import { seedDatabase } from '../src/seed/seedData.js';

let mongoServer;
let userToken;
let adminToken;
let seededUsers;

describe('FinHabit REST API - Full Integration & Security Suite', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
    const seeded = await seedDatabase();
    seededUsers = seeded.users;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'healthy');
  });

  describe('Auth & Validation', () => {
    it('rejects unauthenticated access to protected routes', async () => {
      await request(app).get('/api/dashboard').expect(401);
      await request(app).get('/api/admin/kpis').expect(401);
    });

    it('rejects invalid registration input', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'A', email: 'not-an-email', password: '123' })
        .expect(400);
      assert.equal(res.body.success, false);
    });

    it('registers a new user, prevents duplicate email, and logs in', async () => {
      const regRes = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Karan Verma',
          email: 'karan@finhabit.in',
          password: 'Password@123',
          phone: '+91 98123 45678',
          occupation: 'Junior Developer',
          monthlyIncome: 45000,
        })
        .expect(201);

      assert.equal(regRes.body.success, true);
      assert.ok(regRes.body.token);
      assert.equal(regRes.body.user.role, 'user');
      assert.equal(regRes.body.user.passwordHash, undefined);
      userToken = regRes.body.token;

      // Duplicate email
      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Karan Duplicate',
          email: 'karan@finhabit.in',
          password: 'Password@123',
        })
        .expect(409);

      // Wrong password
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'karan@finhabit.in', password: 'WrongPassword' })
        .expect(401);

      // Valid login
      const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ email: 'karan@finhabit.in', password: 'Password@123' })
        .expect(200);
      assert.ok(loginRes.body.token);
    });
  });

  describe('User Profile, Income Sources & Dashboard', () => {
    it('updates profile and manages income sources', async () => {
      const profRes = await request(app)
        .put('/api/users/profile')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          occupation: 'Full-Stack Developer',
          monthlyIncome: 55000,
          financialGoals: ['Save 30% monthly', 'Build Emergency Fund'],
        })
        .expect(200);

      assert.equal(profRes.body.user.profile.occupation, 'Full-Stack Developer');
      assert.equal(profRes.body.user.profile.monthlyIncome, 55000);

      const srcRes = await request(app)
        .post('/api/users/income-sources')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Tech Corp Salary', amount: 55000, frequency: 'monthly', category: 'salary' })
        .expect(201);

      const srcId = srcRes.body.incomeSource._id;
      await request(app)
        .put(`/api/users/income-sources/${srcId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ amount: 60000 })
        .expect(200);

      const listRes = await request(app)
        .get('/api/users/income-sources')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(listRes.body.incomeSources[0].amount, 60000);

      await request(app)
        .delete(`/api/users/income-sources/${srcId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });
  });

  describe('Transactions, Monthly Report & CSV Export', () => {
    let txId;

    it('creates, filters, updates, reports, exports CSV, and deletes transactions', async () => {
      // Invalid negative amount
      await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ type: 'expense', category: 'food', amount: -100 })
        .expect(400);

      await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'income',
          category: 'salary',
          amount: 55000,
          note: 'Monthly salary',
          paymentMethod: 'Bank Transfer',
        })
        .expect(201);

      const expRes = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'expense',
          category: 'food',
          amount: 850,
          note: 'Swiggy dinner',
          paymentMethod: 'UPI',
        })
        .expect(201);

      txId = expRes.body.transaction._id;

      const listRes = await request(app)
        .get('/api/transactions?type=expense&category=food')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(listRes.body.transactions.length, 1);
      assert.equal(listRes.body.totals.expense, 850);

      await request(app)
        .put(`/api/transactions/${txId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ amount: 950 })
        .expect(200);

      const reportRes = await request(app)
        .get('/api/transactions/report/monthly')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(reportRes.body.report.totalIncome, 55000);
      assert.equal(reportRes.body.report.totalExpense, 950);

      const csvRes = await request(app)
        .get('/api/transactions/report/csv')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.match(csvRes.headers['content-type'], /text\/csv/);
      assert.match(csvRes.text, /Swiggy dinner/);

      await request(app)
        .delete(`/api/transactions/${txId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });
  });

  describe('Habits, Streaks & Insights', () => {
    it('creates a habit, completes it to increment streak, and returns insights', async () => {
      const createRes = await request(app)
        .post('/api/habits')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Save Rs 200 daily',
          frequency: 'daily',
          category: 'saving',
          reminderTime: '20:00',
        })
        .expect(201);

      const habitId = createRes.body.habit._id;
      assert.equal(createRes.body.habit.isDueToday, true);

      const completeRes = await request(app)
        .post(`/api/habits/${habitId}/complete`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ note: 'Saved in SBI pocket' })
        .expect(200);

      assert.equal(completeRes.body.action, 'completed');
      assert.equal(completeRes.body.habit.currentStreak, 1);
      assert.equal(completeRes.body.habit.completedToday, true);

      const insightsRes = await request(app)
        .get('/api/habits/insights')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.ok(insightsRes.body.quote.quote);
    });
  });

  describe('Savings Goals & Wealth Analytics', () => {
    it('creates savings goal, adds contribution until completed, manages assets and snapshots', async () => {
      const goalRes = await request(app)
        .post('/api/goals')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Emergency Fund',
          category: 'emergency',
          targetAmount: 50000,
          currentAmount: 20000,
          deadline: new Date(Date.now() + 90 * 86400000).toISOString(),
        })
        .expect(201);

      const goalId = goalRes.body.goal._id;
      assert.equal(goalRes.body.goal.progressPercent, 40);

      const contribRes = await request(app)
        .post(`/api/goals/${goalId}/contribute`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ amount: 30000, note: 'Bonus deposit' })
        .expect(200);

      assert.equal(contribRes.body.goal.status, 'completed');
      assert.equal(contribRes.body.goal.progressPercent, 100);

      await request(app)
        .post('/api/wealth/assets')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Nifty 50 Index SIP',
          type: 'sip',
          investedAmount: 25000,
          currentValue: 28500,
        })
        .expect(201);

      const snapRes = await request(app)
        .post('/api/wealth/snapshots')
        .set('Authorization', `Bearer ${userToken}`)
        .send({})
        .expect(201);
      assert.equal(snapRes.body.snapshot.netWorth, 78500);

      const analyticsRes = await request(app)
        .get('/api/wealth/analytics')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(analyticsRes.body.overview.currentNetWorth, 78500);

      const dashRes = await request(app)
        .get('/api/dashboard')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
      assert.equal(dashRes.body.summary.netWorth, 78500);
    });
  });

  describe('Protected Routes, Feedback & Admin Flow', () => {
    it('prevents standard users from accessing admin routes (403)', async () => {
      await request(app)
        .get('/api/admin/kpis')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('allows user feedback submission and full admin management flow', async () => {
      const fbRes = await request(app)
        .post('/api/feedback')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          subject: 'Great habit tracker!',
          category: 'feedback',
          message: 'Really enjoying the daily financial streaks and INR analytics.',
        })
        .expect(201);

      const feedbackId = fbRes.body.feedback._id;

      // Login as seeded admin
      const adminLogin = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@finhabit.in', password: 'Admin@FinHabit2026' })
        .expect(200);
      adminToken = adminLogin.body.token;

      // KPIs
      const kpiRes = await request(app)
        .get('/api/admin/kpis')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      assert.ok(kpiRes.body.kpis.activeUsers >= 6);
      assert.ok(kpiRes.body.kpis.habitCompletionRate >= 0);
      assert.ok(kpiRes.body.kpis.avgGoalCompletionRate > 0);

      // List users
      const usersRes = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      assert.ok(usersRes.body.users.length >= 7);

      // Block a user and verify blocked user cannot log in
      const targetUser = seededUsers[0];
      await request(app)
        .patch(`/api/admin/users/${targetUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'blocked' })
        .expect(200);

      await request(app)
        .post('/api/auth/login')
        .send({ email: targetUser.email, password: 'FinHabit@123' })
        .expect(403);

      // Unblock back
      await request(app)
        .patch(`/api/admin/users/${targetUser._id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'active' })
        .expect(200);

      // Update feedback status
      const fbUpdate = await request(app)
        .patch(`/api/admin/feedback/${feedbackId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'resolved', adminNotes: 'Thank you!' })
        .expect(200);
      assert.equal(fbUpdate.body.feedback.status, 'resolved');
    });
  });
});
