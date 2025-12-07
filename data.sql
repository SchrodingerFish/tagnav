
-- Insert Categories
INSERT INTO categories (name, sort_order) VALUES 
('Development', 1),
('Learning', 2),
('Social', 3),
('Entertainment', 4),
('News', 5),
('Shopping', 6)
ON CONFLICT DO NOTHING;

-- Insert Tags for Development (Category ID 1)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Stack Overflow', 'https://stackoverflow.com', '💻', 'Developer community', 1),
('MDN Web Docs', 'https://developer.mozilla.org', '📚', 'Web documentation', 1),
('Vercel', 'https://vercel.com', '▲', 'Deployment platform', 1),
('Supabase', 'https://supabase.com', '⚡', 'Open source Firebase alternative', 1),
('React', 'https://react.dev', '⚛️', 'UI Library', 1),
('Next.js', 'https://nextjs.org', '▲', 'React Framework', 1),
('Tailwind CSS', 'https://tailwindcss.com', '🎨', 'Utility-first CSS framework', 1)
ON CONFLICT DO NOTHING;

-- Insert Tags for Design (Category ID 2)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Dribbble', 'https://dribbble.com', '🏀', 'Design inspiration', 2),
('Behance', 'https://www.behance.net', '🟦', 'Creative portfolios', 2),
('Unsplash', 'https://unsplash.com', '📷', 'Free stock photos', 2),
('Coolors', 'https://coolors.co', '🎨', 'Color palette generator', 2),
('Pinterest', 'https://pinterest.com', '📌', 'Visual discovery', 2)
ON CONFLICT DO NOTHING;

-- Insert Tags for Tools (Category ID 3)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Notion', 'https://notion.so', '📝', 'All-in-one workspace', 3),
('Linear', 'https://linear.app', '🔷', 'Issue tracking', 3),
('Raycast', 'https://raycast.com', '🔎', 'Mac productivity tool', 3),
('DeepL', 'https://www.deepl.com', '🗣️', 'AI Translator', 3),
('Excalidraw', 'https://excalidraw.com', '✏️', 'Virtual whiteboard', 3)
ON CONFLICT DO NOTHING;

-- Insert Tags for Learning (Category ID 4)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Coursera', 'https://www.coursera.org', '🎓', 'Online courses', 4),
('Udemy', 'https://www.udemy.com', '📚', 'Online learning platform', 4),
('YouTube', 'https://www.youtube.com', '▶️', 'Video sharing', 4),
('Duolingo', 'https://www.duolingo.com', '🦉', 'Language learning', 4)
ON CONFLICT DO NOTHING;

-- Insert Tags for Social (Category ID 5)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Twitter (X)', 'https://twitter.com', '🐦', 'Social network', 5),
('Reddit', 'https://www.reddit.com', '🤖', 'Community news', 5),
('Discord', 'https://discord.com', '💬', 'Chat for communities', 5),
('LinkedIn', 'https://www.linkedin.com', '💼', 'Professional network', 5)
ON CONFLICT DO NOTHING;

-- Insert Tags for Entertainment (Category ID 6)
INSERT INTO tags (title, url, icon, description, category_id) VALUES 
('Netflix', 'https://www.netflix.com', '🍿', 'Streaming service', 6),
('Spotify', 'https://open.spotify.com', '🎵', 'Music streaming', 6),
('Twitch', 'https://www.twitch.tv', '🎮', 'Live streaming', 6),
('Steam', 'https://store.steampowered.com', '🎮', 'Game store', 6)
ON CONFLICT DO NOTHING;