import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["admin", "vendor", "technician", "user"],
      default: "user"
    },
    vendorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    rating: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
