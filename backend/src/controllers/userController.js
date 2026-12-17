import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import IncomeSource from '../models/IncomeSource.js';

export async function updateProfile(req, res, next) {
  try {
    const { name, phone, occupation, monthlyIncome, financialGoals } = req.body;
    const user = await User.findById(req.user._id);

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (occupation !== undefined) user.profile.occupation = occupation;
    if (monthlyIncome !== undefined) user.profile.monthlyIncome = monthlyIncome;
    if (financialGoals !== undefined) user.profile.financialGoals = financialGoals;

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Current password and a new password (min 6 chars) are required.',
      });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    const valid = await user.comparePassword(currentPassword);
    if (!valid) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();

    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getIncomeSources(req, res, next) {
  try {
    const sources = await IncomeSource.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, incomeSources: sources });
  } catch (err) {
    next(err);
  }
}

export async function createIncomeSource(req, res, next) {
  try {
    const source = await IncomeSource.create({
      ...req.body,
      user: req.user._id,
    });
    res.status(201).json({ success: true, incomeSource: source });
  } catch (err) {
    next(err);
  }
}

export async function updateIncomeSource(req, res, next) {
  try {
    const source = await IncomeSource.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!source) {
      return res.status(404).json({ success: false, message: 'Income source not found' });
    }
    res.json({ success: true, incomeSource: source });
  } catch (err) {
    next(err);
  }
}

export async function deleteIncomeSource(req, res, next) {
  try {
    const source = await IncomeSource.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!source) {
      return res.status(404).json({ success: false, message: 'Income source not found' });
    }
    res.json({ success: true, message: 'Income source deleted' });
  } catch (err) {
    next(err);
  }
}
