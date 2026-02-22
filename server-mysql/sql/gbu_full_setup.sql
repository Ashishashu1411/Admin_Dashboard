-- One-click setup for phpMyAdmin
-- Import this file directly in phpMyAdmin SQL tab

CREATE DATABASE IF NOT EXISTS gbu_service_db;
USE gbu_service_db;

DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS password_reset_otps;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(20) UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','vendor','technician','user') NOT NULL DEFAULT 'user',
  vendor_id INT NULL,
  rating DECIMAL(3,1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(80) DEFAULT 'general',
  priority ENUM('low','medium','high') DEFAULT 'medium',
  status ENUM('new','assigned','in_progress','completed','rejected') DEFAULT 'new',
  created_by_id INT NOT NULL,
  created_by_email VARCHAR(150) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (created_by_id)
);

CREATE TABLE assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  technician_email VARCHAR(150) NOT NULL,
  status ENUM('new','in_progress','completed') DEFAULT 'new',
  service_proof TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX (complaint_id),
  INDEX (technician_email)
);

CREATE TABLE inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 10,
  unit_price DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  user_email VARCHAR(150) NOT NULL,
  technician_email VARCHAR(150) NOT NULL,
  rating INT NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (technician_email)
);

CREATE TABLE subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_email VARCHAR(150) NOT NULL UNIQUE,
  plan ENUM('starter','growth','enterprise') DEFAULT 'growth',
  monthly_fee DECIMAL(10,2) DEFAULT 499,
  renewal_date DATE NOT NULL,
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_email VARCHAR(150) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending','paid') DEFAULT 'pending',
  due_date DATE NOT NULL,
  description VARCHAR(255) DEFAULT 'Monthly subscription billing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE password_reset_otps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  is_used TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  INDEX (email),
  INDEX (phone)
);

-- Password hash corresponds to Password123! (bcrypt)
INSERT INTO users (name, email, phone, password, role, rating) VALUES
('GBU Admin', 'admin@gbu.ac.in', '9999990001', '$2a$10$QjJ4UZJ0/Fx8dA6PdY2u3.Oj8GQtxS2fUq2ghuN4Qk1U4UeYH3x2K', 'admin', 0),
('GBU Vendor', 'vendor@gbu.ac.in', '9999990002', '$2a$10$QjJ4UZJ0/Fx8dA6PdY2u3.Oj8GQtxS2fUq2ghuN4Qk1U4UeYH3x2K', 'vendor', 0),
('GBU Tech', 'tech@gbu.ac.in', '9999990003', '$2a$10$QjJ4UZJ0/Fx8dA6PdY2u3.Oj8GQtxS2fUq2ghuN4Qk1U4UeYH3x2K', 'technician', 4.6),
('GBU Student', 'user@gbu.ac.in', '9999990004', '$2a$10$QjJ4UZJ0/Fx8dA6PdY2u3.Oj8GQtxS2fUq2ghuN4Qk1U4UeYH3x2K', 'user', 0);

UPDATE users
SET vendor_id = (SELECT id FROM (SELECT id FROM users WHERE email = 'vendor@gbu.ac.in') AS t)
WHERE email = 'tech@gbu.ac.in';

INSERT INTO complaints (title, description, category, priority, status, created_by_id, created_by_email)
VALUES (
  'AC not cooling',
  'Lecture hall AC failed during class hours',
  'electrical',
  'high',
  'assigned',
  (SELECT id FROM users WHERE email = 'user@gbu.ac.in'),
  'user@gbu.ac.in'
);

INSERT INTO assignments (complaint_id, title, technician_email, status, service_proof)
VALUES (1, 'AC not cooling', 'tech@gbu.ac.in', 'in_progress', '');

INSERT INTO inventory (name, quantity, min_stock, unit_price)
VALUES
('AC Capacitor', 7, 10, 30),
('LED Panel', 20, 8, 12),
('Network Switch', 4, 6, 120);

INSERT INTO subscriptions (vendor_email, plan, monthly_fee, renewal_date, active)
VALUES ('vendor@gbu.ac.in', 'growth', 499, DATE_ADD(CURDATE(), INTERVAL 30 DAY), 1);

INSERT INTO invoices (vendor_email, amount, status, due_date, description)
VALUES ('vendor@gbu.ac.in', 499, 'pending', DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Monthly subscription billing');

INSERT INTO feedback (complaint_id, user_email, technician_email, rating, comment)
VALUES (1, 'user@gbu.ac.in', 'tech@gbu.ac.in', 5, 'Resolved quickly and professionally');
