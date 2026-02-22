import jwt from "jsonwebtoken";
import { query } from "../config/db.js";

export const protect = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;
    if (!token) {
      const error = new Error("Unauthorized");
      error.status = 401;
      throw error;
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const users = await query("SELECT id, name, email, phone, role, vendor_id, rating FROM users WHERE id = ?", [payload.id]);
    if (!users.length) {
      const error = new Error("Invalid token user");
      error.status = 401;
      throw error;
    }

    req.user = users[0];
    next();
  } catch (error) {
    next(error);
  }
};
