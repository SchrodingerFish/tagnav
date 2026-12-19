INSERT INTO categories (name, sort_order, is_system)
SELECT v.name, v.sort_order, FALSE
FROM (VALUES
    ('Development', 1),
    ('Design', 2),
    ('Tools', 3),
    ('Learning', 4),
    ('Social', 5),
    ('Entertainment', 6),
    ('News', 7),
    ('Shopping', 8)
) AS v(name, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.name = v.name);

INSERT INTO tags (title, url, icon, description, category_id)
SELECT v.title, v.url, v.icon, v.description, c.id
FROM (VALUES
    ('Stack Overflow', 'https://stackoverflow.com', '💻', 'Developer community', 'Development'),
    ('MDN Web Docs', 'https://developer.mozilla.org', '📚', 'Web documentation', 'Development'),
    ('Vercel', 'https://vercel.com', '▲', 'Deployment platform', 'Development'),
    ('Supabase', 'https://supabase.com', '⚡', 'Open source Firebase alternative', 'Development'),
    ('React', 'https://react.dev', '⚛️', 'UI Library', 'Development'),
    ('Next.js', 'https://nextjs.org', '▲', 'React Framework', 'Development'),
    ('Tailwind CSS', 'https://tailwindcss.com', '🎨', 'Utility-first CSS framework', 'Development'),
    ('Dribbble', 'https://dribbble.com', '🏀', 'Design inspiration', 'Design'),
    ('Behance', 'https://www.behance.net', '🟦', 'Creative portfolios', 'Design'),
    ('Unsplash', 'https://unsplash.com', '📷', 'Free stock photos', 'Design'),
    ('Coolors', 'https://coolors.co', '🎨', 'Color palette generator', 'Design'),
    ('Pinterest', 'https://pinterest.com', '📌', 'Visual discovery', 'Design'),
    ('Notion', 'https://notion.so', '📝', 'All-in-one workspace', 'Tools'),
    ('Linear', 'https://linear.app', '🔷', 'Issue tracking', 'Tools'),
    ('Raycast', 'https://raycast.com', '🔎', 'Mac productivity tool', 'Tools'),
    ('DeepL', 'https://www.deepl.com', '🗣️', 'AI Translator', 'Tools'),
    ('Excalidraw', 'https://excalidraw.com', '✏️', 'Virtual whiteboard', 'Tools'),
    ('Coursera', 'https://www.coursera.org', '🎓', 'Online courses', 'Learning'),
    ('Udemy', 'https://www.udemy.com', '📚', 'Online learning platform', 'Learning'),
    ('YouTube', 'https://www.youtube.com', '▶️', 'Video sharing', 'Learning'),
    ('Duolingo', 'https://www.duolingo.com', '🦉', 'Language learning', 'Learning'),
    ('Twitter (X)', 'https://twitter.com', '🐦', 'Social network', 'Social'),
    ('Reddit', 'https://www.reddit.com', '🤖', 'Community news', 'Social'),
    ('Discord', 'https://discord.com', '💬', 'Chat for communities', 'Social'),
    ('LinkedIn', 'https://www.linkedin.com', '💼', 'Professional network', 'Social'),
    ('Netflix', 'https://www.netflix.com', '🍿', 'Streaming service', 'Entertainment'),
    ('Spotify', 'https://open.spotify.com', '🎵', 'Music streaming', 'Entertainment'),
    ('Twitch', 'https://www.twitch.tv', '🎮', 'Live streaming', 'Entertainment'),
    ('Steam', 'https://store.steampowered.com', '🎮', 'Game store', 'Entertainment')
) AS v(title, url, icon, description, category_name)
JOIN categories c ON c.name = v.category_name
WHERE NOT EXISTS (SELECT 1 FROM tags);
