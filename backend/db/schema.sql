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

-- FR-06: product categories, two levels (e.g. Sweeteners -> Gur)
CREATE TABLE IF NOT EXISTS categories (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name_bn   VARCHAR(50) NOT NULL,
  name_en   VARCHAR(50) NOT NULL UNIQUE,
  parent_id INT NULL,                            -- NULL = top level
  FOREIGN KEY (parent_id) REFERENCES categories(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-06/07: a product with retail price and optional wholesale price
CREATE TABLE IF NOT EXISTS products (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  seller_id         INT NOT NULL,
  category_id       INT NOT NULL,
  title             VARCHAR(150) NOT NULL,
  description       VARCHAR(2000) NULL,
  retail_price      DECIMAL(10,2) NOT NULL,      -- taka per retail_unit
  retail_unit       VARCHAR(10) NOT NULL,        -- kg, piece, litre, dozen
  wholesale_price   DECIMAL(10,2) NULL,          -- taka per wholesale_unit (NULL = retail only)
  wholesale_unit    VARCHAR(10) NULL,            -- mon, kg
  min_wholesale_qty DECIMAL(10,2) NULL,          -- in wholesale_unit
  stock             DECIMAL(10,2) NOT NULL,      -- in retail_unit
  status            ENUM('active','hidden') NOT NULL DEFAULT 'active',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-06: product photos (1 to 5 per product); the first one is the cover
CREATE TABLE IF NOT EXISTS product_images (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  url        VARCHAR(255) NOT NULL,              -- e.g. /uploads/products/abc.jpg
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-15/16: one order per seller (a cart with 2 sellers makes 2 orders)
CREATE TABLE IF NOT EXISTS orders (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id         INT NOT NULL,
  seller_id        INT NOT NULL,
  type             ENUM('retail','wholesale') NOT NULL DEFAULT 'retail',
  subtotal         DECIMAL(12,2) NOT NULL,       -- items only
  delivery_fee     DECIMAL(10,2) NOT NULL,
  total            DECIMAL(12,2) NOT NULL,       -- subtotal + delivery_fee
  commission       DECIMAL(10,2) NOT NULL DEFAULT 0, -- free during the pilot
  payment_method   ENUM('cod','bkash','nagad') NOT NULL, -- only cod in Version 1
  payment_status   ENUM('unpaid','paid') NOT NULL DEFAULT 'unpaid',
  status           ENUM('pending','confirmed','shipped','delivered','cancelled') NOT NULL DEFAULT 'pending',
  ship_name        VARCHAR(100) NOT NULL,
  ship_phone       VARCHAR(15) NOT NULL,
  ship_district_id INT NOT NULL,
  ship_upazila     VARCHAR(50) NULL,
  ship_address     VARCHAR(255) NOT NULL,        -- house, road, village
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_buyer (buyer_id),
  INDEX idx_seller_status (seller_id, status),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (ship_district_id) REFERENCES districts(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-15: items in an order. Title and price are copied, so later edits don't change old orders.
CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  product_id INT NOT NULL,
  title      VARCHAR(150) NOT NULL,
  qty        DECIMAL(10,2) NOT NULL,
  unit       VARCHAR(10) NOT NULL,
  price      DECIMAL(10,2) NOT NULL,             -- per unit, at order time
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-21: buyer rates each product of a delivered order (this also rates the seller)
CREATE TABLE IF NOT EXISTS reviews (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT NOT NULL,
  buyer_id   INT NOT NULL,
  seller_id  INT NOT NULL,
  product_id INT NOT NULL,
  rating     TINYINT NOT NULL,                   -- 1 to 5
  comment    VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_review_per_item (order_id, product_id),
  INDEX idx_seller (seller_id),
  INDEX idx_product (product_id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-27: bargaining (dordam) like a village haat.
-- Buyer offers, seller answers; at most 3 price moves (buyer, seller, buyer).
CREATE TABLE IF NOT EXISTS offers (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  product_id   INT NOT NULL,
  buyer_id     INT NOT NULL,
  seller_id    INT NOT NULL,
  kind         ENUM('retail','wholesale') NOT NULL,
  qty          DECIMAL(10,2) NOT NULL,
  unit         VARCHAR(10) NOT NULL,             -- kg, piece, mon...
  list_price   DECIMAL(10,2) NOT NULL,           -- seller's price when bargaining started
  last_price   DECIMAL(10,2) NOT NULL,           -- latest price said by either side
  agreed_price DECIMAL(10,2) NULL,               -- set when someone says yes
  moves        TINYINT NOT NULL DEFAULT 1,       -- price moves so far (max 3)
  turn         ENUM('buyer','seller') NULL,      -- who must answer now
  status       ENUM('open','accepted','rejected','expired','ordered') NOT NULL DEFAULT 'open',
  order_id     INT NULL,                         -- the order made from an agreed price
  expires_at   DATETIME NOT NULL,                -- answer (or order) before this
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_buyer (buyer_id, status),
  INDEX idx_seller (seller_id, status),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-27: every step of a bargain, to show the back-and-forth
CREATE TABLE IF NOT EXISTS offer_moves (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  offer_id   INT NOT NULL,
  side       ENUM('buyer','seller') NOT NULL,
  action     ENUM('offer','counter','accept','reject') NOT NULL,
  price      DECIMAL(10,2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (offer_id) REFERENCES offers(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-17: wanted board (RFQ). A buyer posts "I need 50 mon rice"; sellers send offers.
CREATE TABLE IF NOT EXISTS rfq_requests (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  buyer_id              INT NOT NULL,
  category_id           INT NOT NULL,
  title                 VARCHAR(150) NOT NULL,      -- e.g. "Miniket rice"
  qty                   DECIMAL(10,2) NOT NULL,
  unit                  VARCHAR(10) NOT NULL,       -- kg, mon, piece, litre, dozen
  preferred_district_id INT NULL,
  needed_by             DATE NULL,
  max_price             DECIMAL(10,2) NULL,         -- per unit, optional
  note                  VARCHAR(500) NULL,
  status                ENUM('open','closed','cancelled','expired') NOT NULL DEFAULT 'open',
  chosen_bid_id         INT NULL,
  expires_at            DATETIME NOT NULL,          -- needed_by, or 7 days
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_status (status, category_id),
  FOREIGN KEY (buyer_id) REFERENCES users(id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (preferred_district_id) REFERENCES districts(id)
) DEFAULT CHARSET = utf8mb4;

-- FR-17: one offer per seller per request (can be changed while the request is open)
CREATE TABLE IF NOT EXISTS rfq_bids (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  seller_id  INT NOT NULL,
  product_id INT NOT NULL,                          -- what the seller will send
  kind       ENUM('retail','wholesale') NOT NULL,   -- which price/unit of the product fits
  price      DECIMAL(10,2) NOT NULL,                -- per request unit
  note       VARCHAR(300) NULL,
  status     ENUM('active','chosen','not_chosen','withdrawn') NOT NULL DEFAULT 'active',
  offer_id   INT NULL,                              -- the agreed bargain made when chosen
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY one_bid_per_seller (request_id, seller_id),
  FOREIGN KEY (request_id) REFERENCES rfq_requests(id),
  FOREIGN KEY (seller_id) REFERENCES sellers(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) DEFAULT CHARSET = utf8mb4;
