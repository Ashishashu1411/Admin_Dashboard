import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { query, pool } from "./db.js";

dotenv.config();

const seed = async () => {
  const password = await bcrypt.hash("Password123!", 10);

  await query("DELETE FROM feedback");
  await query("DELETE FROM assignments");
  await query("DELETE FROM complaints");
  await query("DELETE FROM location_options");
  await query("DELETE FROM invoices");
  await query("DELETE FROM subscriptions");
  await query("DELETE FROM inventory");
  await query("DELETE FROM password_reset_otps");
  await query("DELETE FROM users");

  await query("ALTER TABLE users AUTO_INCREMENT = 1");
  await query("ALTER TABLE complaints AUTO_INCREMENT = 1");
  await query("ALTER TABLE assignments AUTO_INCREMENT = 1");

  await query(
    "INSERT INTO users (name, email, phone, password, role, rating) VALUES (?, ?, ?, ?, 'admin', 0), (?, ?, ?, ?, 'vendor', 0), (?, ?, ?, ?, 'technician', 4.6), (?, ?, ?, ?, 'student', 0), (?, ?, ?, ?, 'faculty', 0), (?, ?, ?, ?, 'caretaker', 0), (?, ?, ?, ?, 'warden', 0)",
    [
      "GBU Admin", "admin@gbu.ac.in", "9999990001", password,
      "GBU Vendor", "vendor@gbu.ac.in", "9999990002", password,
      "GBU Tech", "tech@gbu.ac.in", "9999990003", password,
      "GBU Student", "student@gbu.ac.in", "9999990004", password,
      "GBU Faculty", "faculty@gbu.ac.in", "9999990005", password,
      "GBU Care Taker", "caretaker@gbu.ac.in", "9999990006", password,
      "GBU Warden", "warden@gbu.ac.in", "9999990007", password
    ]
  );

  const vendor = await query("SELECT id FROM users WHERE email = 'vendor@gbu.ac.in'");
  await query("UPDATE users SET vendor_id = ? WHERE email = 'tech@gbu.ac.in'", [vendor[0].id]);

  await query(
    "INSERT INTO location_options (type, name) VALUES ('hostel', 'Hostel A'), ('hostel', 'Hostel B'), ('hostel', 'Hostel C'), ('department', 'Computer Science'), ('department', 'Electrical'), ('department', 'Mechanical')"
  );

  await query(
    "INSERT INTO complaints (title, description, category, priority, status, location_type, location_name, created_by_id, created_by_email) VALUES ('AC not cooling', 'Lecture hall AC failed', 'electrical', 'high', 'assigned', 'department', 'Electrical', (SELECT id FROM users WHERE email='student@gbu.ac.in'), 'student@gbu.ac.in')"
  );

  await query(
    "INSERT INTO assignments (complaint_id, title, technician_email, status, service_proof) VALUES (1, 'AC not cooling', 'tech@gbu.ac.in', 'in_progress', '')"
  );

  await query(
    "INSERT INTO inventory (name, quantity, min_stock, unit_price) VALUES ('AC Capacitor', 7, 10, 30), ('LED Panel', 20, 8, 12)"
  );

  await query(
    "INSERT INTO subscriptions (vendor_email, plan, monthly_fee, renewal_date, active) VALUES ('vendor@gbu.ac.in', 'growth', 499, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 1)"
  );

  await query(
    "INSERT INTO invoices (vendor_email, amount, status, due_date, description) VALUES ('vendor@gbu.ac.in', 499, 'pending', DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Monthly subscription billing')"
  );

  await query(
    "INSERT INTO feedback (complaint_id, user_email, technician_email, rating, comment) VALUES (1, 'student@gbu.ac.in', 'tech@gbu.ac.in', 5, 'Resolved quickly and professionally')"
  );

  console.log("MySQL seed data inserted.");
  await pool.end();
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
