import mongoose from "mongoose";

const inventoryItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    minStock: { type: Number, default: 10 },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    unitPrice: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const InventoryItem = mongoose.model("InventoryItem", inventoryItemSchema);

export default InventoryItem;
