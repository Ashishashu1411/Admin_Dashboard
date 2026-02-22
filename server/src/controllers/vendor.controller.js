import Subscription from "../models/Subscription.js";
import TechnicianAssignment from "../models/TechnicianAssignment.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

export const getVendorOverview = async (req, res, next) => {
  try {
    const vendorId = req.user._id;

    const [subscription, technicians, taskSummary] = await Promise.all([
      Subscription.findOne({ vendor: vendorId }),
      User.find({ vendorId, role: "technician" }).select("name email rating"),
      TechnicianAssignment.aggregate([
        {
          $lookup: {
            from: "users",
            localField: "technician",
            foreignField: "_id",
            as: "technician"
          }
        },
        { $unwind: "$technician" },
        { $match: { "technician.vendorId": vendorId } },
        { $group: { _id: "$status", count: { $sum: 1 } } }
      ])
    ]);

    res.json({ subscription, technicians, taskSummary });
  } catch (error) {
    next(error);
  }
};

export const addTechnician = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const technician = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "technician",
      vendorId: req.user._id
    });

    res.status(201).json(technician);
  } catch (error) {
    next(error);
  }
};
