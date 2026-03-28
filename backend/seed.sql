-- Demo users: admin@example.com / jane@example.com / alex@example.com — password: password123
-- Run after migrations: wrangler d1 execute premier-blog-db --local --file=./seed.sql

INSERT INTO users (id, username, email, password_hash, role, bio, avatar_url, preferences_json, created_at) VALUES
(
  'u-admin',
  'admin',
  'admin@example.com',
  'pbkdf2$100000$0102030405060708090a0b0c0d0e0f10$1726e48314a3aece4ce874808ac9abf75636b407c9bcfb4f3adc23080821e137',
  'admin',
  'Site administrator',
  NULL,
  '{"theme":"dark","emailNotifications":true}',
  datetime('now')
),
(
  'u-1',
  'jane',
  'jane@example.com',
  'pbkdf2$100000$0102030405060708090a0b0c0d0e0f10$1726e48314a3aece4ce874808ac9abf75636b407c9bcfb4f3adc23080821e137',
  'user',
  'Writer',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=jane',
  '{"theme":"system","emailNotifications":true}',
  datetime('now')
),
(
  'u-2',
  'alex',
  'alex@example.com',
  'pbkdf2$100000$0102030405060708090a0b0c0d0e0f10$1726e48314a3aece4ce874808ac9abf75636b407c9bcfb4f3adc23080821e137',
  'user',
  'Photographer',
  NULL,
  '{"theme":"system","emailNotifications":false}',
  datetime('now')
);

INSERT INTO posts (id, author_id, title, content_html, tags_json, cover_image_url, visibility, admin_made_private, created_at, updated_at) VALUES
(
  'p-1',
  'u-1',
  'Welcome to the blog',
  '<p>Public <strong>announcement</strong> with <em>HTML</em>.</p>',
  '["news","meta"]',
  'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=800',
  'public',
  0,
  datetime('now'),
  datetime('now')
),
(
  'p-2',
  'u-1',
  'Draft thoughts',
  '<p>Only visible to author when private.</p>',
  '["draft"]',
  NULL,
  'private',
  0,
  datetime('now'),
  datetime('now')
),
(
  'p-3',
  'u-2',
  'Alex public gallery',
  '<p>Check these <a href="#">links</a>.</p>',
  '["photo"]',
  NULL,
  'public',
  0,
  datetime('now'),
  datetime('now')
),
(
  'p-4',
  'u-2',
  'Moderated post',
  '<p>This was made private by an admin.</p>',
  '["mod"]',
  NULL,
  'private',
  1,
  datetime('now'),
  datetime('now')
);

INSERT INTO activity_logs (id, user_id, username, action, ip, metadata_json, created_at) VALUES
(
  'log-1',
  'u-admin',
  'admin',
  'login',
  '203.0.113.10',
  NULL,
  datetime('now')
),
(
  'log-2',
  'u-1',
  'jane',
  'post.create',
  '198.51.100.2',
  '{"postId":"p-1"}',
  datetime('now')
);
