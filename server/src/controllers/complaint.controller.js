import Complaint from "../models/Complaint.js";
import TechnicianAssignment from "../models/TechnicianAssignment.js";
import { ApiError } from "../utils/apiError.js";

export const createComplaint = async (req, res, next) => {
  try {
    const complaint = await Complaint.create({
      ...req.body,
      createdBy: req.user._id
    });
    res.status(201).json(complaint);
  } catch (error) {
    next(error);
  }
};

export const getComplaints = async (req, res, next) => {
  try {
    const query = {};

    if (req.user.role === "user") {
      query.createdBy = req.user._id;
    }

    if (req.user.role === "technician") {
      query.assignedTechnician = req.user._id;
    }

    if (req.user.role === "vendor") {
      query.vendor = req.user._id;
    }

    const complaints = await Complaint.find(query)
      .populate("createdBy", "name email")
      .populate("assignedTechnician", "name")
      .sort({ createdAt: -1 });

    res.json(complaints);
  } catch (error) {
    next(error);
  }
};

export const updateComplaintStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      throw new ApiError(404, "Complaint not found");
    }

    complaint.status = status;
    await complaint.save();

    res.json(complaint);
  } catch (error) {
    next(error);
  }
};

export const dashboardMetrics = async (_req, res, next) => {
  try {
    const [totalComplaints, activeTechnicians, pendingComplaints, resolvedComplaints] =
      await Promise.all([
        Complaint.countDocuments(),
        TechnicianAssignment.countDocuments({ status: { $in: ["new", "in_progress"] } }),
        Complaint.countDocuments({ status: { $in: ["new", "assigned", "in_progress"] } }),
        Complaint.countDocuments({ status: "completed" })
      ]);

    res.json({
      totalComplaints,
      activeTechnicians,
      pendingComplaints,
      resolvedComplaints
    });
  } catch (error) {
    next(error);
  }
};
