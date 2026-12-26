CREATE INDEX IF NOT EXISTS idx_tags_created_id ON tags (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_tags_category_created_id ON tags (category_id, created_at DESC, id DESC);
