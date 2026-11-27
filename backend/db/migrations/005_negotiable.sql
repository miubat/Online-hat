-- FR-27: bargaining is on for every product; a seller can turn it off ("fixed price")
ALTER TABLE products ADD COLUMN negotiable BOOLEAN NOT NULL DEFAULT TRUE;
