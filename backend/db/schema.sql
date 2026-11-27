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

-- FR-04: districts for the shop address and district browse
CREATE TABLE IF NOT EXISTS districts (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  name_bn         VARCHAR(50) NOT NULL,
  name_en         VARCHAR(50) NOT NULL UNIQUE,
  division        VARCHAR(20) NOT NULL,          -- English key, e.g. Dhaka
  famous_products VARCHAR(255) NULL              -- filled later by admin
) DEFAULT CHARSET = utf8mb4;

-- FR-04: one shop per seller; slug is the shop link (site.com/<slug>)
CREATE TABLE IF NOT EXISTS sellers (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL UNIQUE,
  shop_name   VARCHAR(100) NOT NULL,
  slug        VARCHAR(60) NOT NULL UNIQUE,
  district_id INT NOT NULL,
  upazila     VARCHAR(50) NULL,
  bio         VARCHAR(500) NULL,                 -- short story
  photo       VARCHAR(255) NULL,                 -- e.g. /uploads/shops/abc.jpg
  verified    BOOLEAN NOT NULL DEFAULT FALSE,    -- set by admin in FR-05
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (district_id) REFERENCES districts(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-05: seller sends NID; admin approves or rejects.
-- One row per try, so a rejected seller can send again and we keep the history.
CREATE TABLE IF NOT EXISTS nid_verifications (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  seller_id   INT NOT NULL,
  nid_number  VARCHAR(17) NOT NULL,
  nid_file    VARCHAR(255) NOT NULL,             -- private file, e.g. nid/abc.jpg (admin only)
  status      ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  note        VARCHAR(255) NULL,                 -- why it was rejected
  reviewed_by INT NULL,                          -- admin user id
  reviewed_at DATETIME NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (reviewed_by) REFERENCES users(id)
) DEFAULT CHARSET = utf8mb4;
