-- FR-19: seller confirms, ships (with courier tracking), delivers or cancels an order
ALTER TABLE orders
  ADD COLUMN courier         VARCHAR(50)  NULL AFTER status,   -- e.g. Pathao, Steadfast
  ADD COLUMN tracking_number VARCHAR(100) NULL AFTER courier,
  ADD COLUMN cancelled_by    ENUM('buyer','seller') NULL AFTER tracking_number,
  ADD COLUMN cancel_reason   VARCHAR(255) NULL AFTER cancelled_by,
  ADD COLUMN confirmed_at    DATETIME NULL AFTER cancel_reason,
  ADD COLUMN shipped_at      DATETIME NULL AFTER confirmed_at,
  ADD COLUMN delivered_at    DATETIME NULL AFTER shipped_at,
  ADD COLUMN cancelled_at    DATETIME NULL AFTER delivered_at;
