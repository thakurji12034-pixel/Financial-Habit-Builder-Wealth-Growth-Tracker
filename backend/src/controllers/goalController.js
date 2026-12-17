import SavingsGoal from '../models/SavingsGoal.js';

function enrichGoal(goal) {
  const obj = typeof goal.toObject === 'function' ? goal.toObject() : goal;
  const progressPercent =
    obj.targetAmount > 0 ? Math.min(100, Math.round((obj.currentAmount / obj.targetAmount) * 100)) : 0;
  const remainingAmount = Math.max(0, obj.targetAmount - obj.currentAmount);
  const daysLeft = Math.ceil((new Date(obj.deadline).getTime() - Date.now()) / 86400000);

  return {
    ...obj,
    progressPercent,
    remainingAmount,
    daysLeft,
  };
}

export async function getGoals(req, res, next) {
  try {
    const goals = await SavingsGoal.find({ user: req.user._id }).sort({ createdAt: -1 });
    const enriched = goals.map(enrichGoal);

    const totalSaved = enriched.reduce((sum, g) => sum + g.currentAmount, 0);
    const totalTarget = enriched.reduce((sum, g) => sum + g.targetAmount, 0);
    const completedCount = enriched.filter((g) => g.status === 'completed').length;

    res.json({
      success: true,
      goals: enriched,
      summary: {
        totalGoals: enriched.length,
        completedCount,
        activeCount: enriched.length - completedCount,
        totalSaved,
        totalTarget,
        overallPercent: totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createGoal(req, res, next) {
  try {
    const { title, category, targetAmount, currentAmount = 0, deadline } = req.body;
    const status = currentAmount >= targetAmount ? 'completed' : 'active';

    const contributions =
      currentAmount > 0
        ? [{ amount: currentAmount, date: new Date(), note: 'Initial savings allocation' }]
        : [];

    const goal = await SavingsGoal.create({
      user: req.user._id,
      title,
      category,
      targetAmount,
      currentAmount,
      deadline: new Date(deadline),
      status,
      contributions,
    });

    res.status(201).json({
      success: true,
      message: 'Savings goal created',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    const { title, category, targetAmount, currentAmount, deadline } = req.body;
    if (title !== undefined) goal.title = title;
    if (category !== undefined) goal.category = category;
    if (targetAmount !== undefined) goal.targetAmount = targetAmount;
    if (currentAmount !== undefined) goal.currentAmount = currentAmount;
    if (deadline !== undefined) goal.deadline = new Date(deadline);

    goal.status = goal.currentAmount >= goal.targetAmount ? 'completed' : 'active';
    await goal.save();

    res.json({
      success: true,
      message: 'Savings goal updated',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }
    res.json({ success: true, message: 'Savings goal deleted' });
  } catch (err) {
    next(err);
  }
}

export async function addContribution(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found' });
    }

    const { amount, note, date } = req.body;
    goal.contributions.push({
      amount,
      note: note || 'Goal contribution',
      date: date ? new Date(date) : new Date(),
    });
    goal.currentAmount += amount;
    if (goal.currentAmount >= goal.targetAmount) {
      goal.status = 'completed';
    }

    await goal.save();

    res.json({
      success: true,
      message:
        goal.status === 'completed'
          ? `Congratulations! You reached your "${goal.title}" goal!`
          : `Added Rs ${amount.toLocaleString('en-IN')} to "${goal.title}".`,
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}
