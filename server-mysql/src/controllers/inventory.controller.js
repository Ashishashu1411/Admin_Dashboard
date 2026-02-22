import { query } from "../config/db.js";

export const createInventoryItem = async (req, res, next) => {
  try {
    const { name, quantity, minStock, unitPrice = 0 } = req.body;
    const result = await query(
      "INSERT INTO inventory (name, quantity, min_stock, unit_price) VALUES (?, ?, ?, ?)",
      [name, quantity, minStock, unitPrice]
    );
    const rows = await query("SELECT * FROM inventory WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const getInventory = async (_req, res, next) => {
  try {
    const rows = await query("SELECT * FROM inventory ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const updateInventory = async (req, res, next) => {
  try {
    const { quantity, minStock, unitPrice } = req.body;
    await query(
      "UPDATE inventory SET quantity = COALESCE(?, quantity), min_stock = COALESCE(?, min_stock), unit_price = COALESCE(?, unit_price) WHERE id = ?",
      [quantity ?? null, minStock ?? null, unitPrice ?? null, req.params.id]
    );
    const rows = await query("SELECT * FROM inventory WHERE id = ?", [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const lowStock = async (_req, res, next) => {
  try {
    const rows = await query("SELECT * FROM inventory WHERE quantity <= min_stock ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};
