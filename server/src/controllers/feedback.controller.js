import Feedback from "../models/Feedback.js";
import User from "../models/User.js";

export const createFeedback = async (req, res, next) => {
  try {
    const feedback = await Feedback.create({
      ...req.body,
      user: req.user._id
    });

    const ratings = await Feedback.find({ technician: feedback.technician });
    const average =
      ratings.reduce((sum, entry) => sum + entry.rating, 0) / (ratings.length || 1);

    await User.findByIdAndUpdate(feedback.technician, { rating: Number(average.toFixed(1)) });

    res.status(201).json(feedback);
  } catch (error) {
    next(error);
  }
};

export const getFeedback = async (req, res, next) => {
  try {
    const query = req.user.role === "technician" ? { technician: req.user._id } : {};

    const feedbackList = await Feedback.find(query)
      .populate("user", "name")
      .populate("technician", "name")
      .sort({ createdAt: -1 });

    res.json(feedbackList);
  } catch (error) {
    next(error);
  }
};
