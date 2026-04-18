CREATE DATABASE IF NOT EXISTS bharlab;
USE bharlab;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(20) NOT NULL,
  aadhaar_number VARCHAR(12) NOT NULL,
  worker_category VARCHAR(80) NOT NULL,
  profile_image_path VARCHAR(255) NOT NULL,
  document_image_path VARCHAR(255) NOT NULL,
  user_type ENUM('worker', 'employer') NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
