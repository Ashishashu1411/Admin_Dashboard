import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    plan: { type: String, enum: ["starter", "growth", "enterprise"], default: "growth" },
    monthlyFee: { type: Number, default: 499 },
    active: { type: Boolean, default: true },
    renewalDate: { type: Date, required: true }
  },
  { timestamps: true }
);

const Subscription = mongoose.model("Subscription", subscriptionSchema);

export default Subscription;
