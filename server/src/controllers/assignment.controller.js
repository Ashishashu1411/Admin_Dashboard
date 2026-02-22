import Complaint from "../models/Complaint.js";
import TechnicianAssignment from "../models/TechnicianAssignment.js";
import { ApiError } from "../utils/apiError.js";

export const assignTechnician = async (req, res, next) => {
  try {
    const { complaintId, technicianId } = req.body;

    const complaint = await Complaint.findById(complaintId);
    if (!complaint) {
      throw new ApiError(404, "Complaint not found");
    }

    const assignment = await TechnicianAssignment.create({
      complaint: complaintId,
      technician: technicianId,
      assignedBy: req.user._id
    });

    complaint.assignedTechnician = technicianId;
    complaint.status = "assigned";
    await complaint.save();

    res.status(201).json(assignment);
  } catch (error) {
    next(error);
  }
};

export const getAssignments = async (req, res, next) => {
  try {
    const query = req.user.role === "technician" ? { technician: req.user._id } : {};

    const assignments = await TechnicianAssignment.find(query)
      .populate("complaint")
      .populate("technician", "name rating")
      .sort({ updatedAt: -1 });

    res.json(assignments);
  } catch (error) {
    next(error);
  }
};

export const updateAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, serviceProof } = req.body;

    const assignment = await TechnicianAssignment.findById(id).populate("complaint");
    if (!assignment) {
      throw new ApiError(404, "Assignment not found");
    }

    assignment.status = status || assignment.status;
    assignment.serviceProof = serviceProof || assignment.serviceProof;
    await assignment.save();

    if (assignment.complaint) {
      assignment.complaint.status = status === "completed" ? "completed" : "in_progress";
      await assignment.complaint.save();
    }

    res.json(assignment);
  } catch (error) {
    next(error);
  }
};
