import { query } from "../config/db.js";

export const createFeedback = async (req, res, next) => {
  try {
    const { complaintId, technicianEmail, rating, comment = "" } = req.body;
    const result = await query(
      "INSERT INTO feedback (complaint_id, user_email, technician_email, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
      [complaintId, req.user.email, technicianEmail, rating, comment]
    );

    const avg = await query("SELECT AVG(rating) AS avgRating FROM feedback WHERE technician_email = ?", [technicianEmail]);
    await query("UPDATE users SET rating = ? WHERE email = ?", [Number(avg[0].avgRating || 0).toFixed(1), technicianEmail]);

    const rows = await query("SELECT * FROM feedback WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
};

export const getFeedback = async (req, res, next) => {
  try {
    const rows = req.user.role === "technician"
      ? await query("SELECT * FROM feedback WHERE technician_email = ? ORDER BY id DESC", [req.user.email])
      : await query("SELECT * FROM feedback ORDER BY id DESC");
    res.json(rows);
  } catch (error) {
    next(error);
  }
};
