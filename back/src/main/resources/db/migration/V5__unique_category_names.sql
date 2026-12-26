-- See README for the preflight check on databases with existing categories.
CREATE UNIQUE INDEX idx_categories_name_lower ON categories (LOWER(name));
