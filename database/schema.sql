-- =====================================================================
-- GameVault – PostgreSQL schema
-- Normalized to Third Normal Form (3NF).
-- Run with:  psql -U postgres -d gamevault -f database/schema.sql
-- Re-running this file drops and recreates every table (DEV ONLY).
-- =====================================================================

SET client_min_messages = warning;   -- hide "table does not exist" notices on first run

BEGIN;

DROP VIEW IF EXISTS v_game_catalog;
DROP TABLE IF EXISTS reviews, wishlist, user_library, order_items, orders,
  cart_items, system_requirements, game_screenshots, game_genres, genres,
  games, publishers, developers, users CASCADE;

-- ---------------------------------------------------------------------
-- users: every account (customers and administrators)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username       VARCHAR(30)  NOT NULL UNIQUE,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,              -- bcrypt hash, never plain text
  role           VARCHAR(10)  NOT NULL DEFAULT 'user'
                 CHECK (role IN ('user', 'admin')),
  display_name   VARCHAR(60),
  bio            VARCHAR(500),
  avatar_url     TEXT,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  CHECK (char_length(username) >= 3),
  CHECK (email LIKE '%_@_%._%')
);

-- ---------------------------------------------------------------------
-- developers / publishers: separate entities so a studio name is stored once
-- ---------------------------------------------------------------------
CREATE TABLE developers (
  developer_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  developer_name VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE publishers (
  publisher_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  publisher_name VARCHAR(120) NOT NULL UNIQUE
);

-- ---------------------------------------------------------------------
-- games: catalog. Final price is NOT stored (derived from price + discount).
-- Average rating is NOT stored (derived from reviews).
-- ---------------------------------------------------------------------
CREATE TABLE games (
  game_id             INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title               VARCHAR(150) NOT NULL UNIQUE,
  description         TEXT NOT NULL,
  developer_id        INTEGER NOT NULL REFERENCES developers(developer_id) ON DELETE RESTRICT,
  publisher_id        INTEGER NOT NULL REFERENCES publishers(publisher_id) ON DELETE RESTRICT,
  release_date        DATE NOT NULL,
  price               NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  discount_percentage SMALLINT NOT NULL DEFAULT 0
                      CHECK (discount_percentage BETWEEN 0 AND 100),
  cover_image         TEXT NOT NULL,
  banner_image        TEXT NOT NULL,
  is_featured         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- genres + game_genres: many-to-many between games and genres
-- ---------------------------------------------------------------------
CREATE TABLE genres (
  genre_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  genre_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE game_genres (
  game_id  INTEGER NOT NULL REFERENCES games(game_id)   ON DELETE CASCADE,
  genre_id INTEGER NOT NULL REFERENCES genres(genre_id) ON DELETE CASCADE,
  PRIMARY KEY (game_id, genre_id)                      -- composite PK prevents duplicates
);

-- ---------------------------------------------------------------------
-- game_screenshots: 1-to-many gallery images (a repeating group moved out of games = 1NF)
-- ---------------------------------------------------------------------
CREATE TABLE game_screenshots (
  screenshot_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_id       INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  image_url     TEXT NOT NULL,
  sort_order    SMALLINT NOT NULL DEFAULT 0,
  UNIQUE (game_id, image_url)
);

-- ---------------------------------------------------------------------
-- system_requirements: at most one 'minimum' and one 'recommended' row per game
-- ---------------------------------------------------------------------
CREATE TABLE system_requirements (
  requirement_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_id        INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  tier           VARCHAR(12) NOT NULL CHECK (tier IN ('minimum', 'recommended')),
  os             VARCHAR(200),
  processor      VARCHAR(300),
  memory         VARCHAR(100),
  graphics       VARCHAR(300),
  storage        VARCHAR(100),
  UNIQUE (game_id, tier)
);

-- ---------------------------------------------------------------------
-- cart_items: a user's shopping cart (one row per game)
-- ---------------------------------------------------------------------
CREATE TABLE cart_items (
  cart_item_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id      INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  added_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id)                            -- no duplicate games in cart
);

-- ---------------------------------------------------------------------
-- orders / order_items: purchase history.
-- order_items.purchase_price is a historical snapshot (price can change later).
-- orders.total_amount is the amount charged at checkout, kept as an audit record.
-- RESTRICT deletes so financial history cannot be silently lost.
-- ---------------------------------------------------------------------
CREATE TABLE orders (
  order_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  total_amount NUMERIC(10,2) NOT NULL CHECK (total_amount >= 0),
  order_status VARCHAR(12) NOT NULL DEFAULT 'completed'
               CHECK (order_status IN ('pending', 'completed', 'refunded', 'cancelled')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
  order_item_id  INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id       INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  game_id        INTEGER NOT NULL REFERENCES games(game_id)   ON DELETE RESTRICT,
  purchase_price NUMERIC(10,2) NOT NULL CHECK (purchase_price >= 0),
  UNIQUE (order_id, game_id)
);

-- ---------------------------------------------------------------------
-- user_library: games a user owns
-- ---------------------------------------------------------------------
CREATE TABLE user_library (
  library_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(user_id)   ON DELETE CASCADE,
  game_id       INTEGER NOT NULL REFERENCES games(game_id)   ON DELETE RESTRICT,
  order_id      INTEGER REFERENCES orders(order_id)          ON DELETE SET NULL,
  purchase_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id)                            -- a game can be owned only once
);

-- ---------------------------------------------------------------------
-- wishlist
-- ---------------------------------------------------------------------
CREATE TABLE wishlist (
  wishlist_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id     INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  added_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id)
);

-- ---------------------------------------------------------------------
-- reviews: one review per user per game, rating 1–5
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
  review_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  game_id     INTEGER NOT NULL REFERENCES games(game_id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL CHECK (char_length(review_text) BETWEEN 1 AND 5000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game_id)
);

-- ---------------------------------------------------------------------
-- Indexes on frequently searched / joined columns
-- (PK and UNIQUE columns are already indexed automatically.)
-- ---------------------------------------------------------------------
CREATE INDEX idx_games_title_lower   ON games (LOWER(title));
CREATE INDEX idx_games_release_date  ON games (release_date DESC);
CREATE INDEX idx_games_price         ON games (price);
CREATE INDEX idx_games_developer     ON games (developer_id);
CREATE INDEX idx_games_publisher     ON games (publisher_id);
CREATE INDEX idx_game_genres_genre   ON game_genres (genre_id);
CREATE INDEX idx_orders_user         ON orders (user_id, created_at DESC);
CREATE INDEX idx_order_items_game    ON order_items (game_id);
CREATE INDEX idx_library_game        ON user_library (game_id);
CREATE INDEX idx_reviews_game        ON reviews (game_id);
CREATE INDEX idx_wishlist_game       ON wishlist (game_id);
CREATE INDEX idx_screenshots_game    ON game_screenshots (game_id, sort_order);

-- ---------------------------------------------------------------------
-- Trigger: keep reviews.updated_at current on every edit
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------
-- View: game catalog with derived values (final price, avg rating, genres).
-- Derived values are computed at query time instead of being stored.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_game_catalog AS
SELECT
  g.game_id, g.title, g.description, g.release_date, g.price, g.discount_percentage,
  ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) AS final_price,
  g.cover_image, g.banner_image, g.is_featured, g.created_at,
  d.developer_id, d.developer_name, p.publisher_id, p.publisher_name,
  COALESCE(r.avg_rating, 0)   AS avg_rating,
  COALESCE(r.review_count, 0) AS review_count,
  COALESCE(s.sales_count, 0)  AS sales_count,
  COALESCE(gn.genres, ARRAY[]::VARCHAR[]) AS genres
FROM games g
JOIN developers d ON d.developer_id = g.developer_id
JOIN publishers p ON p.publisher_id = g.publisher_id
LEFT JOIN (
  SELECT game_id, ROUND(AVG(rating)::NUMERIC, 2) AS avg_rating, COUNT(*) AS review_count
  FROM reviews GROUP BY game_id
) r ON r.game_id = g.game_id
LEFT JOIN (
  SELECT game_id, COUNT(*) AS sales_count FROM order_items GROUP BY game_id
) s ON s.game_id = g.game_id
LEFT JOIN (
  SELECT gg.game_id, ARRAY_AGG(ge.genre_name ORDER BY ge.genre_name) AS genres
  FROM game_genres gg JOIN genres ge ON ge.genre_id = gg.genre_id
  GROUP BY gg.game_id
) gn ON gn.game_id = g.game_id;

COMMIT;
