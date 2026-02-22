import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    complaint: { type: mongoose.Schema.Types.ObjectId, ref: "Complaint", required: true },
    technician: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: {
      type: String,
      enum: ["new", "in_progress", "completed"],
      default: "new"
    },
    serviceProof: { type: String, default: "" }
  },
  { timestamps: true }
);

const TechnicianAssignment = mongoose.model("TechnicianAssignment", assignmentSchema);

export default TechnicianAssignment;
