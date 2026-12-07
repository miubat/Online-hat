-- Seller type: retail only, wholesale only, or both. Old shops keep selling both.
ALTER TABLE sellers ADD COLUMN sell_type ENUM('retail','wholesale','both') NOT NULL DEFAULT 'both';
