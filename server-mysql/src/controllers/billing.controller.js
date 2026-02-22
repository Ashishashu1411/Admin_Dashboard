import { query } from "../config/db.js";

export const generateInvoice = async (req, res, next) => {
  try {
    const { vendorEmail } = req.body;
    const subs = await query("SELECT monthly_fee FROM subscriptions WHERE vendor_email = ? LIMIT 1", [vendorEmail]);
    const amount = subs.length ? Number(subs[0].monthly_fee) : 499;

    const result = await query(
      "INSERT INTO invoices (vendor_email, amount, status, due_date, description) VALUES (?, ?, 'pending', DATE_ADD(NOW(), INTERVAL 7 DAY), 'Monthly subscription billing')",
      [vendorEmail, amount]
    );

    const rows = await query("SELECT * FROM invoices WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const getInvoices = async (req, res, next) => {
  try {
    const rows = req.user.role === "vendor"
      ? await query("SELECT * FROM invoices WHERE vendor_email = ? ORDER BY id DESC", [req.user.email])
      : await query("SELECT * FROM invoices ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const updateInvoiceAmount = async (req, res, next) => {
  try {
    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      const error = new Error("Amount must be a valid non-negative number");
      error.status = 400;
      throw error;
    }

    await query("UPDATE invoices SET amount = ? WHERE id = ?", [amount, req.params.id]);
    const rows = await query("SELECT * FROM invoices WHERE id = ?", [req.params.id]);
    if (!rows.length) {
      const error = new Error("Invoice not found");
      error.status = 404;
      throw error;
    }

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};
