-- Run with psql -X -v ON_ERROR_STOP=1 -f scripts/compare-tag-plans.sql in a test database.
BEGIN;
CREATE SCHEMA tagnav_plan_test;
SET LOCAL search_path TO tagnav_plan_test, public;
\ir ../src/main/resources/db/migration/V1__init_schema.sql
\ir ../src/main/resources/db/migration/V3__tag_trigram_indexes.sql
INSERT INTO categories (name) SELECT 'Group ' || i FROM generate_series(1, 49) i;
INSERT INTO tags (title, url, description, category_id, created_at)
SELECT 'Bookmark ' || i, 'https://example.org/' || i,
       CASE WHEN i % 997 = 0 THEN 'needle' ELSE 'ordinary' END,
       (i % 50) + 1, timestamp '2026-01-01' + (i / 4) * interval '1 second'
FROM generate_series(1, 100000) i;
ANALYZE tags;
\ir explain-tag-pages.sql
\ir ../src/main/resources/db/migration/V6__tag_page_indexes.sql
\ir explain-tag-pages.sql
ROLLBACK;
