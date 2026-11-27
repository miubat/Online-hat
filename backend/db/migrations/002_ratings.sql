-- FR-21: average rating kept on the shop and product, so lists and the
-- FR-13 rating filter don't need to count reviews every time
ALTER TABLE sellers
  ADD COLUMN rating_avg   DECIMAL(3,2) NULL,         -- NULL = no reviews yet
  ADD COLUMN rating_count INT NOT NULL DEFAULT 0;

ALTER TABLE products
  ADD COLUMN rating_avg   DECIMAL(3,2) NULL,
  ADD COLUMN rating_count INT NOT NULL DEFAULT 0;
