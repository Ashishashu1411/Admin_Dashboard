import bcrypt from "bcryptjs";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { query } from "../config/db.js";
import { signToken } from "../utils/token.js";
import { ALLOWED_REGISTER_ROLES, normalizeRole } from "../utils/roles.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\d{10}$/;
const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;
const ALLOWED_TECHNICIAN_TYPES = new Set(["general", "plumber", "carpenter", "electrician", "it_support"]);

let technicianTypeColumnEnsured = false;
const ensureTechnicianTypeColumn = async () => {
  if (technicianTypeColumnEnsured) return;
  await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS technician_type ENUM('general','plumber','carpenter','electrician','it_support') NOT NULL DEFAULT 'general'");
  technicianTypeColumnEnsured = true;
};

const normalizeTechnicianType = (value) => {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "general";
  if (raw === "it support" || raw === "it-support" || raw === "it") return "it_support";
  return raw;
};

let profileColumnEnsured = false;
const ensureProfileColumn = async () => {
  if (profileColumnEnsured) return;
  await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_picture LONGTEXT NULL");
  await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_number VARCHAR(60) NULL");
  await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_number_locked TINYINT(1) NOT NULL DEFAULT 0");
  await query("CREATE UNIQUE INDEX IF NOT EXISTS uniq_users_roll_number ON users (roll_number)");
  profileColumnEnsured = true;
};

const generateOtp = () => String(Math.floor(100000 + Math.random() * 900000));
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const studentDataPath = path.resolve(__dirname, "../data/students.json");
const normalizeRollNumber = (value) => String(value || "").trim().toUpperCase().replace(/\s+/g, "");

const readStudentsMaster = async () => {
  try {
    const raw = await fs.readFile(studentDataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password, role } = req.body;
    if (!name || !email || !phone || !password || !role) {
      const error = new Error("All fields are required");
      error.status = 400;
      throw error;
    }

    if (!emailRegex.test(email)) {
      const error = new Error("Invalid email format");
      error.status = 400;
      throw error;
    }

    if (!phoneRegex.test(String(phone))) {
      const error = new Error("Phone must be 10 digits");
      error.status = 400;
      throw error;
    }

    if (!passwordRegex.test(password)) {
      const error = new Error("Password must be 8+ chars with upper, lower, number");
      error.status = 400;
      throw error;
    }

    const normalizedRole = normalizeRole(role);
    if (!ALLOWED_REGISTER_ROLES.includes(normalizedRole)) {
      const error = new Error("Invalid role selected");
      error.status = 400;
      throw error;
    }

    const exists = await query("SELECT id FROM users WHERE email = ? OR phone = ?", [email.toLowerCase(), phone]);
    if (exists.length) {
      const error = new Error("User already exists with this email/phone");
      error.status = 409;
      throw error;
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = await query(
      "INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)",
      [name, email.toLowerCase(), phone, hashed, normalizedRole]
    );

    const token = signToken({ id: result.insertId, role: normalizedRole });
    res.status(201).json({
      token,
      user: { id: result.insertId, name, email: email.toLowerCase(), phone, role: normalizedRole }
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const { email, password } = req.body;
    const users = await query("SELECT * FROM users WHERE email = ?", [email.toLowerCase()]);
    if (!users.length) {
      const error = new Error("Invalid credentials");
      error.status = 401;
      throw error;
    }

    const user = users[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      const error = new Error("Invalid credentials");
      error.status = 401;
      throw error;
    }

    const token = signToken({ id: user.id, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        technicianType: user.technician_type || "general",
        vendorId: user.vendor_id,
        rating: user.rating
      }
    });
  } catch (error) {
    next(error);
  }
};

export const me = async (req, res) => {
  res.json({ user: req.user });
};

export const getProfile = async (req, res, next) => {
  try {
    await ensureProfileColumn();
    const rows = await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating, profile_picture, roll_number, roll_number_locked FROM users WHERE id = ? LIMIT 1", [req.user.id]);
    if (!rows.length) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }
    const profile = rows[0];
    res.json({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      rollNumber: profile.roll_number || "",
      rollNumberLocked: Boolean(profile.roll_number_locked),
      role: profile.role,
      technicianType: profile.technician_type || "general",
      vendorId: profile.vendor_id,
      rating: profile.rating,
      profilePicture: profile.profile_picture || ""
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    await ensureProfileColumn();
    const rows = await query("SELECT * FROM users WHERE id = ? LIMIT 1", [req.user.id]);
    if (!rows.length) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }

    const existing = rows[0];
    const name = String(req.body?.name ?? existing.name).trim();
    const email = String(req.body?.email ?? existing.email).toLowerCase().trim();
    const phone = String(req.body?.phone ?? existing.phone).trim();
    const profilePicture = String(req.body?.profilePicture ?? existing.profile_picture ?? "").trim();
    const inputRoll = normalizeRollNumber(req.body?.rollNumber ?? existing.roll_number ?? "");
    let rollNumber = String(existing.roll_number || "");
    let rollNumberLocked = Number(existing.roll_number_locked || 0);
    const currentPassword = String(req.body?.currentPassword || "");
    const newPassword = String(req.body?.newPassword || "");

    if (!name || !email || !phone) {
      const error = new Error("Name, email and phone are required");
      error.status = 400;
      throw error;
    }
    if (!emailRegex.test(email)) {
      const error = new Error("Invalid email format");
      error.status = 400;
      throw error;
    }
    if (!phoneRegex.test(phone)) {
      const error = new Error("Phone must be 10 digits");
      error.status = 400;
      throw error;
    }
    if (profilePicture.length > 8_500_000) {
      const error = new Error("Profile picture is too large");
      error.status = 400;
      throw error;
    }

    const role = String(existing.role || "").toLowerCase();
    let finalName = name;
    let finalEmail = email;
    if (["student", "user", "faculty"].includes(role) && inputRoll) {
      if (rollNumberLocked && inputRoll !== String(existing.roll_number || "")) {
        const error = new Error("Roll number can only be set once");
        error.status = 403;
        throw error;
      }
      const registry = await readStudentsMaster();
      const found = registry.find((entry) => normalizeRollNumber(entry.rollNumber) === inputRoll);
      if (!found) {
        const error = new Error("Roll number not found in student master data");
        error.status = 404;
        throw error;
      }
      finalName = String(found.name || "").trim();
      finalEmail = String(found.email || "").toLowerCase().trim();
      if (!finalName || !finalEmail) {
        const error = new Error("Student master data is incomplete for this roll number");
        error.status = 400;
        throw error;
      }
      rollNumber = inputRoll;
      rollNumberLocked = 1;
    } else if (inputRoll) {
      rollNumber = inputRoll;
    }

    const duplicate = await query("SELECT id FROM users WHERE (email = ? OR phone = ?) AND id <> ? LIMIT 1", [finalEmail, phone, req.user.id]);
    if (duplicate.length) {
      const error = new Error("Another user already uses this email or phone");
      error.status = 409;
      throw error;
    }
    if (rollNumber) {
      const rollDuplicate = await query("SELECT id FROM users WHERE roll_number = ? AND id <> ? LIMIT 1", [rollNumber, req.user.id]);
      if (rollDuplicate.length) {
        const error = new Error("Roll number already linked with another account");
        error.status = 409;
        throw error;
      }
    }

    if (newPassword) {
      if (!currentPassword) {
        const error = new Error("Current password is required to set new password");
        error.status = 400;
        throw error;
      }
      const valid = await bcrypt.compare(currentPassword, existing.password);
      if (!valid) {
        const error = new Error("Current password is incorrect");
        error.status = 401;
        throw error;
      }
      if (!passwordRegex.test(newPassword)) {
        const error = new Error("Password must be 8+ chars with upper, lower, number");
        error.status = 400;
        throw error;
      }
      const hashed = await bcrypt.hash(newPassword, 10);
      await query(
        "UPDATE users SET name = ?, email = ?, phone = ?, profile_picture = ?, roll_number = ?, roll_number_locked = ?, password = ? WHERE id = ?",
        [finalName, finalEmail, phone, profilePicture || null, rollNumber || null, rollNumberLocked, hashed, req.user.id]
      );
    } else {
      await query(
        "UPDATE users SET name = ?, email = ?, phone = ?, profile_picture = ?, roll_number = ?, roll_number_locked = ? WHERE id = ?",
        [finalName, finalEmail, phone, profilePicture || null, rollNumber || null, rollNumberLocked, req.user.id]
      );
    }

    if (finalEmail !== String(existing.email || "").toLowerCase()) {
      await query("UPDATE complaints SET created_by_email = ? WHERE created_by_id = ?", [finalEmail, req.user.id]);
      await query("UPDATE feedback SET user_email = ? WHERE user_email = ?", [finalEmail, existing.email]);
      if (existing.role === "technician") {
        await query("UPDATE assignments SET technician_email = ? WHERE technician_email = ?", [finalEmail, existing.email]);
        await query("UPDATE complaints SET assigned_technician_email = ? WHERE assigned_technician_email = ?", [finalEmail, existing.email]);
        await query("UPDATE feedback SET technician_email = ? WHERE technician_email = ?", [finalEmail, existing.email]);
      }
      if (existing.role === "vendor") {
        await query("UPDATE subscriptions SET vendor_email = ? WHERE vendor_email = ?", [finalEmail, existing.email]);
        await query("UPDATE invoices SET vendor_email = ? WHERE vendor_email = ?", [finalEmail, existing.email]);
      }
    }

    const updated = await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating, profile_picture, roll_number, roll_number_locked FROM users WHERE id = ? LIMIT 1", [req.user.id]);
    const profile = updated[0];
    res.json({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      rollNumber: profile.roll_number || "",
      rollNumberLocked: Boolean(profile.roll_number_locked),
      role: profile.role,
      technicianType: profile.technician_type || "general",
      vendorId: profile.vendor_id,
      rating: profile.rating,
      profilePicture: profile.profile_picture || ""
    });
  } catch (error) {
    next(error);
  }
};

export const listUsers = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const roleFilter = req.query.role;
    let users = [];
    if (req.user.role === "vendor") {
      if (roleFilter === "technician") {
        users = await query(
          "SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE role = 'technician' AND vendor_id = ? ORDER BY id DESC",
          [req.user.id]
        );
      } else {
        users = await query(
          "SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE vendor_id = ? ORDER BY id DESC",
          [req.user.id]
        );
      }
    } else {
      users = roleFilter
        ? await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE role = ? ORDER BY id DESC", [roleFilter])
        : await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users ORDER BY id DESC");
    }
    res.json(users);
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const targetUserId = Number(req.params.id);
    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      const error = new Error("Invalid user id");
      error.status = 400;
      throw error;
    }

    const normalizedRole = normalizeRole(req.body?.role);
    if (!ALLOWED_REGISTER_ROLES.includes(normalizedRole)) {
      const error = new Error("Invalid role selected");
      error.status = 400;
      throw error;
    }

    const users = await query("SELECT id, role FROM users WHERE id = ? LIMIT 1", [targetUserId]);
    if (!users.length) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }

    if (users[0].role === "vendor" && normalizedRole !== "vendor") {
      await query("UPDATE users SET vendor_id = NULL WHERE vendor_id = ?", [targetUserId]);
    }

    await query("UPDATE users SET role = ? WHERE id = ?", [normalizedRole, targetUserId]);
    if (normalizedRole !== "technician") {
      await query("UPDATE users SET vendor_id = NULL WHERE id = ?", [targetUserId]);
    }

    const updated = await query("SELECT id, name, email, phone, role, vendor_id, rating FROM users WHERE id = ? LIMIT 1", [targetUserId]);
    res.json(updated[0]);
  } catch (error) {
    next(error);
  }
};

export const requestResetOtp = async (req, res, next) => {
  try {
    const { email, phone } = req.body;
    if (!email || !phone) {
      const error = new Error("Email and phone are required");
      error.status = 400;
      throw error;
    }

    const users = await query("SELECT id, email, phone FROM users WHERE email = ? AND phone = ? LIMIT 1", [String(email).toLowerCase(), String(phone)]);
    if (!users.length) {
      const error = new Error("No user found with this email and phone");
      error.status = 404;
      throw error;
    }

    const user = users[0];
    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const ttlMinutes = 10;

    await query("UPDATE password_reset_otps SET is_used = 1 WHERE user_id = ? AND is_used = 0", [user.id]);
    await query(
      "INSERT INTO password_reset_otps (user_id, email, phone, otp_hash, expires_at, is_used) VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0)",
      [user.id, user.email, user.phone, otpHash, ttlMinutes]
    );

    console.log(`[OTP DELIVERY] email=${user.email} phone=${user.phone} otp=${otp}`);

    res.json({
      message: "OTP sent to your email and phone",
      otpSentTo: { email: user.email, phone: user.phone },
      otpPreview: process.env.NODE_ENV === "production" ? undefined : otp
    });
  } catch (error) {
    next(error);
  }
};

export const verifyResetOtp = async (req, res, next) => {
  try {
    const { email, phone, otp } = req.body;
    if (!email || !phone || !otp) {
      const error = new Error("Email, phone and OTP are required");
      error.status = 400;
      throw error;
    }

    const rows = await query(
      "SELECT * FROM password_reset_otps WHERE email = ? AND phone = ? AND is_used = 0 ORDER BY id DESC LIMIT 1",
      [String(email).toLowerCase(), String(phone)]
    );

    if (!rows.length) {
      const error = new Error("OTP not found. Please request again.");
      error.status = 404;
      throw error;
    }

    const record = rows[0];
    if (new Date(record.expires_at) < new Date()) {
      const error = new Error("OTP expired");
      error.status = 400;
      throw error;
    }

    const ok = await bcrypt.compare(String(otp), record.otp_hash);
    if (!ok) {
      const error = new Error("Invalid OTP");
      error.status = 400;
      throw error;
    }

    res.json({ message: "OTP verified successfully" });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, phone, otp, newPassword } = req.body;
    if (!email || !phone || !otp || !newPassword) {
      const error = new Error("Email, phone, OTP and new password are required");
      error.status = 400;
      throw error;
    }

    if (!passwordRegex.test(newPassword)) {
      const error = new Error("Password must be 8+ chars with upper, lower, number");
      error.status = 400;
      throw error;
    }

    const rows = await query(
      "SELECT * FROM password_reset_otps WHERE email = ? AND phone = ? AND is_used = 0 ORDER BY id DESC LIMIT 1",
      [String(email).toLowerCase(), String(phone)]
    );

    if (!rows.length) {
      const error = new Error("OTP not found. Please request again.");
      error.status = 404;
      throw error;
    }

    const record = rows[0];
    if (new Date(record.expires_at) < new Date()) {
      const error = new Error("OTP expired");
      error.status = 400;
      throw error;
    }

    const ok = await bcrypt.compare(String(otp), record.otp_hash);
    if (!ok) {
      const error = new Error("Invalid OTP");
      error.status = 400;
      throw error;
    }

    const hashed = await bcrypt.hash(newPassword, 10);
    await query("UPDATE users SET password = ? WHERE email = ? AND phone = ?", [hashed, String(email).toLowerCase(), String(phone)]);
    await query("UPDATE password_reset_otps SET is_used = 1 WHERE id = ?", [record.id]);

    res.json({ message: "Password reset successful. Please login." });
  } catch (error) {
    next(error);
  }
};

export const createTechnician = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const { name, email, phone, password, rating = 0 } = req.body;
    if (!name || !email || !phone) {
      const error = new Error("Name, email and phone are required");
      error.status = 400;
      throw error;
    }

    if (!emailRegex.test(email)) {
      const error = new Error("Invalid email format");
      error.status = 400;
      throw error;
    }

    if (!phoneRegex.test(String(phone))) {
      const error = new Error("Phone must be 10 digits");
      error.status = 400;
      throw error;
    }

    const rawPassword = String(password || process.env.DEFAULT_TECHNICIAN_PASSWORD || "Password123!");
    if (!passwordRegex.test(rawPassword)) {
      const error = new Error("Default technician password is invalid. Set DEFAULT_TECHNICIAN_PASSWORD in .env");
      error.status = 500;
      throw error;
    }

    const parsedRating = Number(rating);
    if (Number.isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5) {
      const error = new Error("Rating must be between 0 and 5");
      error.status = 400;
      throw error;
    }
    const technicianType = normalizeTechnicianType(req.body?.technicianType || "general");
    if (!ALLOWED_TECHNICIAN_TYPES.has(technicianType)) {
      const error = new Error("Invalid technician type");
      error.status = 400;
      throw error;
    }

    const exists = await query("SELECT id FROM users WHERE email = ? OR phone = ?", [String(email).toLowerCase(), String(phone)]);
    if (exists.length) {
      const error = new Error("User already exists with this email/phone");
      error.status = 409;
      throw error;
    }

    const hashed = await bcrypt.hash(rawPassword, 10);
    const result = await query(
      "INSERT INTO users (name, email, phone, password, role, technician_type, rating) VALUES (?, ?, ?, ?, 'technician', ?, ?)",
      [String(name).trim(), String(email).toLowerCase().trim(), String(phone).trim(), hashed, technicianType, parsedRating.toFixed(1)]
    );
    const rows = await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE id = ? LIMIT 1", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const updateTechnician = async (req, res, next) => {
  try {
    await ensureTechnicianTypeColumn();
    const technicianId = Number(req.params.id);
    if (!Number.isInteger(technicianId) || technicianId <= 0) {
      const error = new Error("Invalid technician id");
      error.status = 400;
      throw error;
    }

    const rows = await query("SELECT * FROM users WHERE id = ? AND role = 'technician' LIMIT 1", [technicianId]);
    if (!rows.length) {
      const error = new Error("Technician not found");
      error.status = 404;
      throw error;
    }

    const technician = rows[0];
    const name = String(req.body?.name ?? technician.name).trim();
    const email = String(req.body?.email ?? technician.email).toLowerCase().trim();
    const phone = String(req.body?.phone ?? technician.phone).trim();
    const password = req.body?.password ? String(req.body.password) : "";
    const ratingRaw = req.body?.rating ?? technician.rating;
    const rating = Number(ratingRaw);
    const technicianType = normalizeTechnicianType(req.body?.technicianType ?? technician.technician_type ?? "general");

    if (!name || !email || !phone) {
      const error = new Error("Name, email and phone are required");
      error.status = 400;
      throw error;
    }
    if (!emailRegex.test(email)) {
      const error = new Error("Invalid email format");
      error.status = 400;
      throw error;
    }
    if (!phoneRegex.test(phone)) {
      const error = new Error("Phone must be 10 digits");
      error.status = 400;
      throw error;
    }
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      const error = new Error("Rating must be between 0 and 5");
      error.status = 400;
      throw error;
    }
    if (!ALLOWED_TECHNICIAN_TYPES.has(technicianType)) {
      const error = new Error("Invalid technician type");
      error.status = 400;
      throw error;
    }

    const duplicate = await query(
      "SELECT id FROM users WHERE (email = ? OR phone = ?) AND id <> ? LIMIT 1",
      [email, phone, technicianId]
    );
    if (duplicate.length) {
      const error = new Error("Another user already uses this email/phone");
      error.status = 409;
      throw error;
    }

    if (password) {
      if (!passwordRegex.test(password)) {
        const error = new Error("Password must be 8+ chars with upper, lower, number");
        error.status = 400;
        throw error;
      }
      const hashed = await bcrypt.hash(password, 10);
      await query("UPDATE users SET name = ?, email = ?, phone = ?, technician_type = ?, password = ?, rating = ? WHERE id = ?", [name, email, phone, technicianType, hashed, rating.toFixed(1), technicianId]);
    } else {
      await query("UPDATE users SET name = ?, email = ?, phone = ?, technician_type = ?, rating = ? WHERE id = ?", [name, email, phone, technicianType, rating.toFixed(1), technicianId]);
    }

    const updated = await query("SELECT id, name, email, phone, role, technician_type, vendor_id, rating FROM users WHERE id = ? LIMIT 1", [technicianId]);
    res.json(updated[0]);
  } catch (error) {
    next(error);
  }
};

export const deleteTechnician = async (req, res, next) => {
  try {
    const technicianId = Number(req.params.id);
    if (!Number.isInteger(technicianId) || technicianId <= 0) {
      const error = new Error("Invalid technician id");
      error.status = 400;
      throw error;
    }

    const rows = await query("SELECT id, email, role FROM users WHERE id = ? LIMIT 1", [technicianId]);
    if (!rows.length || rows[0].role !== "technician") {
      const error = new Error("Technician not found");
      error.status = 404;
      throw error;
    }

    const technicianEmail = rows[0].email;
    await query("DELETE FROM feedback WHERE technician_email = ?", [technicianEmail]);
    await query("DELETE FROM assignments WHERE technician_email = ?", [technicianEmail]);
    await query(
      "UPDATE complaints SET assigned_technician_email = NULL, assigned_at = NULL, workflow_stage = CASE WHEN status = 'completed' THEN workflow_stage ELSE 'caretaker_assignment' END, updated_at = NOW() WHERE LOWER(assigned_technician_email) = LOWER(?)",
      [technicianEmail]
    );
    await query("DELETE FROM users WHERE id = ?", [technicianId]);
    res.json({ message: "Technician removed" });
  } catch (error) {
    next(error);
  }
};

export const getStudentByRoll = async (req, res, next) => {
  try {
    const rollNumber = normalizeRollNumber(req.params.rollNumber);
    if (!rollNumber) {
      const error = new Error("Roll number is required");
      error.status = 400;
      throw error;
    }
    const registry = await readStudentsMaster();
    const found = registry.find((entry) => normalizeRollNumber(entry.rollNumber) === rollNumber);
    if (!found) {
      const error = new Error("Roll number not found");
      error.status = 404;
      throw error;
    }
    res.json({
      rollNumber,
      name: String(found.name || "").trim(),
      email: String(found.email || "").toLowerCase().trim(),
      phone: String(found.phone || "").trim()
    });
  } catch (error) {
    next(error);
  }
};
