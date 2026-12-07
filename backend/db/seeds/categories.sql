-- Starting product categories (safe to run again: INSERT IGNORE). Admin can add more (FR-23).
INSERT IGNORE INTO categories (name_en, name_bn) VALUES
('Sweeteners','মিষ্টি জাতীয়'),
('Rice & Grains','চাল ও শস্য'),
('Pulses','ডাল'),
('Fruits','ফল'),
('Vegetables','সবজি'),
('Spices','মসলা'),
('Oils','তেল'),
('Dairy','দুগ্ধজাত'),
('Dried Fish','শুঁটকি');

INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Gur','গুড়', id FROM categories WHERE name_en = 'Sweeteners';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Honey','মধু', id FROM categories WHERE name_en = 'Sweeteners';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Rice','চাল', id FROM categories WHERE name_en = 'Rice & Grains';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Chira','চিড়া', id FROM categories WHERE name_en = 'Rice & Grains';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Muri','মুড়ি', id FROM categories WHERE name_en = 'Rice & Grains';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Flour','আটা', id FROM categories WHERE name_en = 'Rice & Grains';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Masoor Dal','মসুর ডাল', id FROM categories WHERE name_en = 'Pulses';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Mung Dal','মুগ ডাল', id FROM categories WHERE name_en = 'Pulses';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Chola','ছোলা', id FROM categories WHERE name_en = 'Pulses';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Mango','আম', id FROM categories WHERE name_en = 'Fruits';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Lychee','লিচু', id FROM categories WHERE name_en = 'Fruits';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Jackfruit','কাঁঠাল', id FROM categories WHERE name_en = 'Fruits';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Pineapple','আনারস', id FROM categories WHERE name_en = 'Fruits';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Potato','আলু', id FROM categories WHERE name_en = 'Vegetables';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Onion','পেঁয়াজ', id FROM categories WHERE name_en = 'Vegetables';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Garlic','রসুন', id FROM categories WHERE name_en = 'Vegetables';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Turmeric','হলুদ', id FROM categories WHERE name_en = 'Spices';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Chili','মরিচ', id FROM categories WHERE name_en = 'Spices';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Mustard Oil','সরিষার তেল', id FROM categories WHERE name_en = 'Oils';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Ghee','ঘি', id FROM categories WHERE name_en = 'Dairy';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Coconut Oil','নারিকেল তেল', id FROM categories WHERE name_en = 'Oils';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Doi','দই', id FROM categories WHERE name_en = 'Dairy';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Loitta Shutki','লইট্টা শুঁটকি', id FROM categories WHERE name_en = 'Dried Fish';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Shrimp Shutki','চিংড়ি শুঁটকি', id FROM categories WHERE name_en = 'Dried Fish';
INSERT IGNORE INTO categories (name_en, name_bn, parent_id) SELECT 'Churi Shutki','ছুরি শুঁটকি', id FROM categories WHERE name_en = 'Dried Fish';
