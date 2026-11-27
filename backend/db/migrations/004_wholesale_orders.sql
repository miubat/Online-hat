-- FR-28: an order item can be wholesale (e.g. 5 mon). stock_qty is how much it took
-- from stock in the retail unit (5 mon = 200 kg), so a cancel puts back the right amount.
ALTER TABLE order_items
  ADD COLUMN kind      ENUM('retail','wholesale') NOT NULL DEFAULT 'retail' AFTER product_id,
  ADD COLUMN stock_qty DECIMAL(10,2) NULL AFTER qty;

UPDATE order_items SET stock_qty = qty WHERE stock_qty IS NULL;
