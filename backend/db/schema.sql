-- Kheto database schema (grows one FR at a time)

-- FR-01: users log in with phone + OTP
CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  phone      VARCHAR(15) NOT NULL UNIQUE,          -- e.g. 01712345678
  name       VARCHAR(100) NULL,
  role       ENUM('buyer','seller','admin') NULL,   -- NULL until chosen (FR-03)
  language   ENUM('bn','en') NOT NULL DEFAULT 'bn', -- Bangla first
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARSET = utf8mb4;

-- FR-01: one-time codes (only the hash is stored)
CREATE TABLE IF NOT EXISTS otp_codes (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  phone      VARCHAR(15) NOT NULL,
  code_hash  CHAR(64) NOT NULL,
  attempts   INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_phone (phone)
) DEFAULT CHARSET = utf8mb4;

-- FR-03: role stays NULL until the user picks buyer or seller
-- (MODIFY is safe to run again; it updates databases made before FR-03)
ALTER TABLE users MODIFY role ENUM('buyer','seller','admin') NULL DEFAULT NULL;
