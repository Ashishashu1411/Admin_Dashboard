import InventoryItem from "../models/InventoryItem.js";

export const createInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.create(req.body);
    res.status(201).json(item);
  } catch (error) {
    next(error);
  }
};

export const getInventoryItems = async (_req, res, next) => {
  try {
    const items = await InventoryItem.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (error) {
    next(error);
  }
};

export const updateInventoryItem = async (req, res, next) => {
  try {
    const item = await InventoryItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    res.json(item);
  } catch (error) {
    next(error);
  }
};

export const lowStockAlerts = async (_req, res, next) => {
  try {
    const lowStock = await InventoryItem.find({ $expr: { $lte: ["$quantity", "$minStock"] } });
    res.json(lowStock);
  } catch (error) {
    next(error);
  }
};
