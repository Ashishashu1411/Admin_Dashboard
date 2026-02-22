CREATE DATABASE IF NOT EXISTS gbu_service_db;
USE gbu_service_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(20) UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','vendor','technician','student','faculty','caretaker','warden') NOT NULL DEFAULT 'student',
  technician_type ENUM('general','plumber','carpenter','electrician','it_support') NOT NULL DEFAULT 'general',
  vendor_id INT NULL,
  rating DECIMAL(3,1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(80) DEFAULT 'general',
  priority ENUM('low','medium','high') DEFAULT 'medium',
  status ENUM('new','assigned','in_progress','completed','rejected') DEFAULT 'new',
  workflow_stage VARCHAR(50) NOT NULL DEFAULT 'caretaker_review',
  location_type ENUM('hostel','department') NOT NULL DEFAULT 'hostel',
  location_name VARCHAR(160) NOT NULL,
  media_type ENUM('none','image','video') NOT NULL DEFAULT 'none',
  media_url LONGTEXT NULL,
  caretaker_decision_at DATETIME NULL,
  warden_decision_at DATETIME NULL,
  assigned_technician_email VARCHAR(150) NULL,
  assigned_at DATETIME NULL,
  warden_instruction TEXT NULL,
  completion_proof_type ENUM('none','image','video') NOT NULL DEFAULT 'none',
  completion_proof_url LONGTEXT NULL,
  completion_proof_by VARCHAR(150) NULL,
  completion_proof_at DATETIME NULL,
  created_by_id INT NOT NULL,
  created_by_email VARCHAR(150) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (created_by_id)
);

CREATE TABLE IF NOT EXISTS location_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('hostel','department') NOT NULL,
  name VARCHAR(160) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_location_type_name (type, name)
);

CREATE TABLE IF NOT EXISTS assignments (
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

CREATE TABLE IF NOT EXISTS inventory (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 10,
  unit_price DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  user_email VARCHAR(150) NOT NULL,
  technician_email VARCHAR(150) NOT NULL,
  rating INT NOT NULL,
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (technician_email)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_email VARCHAR(150) NOT NULL UNIQUE,
  plan ENUM('starter','growth','enterprise') DEFAULT 'growth',
  monthly_fee DECIMAL(10,2) DEFAULT 499,
  renewal_date DATE NOT NULL,
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vendor_email VARCHAR(150) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending','paid') DEFAULT 'pending',
  due_date DATE NOT NULL,
  description VARCHAR(255) DEFAULT 'Monthly subscription billing',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_reset_otps (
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
