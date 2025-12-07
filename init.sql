-- ============================================
-- TagNav Database Initialization Script
-- ============================================
-- This script creates the database and tables for TagNav
-- 
-- Usage:
-- 1. Connect to PostgreSQL as superuser
-- 2. Run this script: psql -U postgres -f init.sql
-- 
-- Note: In Docker, the database 'tagnav' is automatically created
-- by the POSTGRES_DB environment variable, so the CREATE DATABASE
-- statement will be skipped if it already exists.
-- ============================================

-- Create database (skip if using Docker with POSTGRES_DB env var)
CREATE DATABASE tagnav;

-- Connect to the tagnav database
\c tagnav;

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create tags table
CREATE TABLE IF NOT EXISTS tags (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    url TEXT NOT NULL,
    icon TEXT,
    description TEXT,
    category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_tags_category_id ON tags(category_id);
CREATE INDEX IF NOT EXISTS idx_categories_sort_order ON categories(sort_order);

-- Insert Default Category
INSERT INTO categories (name, sort_order) VALUES ('Default', 0) ON CONFLICT DO NOTHING;