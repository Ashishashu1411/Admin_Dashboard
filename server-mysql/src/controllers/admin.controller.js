import { query } from "../config/db.js";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const normalizeType = (value) => String(value || "").trim().toLowerCase();
const ALLOWED_TYPES = new Set(["hostel", "department"]);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const studentsDataPath = path.resolve(__dirname, "../data/students.json");
const normalizeRoll = (value) => String(value || "").trim().toUpperCase().replace(/\s+/g, "");

const readStudentsData = async () => {
  try {
    const raw = await fs.readFile(studentsDataPath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStudentsData = async (list) => {
  await fs.mkdir(path.dirname(studentsDataPath), { recursive: true });
  await fs.writeFile(studentsDataPath, JSON.stringify(list, null, 2), "utf8");
};

export const getLocationOptions = async (_req, res, next) => {
  try {
    const rows = await query("SELECT id, type, name FROM location_options ORDER BY type, name");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};

export const createLocationOption = async (req, res, next) => {
  try {
    const type = normalizeType(req.body?.type);
    const name = String(req.body?.name || "").trim();
    if (!ALLOWED_TYPES.has(type) || !name) {
      const error = new Error("Type and name are required");
      error.status = 400;
      throw error;
    }

    const existing = await query("SELECT id FROM location_options WHERE type = ? AND LOWER(name) = LOWER(?) LIMIT 1", [type, name]);
    if (existing.length) {
      const error = new Error("Option already exists");
      error.status = 409;
      throw error;
    }

    const result = await query("INSERT INTO location_options (type, name) VALUES (?, ?)", [type, name]);
    const rows = await query("SELECT id, type, name FROM location_options WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const updateLocationOption = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      const error = new Error("Invalid option id");
      error.status = 400;
      throw error;
    }

    const type = normalizeType(req.body?.type);
    const name = String(req.body?.name || "").trim();
    if (!ALLOWED_TYPES.has(type) || !name) {
      const error = new Error("Type and name are required");
      error.status = 400;
      throw error;
    }

    const existing = await query("SELECT id FROM location_options WHERE id = ? LIMIT 1", [id]);
    if (!existing.length) {
      const error = new Error("Option not found");
      error.status = 404;
      throw error;
    }

    await query("UPDATE location_options SET type = ?, name = ? WHERE id = ?", [type, name, id]);
    const rows = await query("SELECT id, type, name FROM location_options WHERE id = ?", [id]);
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const deleteLocationOption = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      const error = new Error("Invalid option id");
      error.status = 400;
      throw error;
    }

    await query("DELETE FROM location_options WHERE id = ?", [id]);
    res.json({ message: "Option deleted" });
  } catch (error) {
    next(error);
  }
};

export const listStudentsData = async (_req, res, next) => {
  try {
    const items = await readStudentsData();
    res.json(items);
  } catch (error) {
    next(error);
  }
};

export const addStudentData = async (req, res, next) => {
  try {
    const rollNumber = normalizeRoll(req.body?.rollNumber);
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").toLowerCase().trim();
    const phone = String(req.body?.phone || "").trim();
    if (!rollNumber || !name || !email) {
      const error = new Error("Roll number, name and email are required");
      error.status = 400;
      throw error;
    }
    const items = await readStudentsData();
    const exists = items.find((item) => normalizeRoll(item.rollNumber) === rollNumber);
    if (exists) {
      const error = new Error("Roll number already exists");
      error.status = 409;
      throw error;
    }
    const created = { rollNumber, name, email, phone };
    items.push(created);
    await writeStudentsData(items);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
};

export const updateStudentData = async (req, res, next) => {
  try {
    const rollNumber = normalizeRoll(req.params.rollNumber);
    const items = await readStudentsData();
    const idx = items.findIndex((item) => normalizeRoll(item.rollNumber) === rollNumber);
    if (idx === -1) {
      const error = new Error("Student data not found");
      error.status = 404;
      throw error;
    }
    const nextRoll = normalizeRoll(req.body?.rollNumber || rollNumber);
    const name = String(req.body?.name ?? items[idx].name).trim();
    const email = String(req.body?.email ?? items[idx].email).toLowerCase().trim();
    const phone = String(req.body?.phone ?? items[idx].phone ?? "").trim();
    if (!nextRoll || !name || !email) {
      const error = new Error("Roll number, name and email are required");
      error.status = 400;
      throw error;
    }
    const duplicate = items.find((item, i) => i !== idx && normalizeRoll(item.rollNumber) === nextRoll);
    if (duplicate) {
      const error = new Error("Another student already uses this roll number");
      error.status = 409;
      throw error;
    }
    items[idx] = { rollNumber: nextRoll, name, email, phone };
    await writeStudentsData(items);
    res.json(items[idx]);
  } catch (error) {
    next(error);
  }
};

export const deleteStudentData = async (req, res, next) => {
  try {
    const rollNumber = normalizeRoll(req.params.rollNumber);
    const items = await readStudentsData();
    const filtered = items.filter((item) => normalizeRoll(item.rollNumber) !== rollNumber);
    await writeStudentsData(filtered);
    res.json({ message: "Student data removed" });
  } catch (error) {
    next(error);
  }
};

export const adminDeleteUser = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      const error = new Error("Invalid user id");
      error.status = 400;
      throw error;
    }
    const rows = await query("SELECT id, email, role FROM users WHERE id = ? LIMIT 1", [userId]);
    if (!rows.length) {
      const error = new Error("User not found");
      error.status = 404;
      throw error;
    }
    const user = rows[0];
    await query("DELETE FROM feedback WHERE user_email = ? OR technician_email = ?", [user.email, user.email]);
    await query("DELETE FROM assignments WHERE technician_email = ?", [user.email]);
    await query("DELETE FROM complaints WHERE created_by_id = ?", [user.id]);
    await query("DELETE FROM users WHERE id = ?", [user.id]);
    res.json({ message: "User removed" });
  } catch (error) {
    next(error);
  }
};
