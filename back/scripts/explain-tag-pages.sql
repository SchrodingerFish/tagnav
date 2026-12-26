EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM tags ORDER BY created_at DESC, id DESC LIMIT 25;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM tags WHERE category_id = 8
  AND (created_at, id) < (timestamp '2026-01-01 03:00:00', 43200)
  ORDER BY created_at DESC, id DESC LIMIT 25;
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM tags WHERE title ILIKE '%needle%' OR description ILIKE '%needle%'
  ORDER BY created_at DESC, id DESC LIMIT 25;
