USE gbu_service_db;

ALTER TABLE users
  MODIFY role ENUM('admin','vendor','technician','student','faculty','caretaker','warden') NOT NULL DEFAULT 'student';

UPDATE users
SET role = 'student'
WHERE role = 'user';

ALTER TABLE complaints
  ADD COLUMN location_type ENUM('hostel','department') NOT NULL DEFAULT 'hostel' AFTER status,
  ADD COLUMN location_name VARCHAR(160) NOT NULL DEFAULT 'Hostel A' AFTER location_type;

CREATE TABLE IF NOT EXISTS location_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type ENUM('hostel','department') NOT NULL,
  name VARCHAR(160) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_location_type_name (type, name)
);

INSERT IGNORE INTO location_options (type, name) VALUES
('hostel', 'Hostel A'),
('hostel', 'Hostel B'),
('hostel', 'Hostel C'),
('department', 'Computer Science'),
('department', 'Electrical'),
('department', 'Mechanical');
