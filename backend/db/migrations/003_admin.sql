-- FR-23: admin can suspend users and feature products
ALTER TABLE users
  ADD COLUMN suspended_at   DATETIME NULL,       -- NULL = active
  ADD COLUMN suspend_reason VARCHAR(255) NULL;

ALTER TABLE products
  ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE; -- shown on the home page
