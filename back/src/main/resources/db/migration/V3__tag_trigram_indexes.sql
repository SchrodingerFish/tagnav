-- Speed up ILIKE '%keyword%' searches with trigram GIN indexes when available.
DO $$
BEGIN
    BEGIN
        EXECUTE 'CREATE EXTENSION IF NOT EXISTS pg_trgm';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Skipping pg_trgm indexes: %', SQLERRM;
        RETURN;
    END;

    BEGIN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tags_title_trgm ON tags USING GIN (title gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_tags_description_trgm ON tags USING GIN (description gin_trgm_ops)';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to create pg_trgm indexes: %', SQLERRM;
    END;
END
$$;
