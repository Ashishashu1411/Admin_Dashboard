import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, default: "general" },
    status: {
      type: String,
      enum: ["new", "assigned", "in_progress", "completed", "rejected"],
      default: "new"
    },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    location: {
      building: { type: String, default: "Block A" },
      room: { type: String, default: "101" }
    }
  },
  { timestamps: true }
);

const Complaint = mongoose.model("Complaint", complaintSchema);

export default Complaint;
