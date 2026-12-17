import Feedback from '../models/Feedback.js';

export async function createFeedback(req, res, next) {
  try {
    const feedback = await Feedback.create({
      ...req.body,
      user: req.user._id,
    });
    res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been submitted to our team.',
      feedback,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyFeedback(req, res, next) {
  try {
    const items = await Feedback.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, feedback: items });
  } catch (err) {
    next(err);
  }
}
