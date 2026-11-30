# GameVault – Maintenance Guide

Everything you need to run, understand, change and look after GameVault on your own.

| | |
|---|---|
| **Live app** | <https://gamevault-kappa-virid.vercel.app> |
| **Live API health check** | <https://gamevault-kappa-virid.vercel.app/api/health> |
| **Source code** | <https://github.com/Harvey-Bui/GameVault> |
| **Hosting** | Vercel project `gamevault` (team `luna-labs2`) |
| **Cloud database** | Neon Postgres `gamevault-db`, connected through the Vercel Storage tab |
| **Local folder** | `C:\Users\buile\GameVault` |

**Contents**
1. [How the pieces fit together](#1-how-the-pieces-fit-together)
2. [Demo accounts](#2-demo-accounts)
3. [Configuration (environment variables)](#3-configuration-environment-variables)
4. [Running the project locally](#4-running-the-project-locally)
5. [The database: tables, keys and rules](#5-the-database-tables-keys-and-rules)
6. [Accessing and managing the local database](#6-accessing-and-managing-the-local-database)
7. [Accessing and managing the cloud database (Neon)](#7-accessing-and-managing-the-cloud-database-neon)
8. [Every CRUD operation, explained](#8-every-crud-operation-explained)
9. [API reference](#9-api-reference)
10. [Calling the API yourself](#10-calling-the-api-yourself)
11. [Useful SQL queries](#11-useful-sql-queries)
12. [Deploying changes](#12-deploying-changes)
13. [Common maintenance tasks](#13-common-maintenance-tasks)
14. [Testing](#14-testing)
15. [Troubleshooting](#15-troubleshooting)
16. [Where to find things in the code](#16-where-to-find-things-in-the-code)

---

## 1. How the pieces fit together

```
 Browser (React app)  ──HTTP/JSON──▶  Express API  ──SQL ($1, $2 …)──▶  PostgreSQL
  frontend/                            backend/                          database/schema.sql
  pages, components                    routes → controllers               14 tables + 1 view
  Axios: services/api.js               → services → db.js                 (Neon in the cloud,
                                                                           PostgreSQL 17 locally)
```

- **Frontend** (`frontend/`): React 19 + Vite + Tailwind. It never contains game data. Every list, button and form calls the API through `frontend/src/services/api.js`.
- **Backend** (`backend/`): Express 5. `src/routes/index.js` maps each URL to a controller function. Controllers validate input, run parameterized SQL through `src/config/db.js` and reply with JSON.
- **Database** (`database/`): `schema.sql` creates the tables, constraints, indexes, trigger and view. `seed.sql` inserts the demo data.

**On Vercel** a single project runs both halves (see `vercel.json`):

- Requests to `/api/*` go to the **backend** service, which runs `backend/src/app.js` as a serverless function.
- Every other request goes to the **frontend** service, the built Vite site. Unknown paths fall back to `index.html` so React Router can handle them.
- The backend connects to Neon using the `DATABASE_URL` variable that the Neon integration added.

**Every API response has the same shape:**

```json
{ "success": true,  "data": { ... }, "message": "Added to cart" }
{ "success": false, "error": { "message": "Validation failed", "details": ["Rating must be ..."] } }
```

**Status codes:**

| Code | Meaning |
|---|---|
| `200` | OK |
| `201` | Created |
| `400` | Invalid input |
| `401` | Not logged in, or bad token |
| `403` | Not allowed, for example a non-admin |
| `404` | Not found |
| `409` | Conflict: duplicate, already owned, or referenced by other data |
| `500` | Server error |

---

## 2. Demo accounts

| Role | Username | Email | Password |
|---|---|---|---|
| Admin | `admin` | admin@gamevault.dev | `Admin@123` |
| User | `alex_gamer` | alex@example.com | `Password@123` |
| User | `maya_plays` | maya@example.com | `Password@123` |
| User | `jordan_rpg` | jordan@example.com | `Password@123` |
| User | `sam_speedrun` | sam@example.com | `Password@123` |

You can log in with either the username or the email.

> ⚠️ **Change the admin password on the live site.** These passwords are published in the README, so anyone who reads it can log in as admin on the public site.
>
> To change it:
> 1. Log in as `admin` on the live app.
> 2. Open **Profile → Settings** and use the **Change password** form.
>
> If you reseed the cloud database later, the password goes back to `Admin@123`. Change it again after every reseed.

---

## 3. Configuration (environment variables)

### Backend: `backend/.env` (local)

Copy `backend/.env.example` to `backend/.env` and fill it in. This file is git-ignored and must never be committed.

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | Port the API listens on |
| `NODE_ENV` | `development` | `production` hides error details from responses |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed browser origins (CORS). Separate several with commas |
| `DB_HOST` | `localhost` | Local PostgreSQL host |
| `DB_PORT` | `5432` | Local PostgreSQL port |
| `DB_NAME` | `gamevault` | Database name, created automatically by `npm run db:setup` |
| `DB_USER` | `postgres` | Database user |
| `DB_PASSWORD` | *(your password)* | The password you chose when installing PostgreSQL |
| `JWT_SECRET` | long random string | Signs login tokens. **Required**: the API refuses to start without it |
| `JWT_EXPIRES_IN` | `7d` | How long a login lasts |
| `DATABASE_URL` | `postgresql://…` | *Optional locally.* If set, it **overrides** all `DB_*` settings, with SSL turned on |

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend: `frontend/.env` (optional)

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Only needed if the API is on a different domain. Leave it unset: in development Vite proxies `/api` to `http://localhost:5000`, and on Vercel the API runs on the same domain |
| `VITE_API_PROXY` | Changes the development proxy target, for example `http://localhost:5055` |

### Vercel (production)

You manage these in the **Vercel dashboard → gamevault → Settings → Environment Variables**, or with the CLI (`npx vercel env ls`).

| Variable | Set by | Used for |
|---|---|---|
| `DATABASE_URL` | Neon integration (automatic) | Backend database connection |
| `POSTGRES_URL`, `PGHOST`, `PGUSER`, `PGPASSWORD`, … | Neon integration | Other formats of the same connection, used as a fallback |
| `JWT_SECRET` | You (Production and Preview) | Signing login tokens |

### `.env.local` (project root, git-ignored)

This file holds a copy of the Neon connection variables, pulled with `npx vercel env pull .env.local`. It lets you run scripts on your PC against the **cloud** database.

**It contains the database password.** Never commit it, share it, or paste it anywhere public.

---

## 4. Running the project locally

**Requirements:**
- Node.js 18 or newer (developed on 24)
- PostgreSQL 15 or newer (developed on 17)
- Git

```bash
# 1. Install dependencies
cd backend  && npm install
cd ../frontend && npm install

# 2. Configure: copy backend/.env.example to backend/.env, then set DB_PASSWORD and JWT_SECRET

# 3. Create the tables and load the demo data (safe to repeat; it resets everything)
cd ../backend && npm run db:setup

# 4. Start the API (terminal 1); --watch restarts it when you save a file
npm run dev            # → http://localhost:5000/api

# 5. Start the website (terminal 2)
cd ../frontend && npm run dev   # → http://localhost:5173
```

Production build of the frontend: `npm run build`. The output goes to `frontend/dist`.

---

## 5. The database: tables, keys and rules

All primary keys are `INTEGER GENERATED ALWAYS AS IDENTITY`, PostgreSQL's modern form of `SERIAL`. All money columns are `NUMERIC(10,2)`.

| Table | Purpose | Key columns and rules |
|---|---|---|
| `users` | Accounts | `username` and `email` are **UNIQUE**. `password_hash` holds a bcrypt hash. `role` must be `'user'` or `'admin'` (CHECK) |
| `developers` | Studios | `developer_name` is UNIQUE |
| `publishers` | Publishers | `publisher_name` is UNIQUE |
| `games` | Catalog | FK → developers and FK → publishers (both RESTRICT). `price >= 0`. `discount_percentage` between 0 and 100. `title` is UNIQUE |
| `genres` | Genres | `genre_name` is UNIQUE |
| `game_genres` | Games ↔ genres (many-to-many) | Composite PK `(game_id, genre_id)`. Rows are deleted along with the game or the genre (CASCADE) |
| `game_screenshots` | Image gallery | FK → games (CASCADE). `sort_order` sets the display order |
| `system_requirements` | Min and recommended specs | `tier` must be `'minimum'` or `'recommended'`. UNIQUE `(game_id, tier)` |
| `cart_items` | Shopping cart | UNIQUE `(user_id, game_id)`, so the same game can't be in a cart twice |
| `orders` | Purchases | FK → users (RESTRICT). `total_amount >= 0`. `order_status` must be one of `pending`, `completed`, `refunded`, `cancelled` |
| `order_items` | Games in each order | `purchase_price` keeps the price actually paid. FK → games (RESTRICT) |
| `user_library` | Games each user owns | UNIQUE `(user_id, game_id)`, so a game can be owned once. `order_id` → orders (SET NULL) |
| `wishlist` | Saved games | UNIQUE `(user_id, game_id)` |
| `reviews` | Ratings and text | `rating` must be 1–5. UNIQUE `(user_id, game_id)`, so one review per game per user. A trigger updates `updated_at` automatically |

**The view `v_game_catalog`** joins each game with its developer and publisher. It also **calculates on the fly**:
- `final_price`
- `avg_rating`
- `review_count`
- `sales_count`
- the `genres` array

These values are never stored, so they can't go out of date. Most read queries in the API use this view.

**Delete behaviour, and why:**

| Rule | Tables | Why |
|---|---|---|
| `CASCADE` | Personal data (cart, wishlist, reviews, library rows when a user is deleted); a game's genres, screenshots and requirements | This data means nothing without its parent |
| `RESTRICT` | `orders.user_id`, `order_items.game_id`, `user_library.game_id`, `games.developer_id`, `games.publisher_id` | Sales history must never disappear. A game that has been sold can't be deleted; the API returns `409` |
| `SET NULL` | `user_library.order_id` | Ownership survives even if an order record were removed |

The full diagram is in [`database/erd.md`](../database/erd.md) and on page 5 of [`project-report.pdf`](project-report.pdf).

---

## 6. Accessing and managing the local database

### Option A: pgAdmin (graphical, installed with PostgreSQL)

1. Open **pgAdmin 4**, then go to **Servers → PostgreSQL 17**. Enter the password you set when you installed PostgreSQL.
2. Expand **Databases → gamevault → Schemas → public → Tables**.
3. To see data, right-click a table and choose **View/Edit Data → All Rows**. You can edit cells there and save with **F6**.
4. To run SQL, select the `gamevault` database, then choose **Tools → Query Tool**. Type a query and press **F5**.

### Option B: psql (command line)

**PowerShell:**

```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d gamevault
```

**Git Bash:**

```bash
"/c/Program Files/PostgreSQL/17/bin/psql.exe" -U postgres -d gamevault
```

Useful psql commands:

| Command | Does |
|---|---|
| `\dt` | List tables |
| `\d games` | Show a table's columns, keys and constraints |
| `\dv` | List views |
| `\x` | Toggle vertical output, handy for wide rows |
| `\i database/seed.sql` | Run a SQL file |
| `\q` | Quit |

### Reset, back up and restore (local)

```bash
cd backend && npm run db:setup          # drop everything, recreate, reseed

# Back up to a file
"/c/Program Files/PostgreSQL/17/bin/pg_dump.exe" -U postgres -d gamevault -F c -f gamevault.backup
# Restore from that file
"/c/Program Files/PostgreSQL/17/bin/pg_restore.exe" -U postgres -d gamevault --clean gamevault.backup
```

---

## 7. Accessing and managing the cloud database (Neon)

The live site reads and writes the Neon database straight away. **Anything you change there shows up on the live site at once.**

### Option A: Neon console (browser, nothing to install)

1. Go to <https://vercel.com>, open project **gamevault**, then **Storage**, then **gamevault-db**.
2. Click **Open in Neon**.
3. Use:
   - **Tables** to browse and edit rows like a spreadsheet.
   - **SQL Editor** to run any query. You can paste in the queries from [section 11](#11-useful-sql-queries).
   - **Branches / Restore** for point-in-time restore, if you need to undo a mistake. How far back you can go depends on your Neon plan.

### Option B: pgAdmin connected to Neon

1. Open `C:\Users\buile\GameVault\.env.local` and copy the value of `DATABASE_URL`. It looks like `postgresql://USER:PASSWORD@HOST/neondb?sslmode=require`.
2. In pgAdmin, choose **Servers → Register → Server…**:
   - **General → Name:** `GameVault (Neon)`
   - **Connection → Host:** the part between `@` and `/`, ending in `.neon.tech`
   - **Port:** `5432` · **Database:** `neondb`
   - **Username / Password:** the parts before the `@`, in the form `USER:PASSWORD`
   - **Parameters → SSL mode:** `require`
3. Save. The tables are under **neondb → Schemas → public → Tables**.

### Option C: psql connected to Neon

```bash
"/c/Program Files/PostgreSQL/17/bin/psql.exe" "PASTE_DATABASE_URL_HERE"
```

### Reset or reseed the cloud database

This **deletes every live account, order and review** and restores the demo data. Afterwards, change the admin password again (see [section 2](#2-demo-accounts)).

```bash
cd backend
node --env-file=../.env.local src/database/setup.js
```

### Back up the cloud database

```bash
"/c/Program Files/PostgreSQL/17/bin/pg_dump.exe" "PASTE_DATABASE_URL_HERE" -F c -f neon-backup.backup
```

### Refresh `.env.local`

Do this if the connection details change, for example after you reset the Neon password:

```bash
npx vercel env pull .env.local
```

---

## 8. Every CRUD operation, explained

For each feature below:
- **who** may do it
- the **endpoint**
- the **SQL** the backend runs, simplified a little
- the **rules** that protect the data

`$1`, `$2` … are parameters. User input is never pasted into SQL text, which prevents SQL injection.

### 8.1 Users and authentication (`authController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Create** account | `POST /api/auth/register` | Anyone |
| **Read** (log in) | `POST /api/auth/login` | Anyone |
| **Read** own profile | `GET /api/auth/me` | Logged in |
| **Update** profile or password | `PUT /api/auth/me` | Logged in |
| **Read** all users | `GET /api/admin/users` | Admin |
| **Update** a user's role | `PATCH /api/admin/users/:id/role` | Admin |

```sql
-- Register: check for duplicates, then insert the bcrypt hash (never the password)
SELECT username, email FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2);
INSERT INTO users (username, email, password_hash, display_name)
VALUES ($1, LOWER($2), $3, $1) RETURNING user_id, username, email, role, ...;

-- Login: find by username OR email, then bcrypt.compare(password, password_hash)
SELECT ..., password_hash FROM users WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1);

-- Update profile: only the fields that were sent change
UPDATE users SET display_name = CASE WHEN $1 THEN $2 ELSE display_name END, ... WHERE user_id = $7;
-- Change password (after checking the current one)
UPDATE users SET password_hash = $1 WHERE user_id = $2;

-- Admin: promote or demote (you cannot change your own role)
UPDATE users SET role = $1 WHERE user_id = $2 RETURNING user_id, username, role;
```

**Rules:**
- Username: 3–30 characters.
- Valid email.
- Password: 8–72 characters, hashed with bcrypt using 10 salt rounds.
- Logging in with an unknown user or a wrong password gives the same error, so nobody can probe which accounts exist.
- A successful login returns a **JWT** containing `userId` and `role`.
- On every protected request, the user is looked up again in the database, so a deleted account or changed role takes effect immediately.
- **No delete endpoint for accounts.** A user with orders can't be deleted anyway, because `orders.user_id` is RESTRICT, which protects sales history.

### 8.2 Games (`gameController.js`, `services/gameService.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** list (search, filter, sort, pages) | `GET /api/games` | Anyone |
| **Read** one game | `GET /api/games/:id` | Anyone; adds owned, in-cart and wishlist flags when logged in |
| **Create** | `POST /api/games` | Admin |
| **Update** | `PUT /api/games/:id` | Admin |
| **Delete** | `DELETE /api/games/:id` | Admin |

```sql
-- List: filters are added only when they are used
SELECT ... FROM v_game_catalog c
WHERE c.title ILIKE $1                                    -- ?search=elden
  AND EXISTS (SELECT 1 FROM game_genres gg JOIN genres ge ON ...
              WHERE gg.game_id = c.game_id AND LOWER(ge.genre_name) = LOWER($2))  -- ?genre=RPG
  AND c.final_price >= $3 AND c.final_price <= $4         -- ?minPrice=&maxPrice=
  AND c.discount_percentage > 0                           -- ?category=specials
ORDER BY c.sales_count DESC, c.avg_rating DESC            -- ?sort=popular
LIMIT $5 OFFSET $6;                                       -- ?page=&limit=

-- Create (ONE transaction): find or create the developer and publisher, insert the game, then its children
INSERT INTO developers (developer_name) VALUES ($1)
  ON CONFLICT (developer_name) DO UPDATE SET developer_name = EXCLUDED.developer_name RETURNING developer_id;
INSERT INTO games (title, description, developer_id, publisher_id, release_date, price,
                   discount_percentage, cover_image, banner_image, is_featured)
VALUES ($1, ..., $10) RETURNING game_id;
INSERT INTO game_genres (game_id, genre_id) SELECT $1, genre_id FROM genres WHERE genre_id = ANY($2::int[]);
INSERT INTO game_screenshots (game_id, image_url, sort_order) VALUES ($1, $2, $3);
INSERT INTO system_requirements (game_id, tier, os, processor, memory, graphics, storage) VALUES (...);

-- Update (ONE transaction): lock the row, change only the fields that were sent, then replace the children
SELECT 1 FROM games WHERE game_id = $1 FOR UPDATE;
UPDATE games SET title = COALESCE($1, title), price = COALESCE($6, price), ... WHERE game_id = $11;

-- Delete: refused if anyone has bought it
SELECT (SELECT COUNT(*) FROM order_items WHERE game_id = $1)
     + (SELECT COUNT(*) FROM user_library WHERE game_id = $1) AS n;   -- must be 0
DELETE FROM games WHERE game_id = $1;     -- genres, screenshots, requirements, cart and wishlist rows CASCADE
```

**Filter values:**
- `category`: `featured`, `specials`, `free`, `new` (released in the last 4 years)
- `sort`: `popular` (the default), `newest`, `oldest`, `price_asc`, `price_desc`, `rating`, `discount`, `title`
- `limit`: at most 100

**Validation:**
- Title: up to 150 characters.
- Price: 0–9999.99.
- Discount: 0–100.
- Cover and banner: valid URLs.
- At least one genre.

### 8.3 Genres (`genreController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** (with game counts) | `GET /api/genres` | Anyone |
| **Create** | `POST /api/genres` `{ "genre_name": "Racing" }` | Admin |
| **Update** (rename) | `PUT /api/genres/:id` `{ "genre_name": "..." }` | Admin |
| **Delete** | `DELETE /api/genres/:id` | Admin |

```sql
SELECT ge.genre_id, ge.genre_name, COUNT(gg.game_id) AS game_count
FROM genres ge LEFT JOIN game_genres gg ON gg.genre_id = ge.genre_id
GROUP BY ge.genre_id ORDER BY ge.genre_name;
INSERT INTO genres (genre_name) VALUES ($1) RETURNING *;
UPDATE genres SET genre_name = $1 WHERE genre_id = $2 RETURNING *;
DELETE FROM genres WHERE genre_id = $1;   -- game_genres rows are removed by CASCADE; games are kept
```

Names must be 2–50 characters and unique, ignoring case.

### 8.4 Cart (`cartController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** cart and totals | `GET /api/cart` | Logged in |
| **Create** (add) | `POST /api/cart` `{ "gameId": 5 }` | Logged in |
| **Delete** one item | `DELETE /api/cart/:gameId` | Logged in |
| **Delete** all items | `DELETE /api/cart` | Logged in |

```sql
INSERT INTO cart_items (user_id, game_id) VALUES ($1, $2)
  ON CONFLICT (user_id, game_id) DO NOTHING;          -- 0 rows inserted → 409 "already in your cart"
DELETE FROM cart_items WHERE user_id = $1 AND game_id = $2;
-- Totals are calculated in SQL from the view
SELECT COUNT(*) AS item_count, SUM(c.price) AS subtotal,
       SUM(c.price - c.final_price) AS discount, SUM(c.final_price) AS total
FROM cart_items ci JOIN v_game_catalog c ON c.game_id = ci.game_id WHERE ci.user_id = $1;
```

**Rules:**
- The game must exist.
- You can't add a game you already own: `409`.
- No duplicates, enforced by UNIQUE `(user_id, game_id)`.

### 8.5 Orders and checkout (`orderController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Create** (checkout) | `POST /api/orders/checkout` | Logged in |
| **Read** my orders | `GET /api/orders` | Logged in |
| **Read** one order | `GET /api/orders/:id` | Its owner, or an admin |
| **Read** all orders | `GET /api/admin/orders?status=completed` | Admin |

Checkout runs as **one database transaction**. Either every step happens, or `ROLLBACK` undoes all of them:

```sql
BEGIN;
-- 1. Lock this user's cart rows (a double-click can't check out twice)
SELECT ci.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) AS final_price
FROM cart_items ci JOIN games g ON g.game_id = ci.game_id WHERE ci.user_id = $1 FOR UPDATE OF ci;
-- 2. Validate: the cart is not empty and the user doesn't already own any of these games
SELECT g.title FROM user_library l JOIN games g ON ... WHERE l.user_id = $1 AND l.game_id = ANY($2);
-- 3. Create the order
INSERT INTO orders (user_id, total_amount, order_status) VALUES ($1, $2, 'completed') RETURNING order_id;
-- 4. One order_items row per game, keeping the price actually paid
INSERT INTO order_items (order_id, game_id, purchase_price) VALUES ($1, $2, $3);
-- 5. Add each game to the library
INSERT INTO user_library (user_id, game_id, order_id, purchase_date) VALUES ($1, $2, $3, $4);
-- 6. Empty the cart and remove the bought games from the wishlist
DELETE FROM cart_items WHERE user_id = $1;
DELETE FROM wishlist  WHERE user_id = $1 AND game_id = ANY($2::int[]);
COMMIT;
```

Orders are never edited or deleted through the app; they are permanent sales history. If you ever need to mark a refund, do it in SQL:

```sql
UPDATE orders SET order_status = 'refunded' WHERE order_id = 12;
```

### 8.6 Library (`libraryController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** owned games | `GET /api/library?search=&genre=&sort=recent\|title` | Logged in |

Library rows are **created only by checkout**. There is no endpoint for adding or removing them by hand. Every query starts with `WHERE l.user_id = $1`, so a user can only ever see their own games.

### 8.7 Wishlist (`wishlistController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** | `GET /api/wishlist` | Logged in |
| **Create** | `POST /api/wishlist` `{ "gameId": 5 }` | Logged in |
| **Delete** | `DELETE /api/wishlist/:gameId` | Logged in |

```sql
INSERT INTO wishlist (user_id, game_id) VALUES ($1, $2) ON CONFLICT (user_id, game_id) DO NOTHING;
DELETE FROM wishlist WHERE user_id = $1 AND game_id = $2;
```

**Rules:**
- No duplicates.
- You can't wishlist a game you own.
- "Add to cart" from the wishlist page calls `POST /api/cart`.

### 8.8 Reviews (`reviewController.js`)

| Operation | Endpoint | Who |
|---|---|---|
| **Read** a game's reviews, average and star counts | `GET /api/games/:id/reviews` | Anyone |
| **Read** my reviews | `GET /api/reviews/mine` | Logged in |
| **Create** | `POST /api/games/:id/reviews` `{ "rating": 5, "review_text": "..." }` | Logged in **and owns the game** |
| **Update** | `PUT /api/reviews/:id` | The review's author only |
| **Delete** | `DELETE /api/reviews/:id` | The author, or an admin (moderation) |

```sql
INSERT INTO reviews (user_id, game_id, rating, review_text) VALUES ($1, $2, $3, $4)
  ON CONFLICT (user_id, game_id) DO NOTHING RETURNING review_id;     -- one review per game
UPDATE reviews SET rating = $1, review_text = $2 WHERE review_id = $3;  -- trigger sets updated_at
DELETE FROM reviews WHERE review_id = $1;
-- The average is always calculated, never stored
SELECT ROUND(AVG(rating)::numeric, 2) AS avg_rating, COUNT(*) AS review_count,
       COUNT(*) FILTER (WHERE rating = 5) AS five, ... FROM reviews WHERE game_id = $1;
```

### 8.9 Admin dashboard (`adminController.js`)

`GET /api/admin/dashboard` runs five read-only aggregate queries at the same time:

1. Totals: users, games, orders, units sold, revenue, revenue in the last 30 days, average order value.
2. Revenue per day for 30 days. It uses `GENERATE_SERIES` with a `LEFT JOIN`, so days with no sales show as 0.
3. Top 5 games.
4. Sales by genre.
5. The 5 most recent orders.

Every admin route uses the `requireAdmin` middleware, so regular users get `403`.

### CRUD summary

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Users | register | login, me, admin list | profile, password, role | — (protected history) |
| Games | admin | public | admin | admin (unsold only) |
| Genres | admin | public | admin | admin |
| Cart items | user | user | — | user (one or all) |
| Orders and order items | checkout | user (own), admin (all) | SQL only (status) | — (permanent) |
| Library | checkout | user (own) | — | — |
| Wishlist | user | user | — | user |
| Reviews | owner of the game | public | author | author or admin |
| Developers and publishers | automatic, from the admin game form | public | — | — |

---

## 9. API reference

Base URL:
- Live: `https://gamevault-kappa-virid.vercel.app/api`
- Local: `http://localhost:5000/api`

🔒 means the endpoint needs `Authorization: Bearer <token>`. 👑 means it also needs an admin account.

| Method | Path | Auth | Body or query |
|---|---|---|---|
| GET | `/health` | — | — |
| POST | `/auth/register` | — | `{ username, email, password }` |
| POST | `/auth/login` | — | `{ login, password }` (login can be a username or an email) |
| GET | `/auth/me` | 🔒 | — |
| PUT | `/auth/me` | 🔒 | `{ display_name?, bio?, avatar_url?, current_password?, new_password? }` |
| GET | `/games` | — | `?search&genre&minPrice&maxPrice&category&sort&page&limit` |
| GET | `/games/:id` | optional | — |
| POST | `/games` | 👑 | `{ title, description, developer_name, publisher_name, release_date, price, discount_percentage?, cover_image, banner_image, is_featured?, genre_ids[], screenshots[]?, requirements? }` |
| PUT | `/games/:id` | 👑 | any of the fields above |
| DELETE | `/games/:id` | 👑 | — |
| GET | `/developers`, `/publishers` | — | — |
| GET | `/genres` | — | — |
| POST | `/genres` | 👑 | `{ genre_name }` |
| PUT | `/genres/:id` | 👑 | `{ genre_name }` |
| DELETE | `/genres/:id` | 👑 | — |
| GET | `/cart` | 🔒 | — |
| POST | `/cart` | 🔒 | `{ gameId }` |
| DELETE | `/cart/:gameId` | 🔒 | — |
| DELETE | `/cart` | 🔒 | — |
| POST | `/orders/checkout` | 🔒 | — |
| GET | `/orders` | 🔒 | — |
| GET | `/orders/:id` | 🔒 | — |
| GET | `/library` | 🔒 | `?search&genre&sort=recent\|title` |
| GET | `/wishlist` | 🔒 | — |
| POST | `/wishlist` | 🔒 | `{ gameId }` |
| DELETE | `/wishlist/:gameId` | 🔒 | — |
| GET | `/games/:id/reviews` | — | — |
| POST | `/games/:id/reviews` | 🔒 | `{ rating (1–5), review_text }` |
| GET | `/reviews/mine` | 🔒 | — |
| PUT | `/reviews/:id` | 🔒 | `{ rating, review_text }` |
| DELETE | `/reviews/:id` | 🔒 | — |
| GET | `/admin/dashboard` | 👑 | — |
| GET | `/admin/users` | 👑 | `?search` |
| PATCH | `/admin/users/:id/role` | 👑 | `{ role: "user" \| "admin" }` |
| GET | `/admin/orders` | 👑 | `?status` |

---

## 10. Calling the API yourself

These examples use `curl` in **Git Bash**. To try them on your PC, swap the URL for `http://localhost:5000/api`.

```bash
API=https://gamevault-kappa-virid.vercel.app/api

# Public reads
curl "$API/health"
curl "$API/games?search=elden"
curl "$API/games?genre=RPG&category=specials&sort=price_asc"
curl "$API/genres"

# Log in and keep the token
TOKEN=$(curl -s -X POST "$API/auth/login" -H "Content-Type: application/json" \
  -d '{"login":"alex_gamer","password":"Password@123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).data.token")

# Authenticated calls
curl "$API/cart" -H "Authorization: Bearer $TOKEN"
curl -X POST "$API/wishlist" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"gameId":25}'
curl -X DELETE "$API/wishlist/25" -H "Authorization: Bearer $TOKEN"
```

In the browser, you can watch every call the app makes under **DevTools (F12) → Network → Fetch/XHR**.

---

## 11. Useful SQL queries

Run these in pgAdmin, psql or the Neon SQL Editor.

```sql
-- Catalog with calculated prices and ratings
SELECT game_id, title, price, discount_percentage, final_price, avg_rating, review_count, sales_count, genres
FROM v_game_catalog ORDER BY title;

-- Row counts for every table
SELECT 'users' t, COUNT(*) FROM users UNION ALL SELECT 'games', COUNT(*) FROM games
UNION ALL SELECT 'orders', COUNT(*) FROM orders UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'user_library', COUNT(*) FROM user_library UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'wishlist', COUNT(*) FROM wishlist UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items;

-- Who owns what
SELECT u.username, g.title, l.purchase_date
FROM user_library l JOIN users u USING (user_id) JOIN games g USING (game_id)
ORDER BY u.username, l.purchase_date;

-- Orders with their items
SELECT o.order_id, u.username, o.created_at, g.title, oi.purchase_price, o.total_amount
FROM orders o JOIN users u USING (user_id)
JOIN order_items oi USING (order_id) JOIN games g USING (game_id)
ORDER BY o.order_id;

-- Revenue per game
SELECT g.title, COUNT(*) AS units, SUM(oi.purchase_price) AS revenue
FROM order_items oi JOIN games g USING (game_id) GROUP BY g.title ORDER BY revenue DESC;

-- Reviews with author and game
SELECT g.title, u.username, r.rating, LEFT(r.review_text, 60) AS excerpt, r.updated_at
FROM reviews r JOIN users u USING (user_id) JOIN games g USING (game_id) ORDER BY r.updated_at DESC;

-- Games in each genre (the many-to-many in action)
SELECT ge.genre_name, STRING_AGG(g.title, ', ' ORDER BY g.title) AS games
FROM genres ge JOIN game_genres gg USING (genre_id) JOIN games g USING (game_id) GROUP BY ge.genre_name;

-- Users with no purchases yet
SELECT u.username FROM users u LEFT JOIN orders o USING (user_id) WHERE o.order_id IS NULL;
```

**Quick admin fixes in SQL.** Prefer the admin dashboard when it can do the job.

```sql
-- Put a game on sale
UPDATE games SET discount_percentage = 40 WHERE title = 'Hades';
-- Feature a game in the home-page carousel
UPDATE games SET is_featured = TRUE WHERE title = 'Minecraft';
-- Make someone an admin
UPDATE users SET role = 'admin' WHERE username = 'maya_plays';
```

**See the constraints at work.** Each of these is refused by the database:

```sql
INSERT INTO reviews (user_id, game_id, rating, review_text) VALUES (2, 1, 6, 'x');    -- CHECK: rating 1–5
INSERT INTO users (username, email, password_hash) VALUES ('admin', 'x@y.z', 'h');    -- UNIQUE username
DELETE FROM games WHERE title = 'Cyberpunk 2077';                                     -- FK RESTRICT (sold)
```

---

## 12. Deploying changes

Vercel is **not** connected to GitHub, so pushing doesn't deploy. Both steps are needed:

```bash
# 1. Save to GitHub
git add -A
git commit -m "Describe the change"
git push origin main

# 2. Deploy to the live site, from the project root
npx vercel deploy --prod
```

The deploy takes about a minute, and the live URL updates when it finishes. To deploy automatically on every push instead, run `npx vercel git connect` once, or use **Vercel → gamevault → Settings → Git → Connect** and choose `Harvey-Bui/GameVault`.

**After changing `database/schema.sql` or `seed.sql`,** reseed the cloud database too (see [section 7](#7-accessing-and-managing-the-cloud-database-neon)). The schema script drops and recreates every table, so live data is lost. For a small change on live data, run a one-off `ALTER TABLE …` in the Neon SQL Editor instead.

**Roll back a bad deploy:** go to Vercel → gamevault → **Deployments**, open the last good one, then choose **⋯ → Promote to Production**.

---

## 13. Common maintenance tasks

| Task | How |
|---|---|
| Add, edit or delete a game | Log in as admin, then **Admin → Games**. Developers and publishers are created automatically |
| Add or rename a genre | **Admin → Genres** |
| Make a user an admin | **Admin → Users → Make admin** (or **Make user** to undo), or the SQL in section 11 |
| Change the admin password | Log in as admin, then **Profile → Settings → Change password** |
| Rotate `JWT_SECRET` (logs everyone out) | `npx vercel env rm JWT_SECRET production`, then `npx vercel env add JWT_SECRET production`, then `npx vercel deploy --prod` |
| Add a new API endpoint | Write a controller function in `backend/src/controllers/`, register it in `backend/src/routes/index.js`, add a client function in `frontend/src/services/api.js`, then call it from a page |
| Add a column | Add it to `database/schema.sql` (and `seed.sql` if needed). For live data, run `ALTER TABLE … ADD COLUMN …` in Neon. Then update the SQL in the matching controller or service |
| Update dependencies | Run `npm outdated`, then `npm update` in `backend/` and in `frontend/`. Then run the tests (section 14) |
| See live server errors | Vercel → gamevault → **Logs**, or `npx vercel logs https://gamevault-kappa-virid.vercel.app` |
| Change the brand logo | Edit `frontend/src/assets/logo-mark.svg` and `frontend/public/favicon.svg` |

---

## 14. Testing

The automated end-to-end API test makes about 40 real HTTP calls covering auth, catalog, cart, checkout, library, wishlist, reviews, admin, permissions and constraint errors.

```bash
# Against your local API (start it first with npm run dev)
cd backend && npm run test:api

# Against the live site
API_URL=https://gamevault-kappa-virid.vercel.app/api npm run test:api
```

The test creates a throw-away user and order. Afterwards, reseed if you want clean demo data. That applies to the cloud database too; then change the admin password again.

The manual feature checklist is in [`testing-checklist.md`](testing-checklist.md).

---

## 15. Troubleshooting

| Symptom | Fix |
|---|---|
| `JWT_SECRET is missing` on start | Create `backend/.env` from `.env.example` and set `JWT_SECRET` |
| `password authentication failed for user "postgres"` | Set `DB_PASSWORD` in `backend/.env` to your PostgreSQL password |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL isn't running. Open **Services** (Win+R → `services.msc`) and start `postgresql-x64-17` |
| `Cannot find module 'pg'` (or another module) | Run `npm install` in that folder |
| Website says it can't reach the server | Start the backend (`npm run dev` in `backend`) on port 5000 |
| Port 5000 or 5173 is already in use | Close the other program, or change `PORT` and use `VITE_API_PROXY` |
| Logged out unexpectedly | The token expired (7 days) or `JWT_SECRET` changed. Log in again |
| `409` when deleting a game | Someone has bought it, and sales history is protected. Edit it instead |
| Live site shows errors after a deploy | Check Vercel **Logs**. Make sure `DATABASE_URL` and `JWT_SECRET` exist for Production. Promote the previous deployment if needed |
| Neon connection timeout | Free Neon databases go to sleep when idle, so the first request can take a few seconds. Retry |
| Images missing | `GameImage` shows a branded placeholder. Update the URL through **Admin → Games** |

---

## 16. Where to find things in the code

```
GameVault/
├── vercel.json                     Vercel services and routing
├── database/
│   ├── schema.sql                  tables, constraints, indexes, trigger, view
│   ├── seed.sql                    demo data (25 games, 5 users, orders, reviews ...)
│   └── erd.md                      Mermaid ERD + relationship notes
├── backend/
│   ├── src/app.js                  Express app (CORS, JSON, /api/health, routes, errors)
│   ├── src/server.js               starts the server locally
│   ├── src/config/env.js           reads environment variables
│   ├── src/config/db.js            pg pool, type parsers, withTransaction()
│   ├── src/routes/index.js         every endpoint → controller, with auth guards
│   ├── src/controllers/            auth, game, genre, cart, order, library, wishlist, review, admin
│   ├── src/services/gameService.js shared catalog queries
│   ├── src/middleware/auth.js      JWT authenticate / optionalAuth / requireAdmin
│   ├── src/middleware/errorHandler.js  turns errors (incl. PG codes) into JSON
│   ├── src/utils/                  ApiError, response helpers, Validator
│   ├── src/database/setup.js       npm run db:setup
│   └── tests/api.test.js           end-to-end API test
├── frontend/src/
│   ├── App.jsx                     routes (React Router)
│   ├── services/api.js             Axios client: one function per endpoint
│   ├── context/                    Auth, Cart, Toast, Confirm
│   ├── hooks/                      useFetch, useGameActions
│   ├── pages/                      13 pages (Home … AdminDashboard, NotFound)
│   ├── components/                 reusable UI (+ admin/)
│   ├── layouts/MainLayout.jsx      navbar + footer shell
│   └── assets/logo-mark.svg        brand logo
└── docs/
    ├── project-report.md / .pdf    university report
    ├── maintenance-guide.md / .pdf this guide
    ├── testing-checklist.md
    └── screenshots/
```
