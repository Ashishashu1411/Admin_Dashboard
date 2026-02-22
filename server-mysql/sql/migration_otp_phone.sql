USE gbu_service_db;

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20) UNIQUE AFTER email;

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

UPDATE users SET phone = '9999990001' WHERE email = 'admin@gbu.ac.in' AND (phone IS NULL OR phone = '');
UPDATE users SET phone = '9999990002' WHERE email = 'vendor@gbu.ac.in' AND (phone IS NULL OR phone = '');
UPDATE users SET phone = '9999990003' WHERE email = 'tech@gbu.ac.in' AND (phone IS NULL OR phone = '');
UPDATE users SET phone = '9999990004' WHERE email = 'user@gbu.ac.in' AND (phone IS NULL OR phone = '');
