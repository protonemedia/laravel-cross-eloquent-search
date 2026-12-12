-- The SQLite database that both example runners search: check-rust-examples.mjs for the Laravel Rust examples,
-- and check-php-examples.mjs for the Laravel PHP examples. The models are those of the Installation page. Every
-- updated_at differs, so both implementations order every example the same way.

CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR NOT NULL,
    biography TEXT NULL,
    admin TINYINT(1) NOT NULL DEFAULT 0,
    email_verified_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR NOT NULL,
    subtitle VARCHAR NULL,
    description TEXT NULL,
    framework VARCHAR NULL,
    views INTEGER NOT NULL DEFAULT 0,
    released_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    video_id INTEGER NULL,
    page_id INTEGER NULL,
    title VARCHAR NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    framework VARCHAR NULL,
    published_at DATETIME NULL,
    deleted_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    deleted_at DATETIME NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE blogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR NOT NULL,
    subtitle VARCHAR NOT NULL,
    body TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

CREATE TABLE sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL,
    title VARCHAR NOT NULL,
    subtitle VARCHAR NULL,
    body TEXT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL
);

INSERT INTO users (name, biography, admin, email_verified_at, created_at, updated_at) VALUES
    ('Taylor', 'solution architect at Laravel', 1, '2026-10-01 08:00:00', '2026-10-01 08:00:00', '2026-11-01 09:00:00');

INSERT INTO videos (title, subtitle, description, framework, views, released_at, created_at, updated_at) VALUES
    ('howto build a framework', 'eloquent tips', 'Artisan School', 'laravel', 3000, '2026-10-05 10:00:00', '2026-10-05 10:00:00', '2026-11-01 09:01:00'),
    ('macos big sur', NULL, NULL, 'laravel', 10, '2026-10-01 10:00:00', '2026-10-01 10:00:00', '2026-11-01 09:02:00'),
    ('guitar lessons', NULL, NULL, NULL, 5000, '2026-10-03 10:00:00', '2026-10-03 10:00:00', '2026-11-01 09:03:00'),
    ('foo', NULL, NULL, NULL, 0, NULL, '2026-10-04 10:00:00', '2026-11-01 09:04:00'),
    ('compile times explained', NULL, NULL, NULL, 2600, '2026-10-04 12:00:00', '2026-10-04 12:00:00', '2026-11-01 09:05:00'),
    ('learn eloquent', 'eloquent relationships', NULL, NULL, 40, '2026-10-10 10:00:00', '2026-10-10 10:00:00', '2026-11-01 09:24:00');

INSERT INTO pages (title, created_at, updated_at) VALUES
    ('Framework guides', '2026-10-01 08:00:00', '2026-11-01 09:06:00');

INSERT INTO posts (user_id, video_id, page_id, title, body, framework, published_at, created_at, updated_at) VALUES
    (1, 1, 1, 'howto learn to compile', 'eloquent framework', 'laravel', '2026-10-06 10:00:00', '2026-10-06 10:00:00', '2026-11-01 09:07:00'),
    (1, NULL, NULL, 'Laravel', 'Artisan School', NULL, '2026-10-02 10:00:00', '2026-10-02 10:00:00', '2026-11-01 09:08:00'),
    (1, NULL, NULL, 'Apple introduces iPhone 13 and iPhone 13 mini', '', NULL, NULL, '2026-10-02 11:00:00', '2026-11-01 09:09:00'),
    (1, NULL, NULL, 'Apple unveils new iPad mini with breakthrough performance in stunning new design', '', NULL, NULL, '2026-10-02 12:00:00', '2026-11-01 09:10:00'),
    (1, NULL, NULL, 'foo', '', NULL, NULL, '2026-10-02 13:00:00', '2026-11-01 09:11:00'),
    (1, NULL, NULL, 'build apps on macOS', 'guitar', NULL, '2026-10-07 10:00:00', '2026-10-07 10:00:00', '2026-11-01 09:12:00'),
    (1, NULL, NULL, 'laravel', '', NULL, NULL, '2026-10-02 14:00:00', '2026-11-01 09:13:00'),
    (1, NULL, NULL, 'LARAVEL', '', NULL, NULL, '2026-10-02 15:00:00', '2026-11-01 09:14:00'),
    (1, NULL, NULL, 'Laravel tips', '', NULL, NULL, '2026-10-02 16:00:00', '2026-11-01 09:15:00'),
    (1, NULL, NULL, 'compile once, run anywhere', '', NULL, '2026-10-08 10:00:00', '2026-10-08 10:00:00', '2026-11-01 09:21:00'),
    (1, NULL, NULL, 'learn Rust in a weekend', '', NULL, '2026-10-09 10:00:00', '2026-10-09 10:00:00', '2026-11-01 09:22:00'),
    (1, NULL, NULL, 'Artisan School recap', '', NULL, NULL, '2026-10-09 11:00:00', '2026-11-01 09:23:00');

INSERT INTO comments (post_id, body, created_at, updated_at) VALUES
    (1, 'solution: Artisan School has a course', '2026-10-06 11:00:00', '2026-11-01 09:16:00');

INSERT INTO likes (video_id, user_id, created_at, updated_at) VALUES
    (1, 1, '2026-10-06 12:00:00', '2026-11-01 09:17:00');

INSERT INTO blogs (title, subtitle, body, created_at, updated_at) VALUES
    ('framework news', 'weekly', 'no styling here', '2026-10-06 13:00:00', '2026-11-01 09:18:00'),
    ('framework css', 'weekly', 'tailwind', '2026-10-06 14:00:00', '2026-11-01 09:19:00');

INSERT INTO sections (page_id, title, subtitle, body, created_at, updated_at) VALUES
    (1, 'framework basics', 'start', 'models', '2026-10-06 15:00:00', '2026-11-01 09:20:00');
