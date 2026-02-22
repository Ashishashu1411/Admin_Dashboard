import bcrypt from "bcryptjs";
import { query } from "../config/db.js";

let technicianTypeColumnEnsured = false;
const ensureTechnicianTypeColumn = async () => {
  if (technicianTypeColumnEnsured) return;
  await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS technician_type ENUM('general','plumber','carpenter','electrician','it_support') NOT NULL DEFAULT 'general'");
  technicianTypeColumnEnsured = true;
};

export const getOverview = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const technicians = await query("SELECT id, name, email, role, technician_type, rating FROM users WHERE role = 'technician' AND vendor_id = ?", [req.user.id]);
    const taskSummary = await query(
      "SELECT status AS _id, COUNT(*) AS count FROM assignments GROUP BY status"
    );
    const subscription = await query("SELECT * FROM subscriptions WHERE vendor_email = ? LIMIT 1", [req.user.email]);
    res.json({ technicians, taskSummary, subscription: subscription[0] || null });
  } catch (error) {
    next(error);
  }
};

export const addTechnician = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      const error = new Error("Name, email, phone and password are required");
      error.status = 400;
      throw error;
    }
    const hashed = await bcrypt.hash(password, 10);
    const exists = await query("SELECT id FROM users WHERE email = ? OR phone = ?", [email.toLowerCase(), phone]);
    if (exists.length) {
      const error = new Error("User already exists with this email/phone");
      error.status = 409;
      throw error;
    }
    const result = await query(
      "INSERT INTO users (name, email, phone, password, role, technician_type, vendor_id, rating) VALUES (?, ?, ?, ?, 'technician', 'general', ?, 0)",
      [name, email.toLowerCase(), phone, hashed, req.user.id]
    );
    const users = await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE id = ?", [result.insertId]);
    res.status(201).json(users[0]);
  } catch (error) {
    next(error);
  }
};
