# GameVault 🎮
### *Discover. Play. Collect.*

GameVault is a full-stack digital game marketplace inspired by modern PC game storefronts. Users browse a catalog, search and filter games, manage a cart and wishlist, check out (simulated payment), build a personal library and review the games they own. Administrators manage the catalog and see live sales statistics.

It was built as a **university database systems project**: every piece of dynamic content is stored in a normalized **PostgreSQL** database and served through an **Express REST API** to a **React** frontend.

![Storefront](docs/screenshots/01-home.jpg)

**Live demo:** <https://gamevault-kappa-virid.vercel.app>

**Documents:**
- [Project report](docs/project-report.md) ([PDF](docs/project-report.pdf))
- [Maintenance guide](docs/maintenance-guide.md) ([PDF](docs/maintenance-guide.pdf)): every CRUD operation, the API, managing the local and cloud databases, deploying
- [Testing checklist](docs/testing-checklist.md)

---

## Table of contents
1. [Main features](#1-main-features)
2. [Technologies used](#2-technologies-used)
3. [Database architecture](#3-database-architecture)
4. [ERD](#4-entity-relationship-diagram)
5. [Installation](#5-installation)
6. [Database setup](#6-database-setup)
7. [Environment configuration](#7-environment-configuration)
8. [Running the backend](#8-running-the-backend)
9. [Running the frontend](#9-running-the-frontend)
10. [Demo credentials](#10-demo-credentials)
11. [API documentation](#11-api-documentation)
12. [Testing](#12-testing)
13. [Troubleshooting](#13-troubleshooting)
14. [Project structure](#14-project-structure)

---

## 1. Main features

| Area | What you can do |
|---|---|
| **Storefront** | Featured-games carousel, Special Offers, Popular, New Releases, Top Rated, Free to Play, browse-by-genre tiles |
| **Browse** | Search by title, filter by genre / category / price, sort (popular, newest, rating, price, discount, A–Z), pagination – all done in SQL |
| **Game details** | Banner, cover, description, genres, developer, publisher, release date, price & discount, live average rating, screenshot gallery with lightbox, minimum/recommended system requirements, reviews |
| **Accounts** | Register, log in (username or email), log out, JWT sessions, bcrypt-hashed passwords, editable profile, password change |
| **Cart** | Add / remove / empty, per-item prices, subtotal, discount and total computed in SQL, owned games cannot be added |
| **Checkout** | Simulated payment; one PostgreSQL **transaction** creates the order, order items and library entries, then clears the cart |
| **Library** | Only the logged-in user's games, with purchase date, developer, genres, search, genre filter and sort |
| **Wishlist** | Add / remove, no duplicates, move to cart, purchased games leave the wishlist automatically |
| **Reviews** | Owners only, 1–5 stars, one review per game, edit and delete, average rating and star distribution computed live |
| **Admin dashboard** | Revenue & order statistics, 30-day revenue chart, best sellers, revenue by genre, game CRUD, genre CRUD, user list with role management, all orders |
| **UX** | Dark responsive UI, loading skeletons, empty states, error states with retry, toast notifications, confirmation dialogs |

## 2. Technologies used

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router 7, Axios, Lucide React icons |
| Backend | Node.js (18+), Express 5, `pg` (node-postgres), JSON Web Tokens, bcrypt, CORS, morgan |
| Database | PostgreSQL (tested on 17; any version 13+ works) |
| Tooling | npm, VS Code, Git / GitHub |

No ORM is used: all SQL is hand-written and **parameterized** (`$1, $2, …`) so it is easy to read, explain and defend in a database course.

## 3. Database architecture

14 tables plus one view, normalized to **Third Normal Form**. Full DDL: [`database/schema.sql`](database/schema.sql). Sample data: [`database/seed.sql`](database/seed.sql).

| Table | Purpose |
|---|---|
| `users` | Accounts (`role` = `user` / `admin`), bcrypt `password_hash`, profile fields |
| `developers`, `publishers` | Studios stored once and referenced by games |
| `games` | Catalog: price, discount %, release date, artwork, featured flag |
| `genres` + `game_genres` | Many-to-many games ↔ genres (composite primary key) |
| `game_screenshots` | Gallery images (1 game → many images) |
| `system_requirements` | Minimum / recommended specs (`UNIQUE(game_id, tier)`) |
| `cart_items` | Shopping cart rows |
| `orders` + `order_items` | Purchase history; `purchase_price` keeps the price paid at that moment |
| `user_library` | Owned games (links back to the order that granted them) |
| `wishlist` | Saved games |
| `reviews` | Ratings 1–5 and text |
| `v_game_catalog` *(view)* | Adds derived `final_price`, `avg_rating`, `review_count`, `sales_count`, `genres[]` |

**Key constraints**
* Identity primary keys (`GENERATED ALWAYS AS IDENTITY`) on every table.
* `UNIQUE` on `username`, `email`, genre / developer / publisher names, and on `(user_id, game_id)` in `cart_items`, `wishlist`, `user_library` and `reviews` → no duplicates are possible.
* `CHECK`: `rating BETWEEN 1 AND 5`, `discount_percentage BETWEEN 0 AND 100`, `price >= 0`, `role IN ('user','admin')`, order status list, requirement tier list.
* Money uses `NUMERIC(10,2)` (exact decimal, never floating point).
* Deletion rules: user-owned rows (cart, wishlist, reviews) `CASCADE`; sales history (`order_items`, `user_library` → `games`, `orders` → `users`) is `RESTRICT` so financial records cannot be lost; `developers`/`publishers` `RESTRICT`.
* Indexes on `LOWER(title)`, `release_date`, `price`, all foreign keys used in joins.
* A trigger keeps `reviews.updated_at` current.
* **Calculated values are not stored** – final price, average rating, cart totals and sales counts are computed with SQL at query time.

## 4. Entity Relationship Diagram

The full diagram with every column, plus a table of relationships and delete rules, is in [`database/erd.md`](database/erd.md). Summary:

```mermaid
erDiagram
    USERS ||--o{ CART_ITEMS : has
    USERS ||--o{ ORDERS : places
    USERS ||--o{ USER_LIBRARY : owns
    USERS ||--o{ WISHLIST : saves
    USERS ||--o{ REVIEWS : writes
    DEVELOPERS ||--o{ GAMES : develops
    PUBLISHERS ||--o{ GAMES : publishes
    GAMES ||--o{ GAME_GENRES : "tagged"
    GENRES ||--o{ GAME_GENRES : groups
    GAMES ||--o{ GAME_SCREENSHOTS : shows
    GAMES ||--o{ SYSTEM_REQUIREMENTS : requires
    GAMES ||--o{ CART_ITEMS : "in"
    GAMES ||--o{ ORDER_ITEMS : "sold as"
    GAMES ||--o{ USER_LIBRARY : "owned as"
    GAMES ||--o{ WISHLIST : "wished"
    GAMES ||--o{ REVIEWS : receives
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS |o--o{ USER_LIBRARY : grants
```

## 5. Installation

**Prerequisites**
* [Node.js](https://nodejs.org/) 18 or newer (includes npm)
* [PostgreSQL](https://www.postgresql.org/download/) 13 or newer, running locally (the Windows installer sets up a service on port **5432** and asks you for a password for the `postgres` user – remember it)
* Git (optional, to clone)

```bash
git clone <your-repo-url> GameVault
cd GameVault
```

Install dependencies for both apps:

```bash
cd backend && npm install
```

```bash
cd frontend && npm install
```

## 6. Database setup

**Option A – one command (recommended).** After creating `backend/.env` (next section):

```bash
cd backend && npm run db:setup
```

This creates the `gamevault` database if it doesn't exist, runs `schema.sql` (drops and recreates all tables) and then `seed.sql`. You should see:

```
✔ Ran schema.sql
✔ Ran seed.sql
✔ Database ready: { games: '25', users: '5', orders: '9', reviews: '16' }
```

Run it again at any time to **reset** the demo data.

**Option B – psql / pgAdmin manually.**

```bash
psql -U postgres -c "CREATE DATABASE gamevault"
```

```bash
psql -U postgres -d gamevault -f database/schema.sql
```

```bash
psql -U postgres -d gamevault -f database/seed.sql
```

(In pgAdmin: create the database, open the Query Tool, and run the two files in that order.)

## 7. Environment configuration

Copy the example file and fill in your PostgreSQL password:

```bash
cp backend/.env.example backend/.env
```

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | API port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s) for CORS, comma-separated |
| `DB_HOST` / `DB_PORT` | `localhost` / `5432` | PostgreSQL server |
| `DB_NAME` | `gamevault` | Database name |
| `DB_USER` / `DB_PASSWORD` | `postgres` / – | PostgreSQL credentials |
| `JWT_SECRET` | – | **Required.** Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |

Generate a good secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The frontend needs no configuration in development (Vite proxies `/api` to `http://localhost:5000`). `frontend/.env.example` documents the optional `VITE_API_URL`.

## 8. Running the backend

```bash
cd backend && npm run dev
```

`npm run dev` restarts on file changes (`npm start` runs without watching). Expected output:

```
✔ Connected to PostgreSQL database "gamevault"
✔ GameVault API running at http://localhost:5000/api
```

Check it: open <http://localhost:5000/api/health>.

## 9. Running the frontend

In a **second** terminal:

```bash
cd frontend && npm run dev
```

Open <http://localhost:5173>. For a production build: `npm run build` (output in `frontend/dist`).

## 10. Demo credentials

| Role | Username | Email | Password | Has |
|---|---|---|---|---|
| **Admin** | `admin` | admin@gamevault.dev | `Admin@123` | Access to `/admin` |
| User | `alex_gamer` | alex@example.com | `Password@123` | 5 games, 3 orders, reviews, wishlist, 1 item in cart |
| User | `maya_plays` | maya@example.com | `Password@123` | 5 indie/sim games, 1 item in cart |
| User | `jordan_rpg` | jordan@example.com | `Password@123` | RPGs, wishlist |
| User | `sam_speedrun` | sam@example.com | `Password@123` | Soulslikes, wishlist |

You can log in with either the username or the email. These are demo accounts for a local install only.

## 11. API documentation

Base URL: `http://localhost:5000/api`. Protected routes need the header `Authorization: Bearer <token>` (returned by login/register).

**Response format (every endpoint)**

```json
{ "success": true, "data": { ... }, "message": "optional" }
{ "success": false, "error": { "message": "Validation failed", "details": ["Price is required"] } }
```

Status codes: `200` OK · `201` created · `400` invalid input · `401` not logged in / bad token · `403` not allowed · `404` not found · `409` conflict (duplicate, already owned, game has sales) · `500` server error.

### Authentication
| Method | Endpoint | Auth | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | – | `{ username, email, password }` → `{ user, token }` |
| POST | `/auth/login` | – | `{ login, password }` (`login` = username or email) → `{ user, token }` |
| GET | `/auth/me` | User | Profile + counts (library, wishlist, cart, orders, reviews, total spent) |
| PUT | `/auth/me` | User | `{ display_name?, bio?, avatar_url?, current_password?, new_password? }` |

### Games
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/games` | – | Query: `search`, `genre` (name or id), `category` (`featured`, `specials`, `free`, `new`), `minPrice`, `maxPrice`, `sort` (`popular`, `newest`, `oldest`, `rating`, `price_asc`, `price_desc`, `discount`, `title`), `page`, `limit` → `{ games, pagination }` |
| GET | `/games/:id` | Optional | Full details incl. `genre_list`, `screenshots`, `requirements`; with a token also `user_state { owned, in_cart, in_wishlist }` |
| POST | `/games` | Admin | `{ title, description, developer_name, publisher_name, release_date, price, discount_percentage, cover_image, banner_image, is_featured, genre_ids[], screenshots[], requirements{minimum, recommended} }` |
| PUT | `/games/:id` | Admin | Same fields, all optional (only sent fields change) |
| DELETE | `/games/:id` | Admin | `409` if the game has ever been purchased |
| GET | `/developers`, `/publishers` | – | Lists with game counts (admin form autocomplete) |

### Genres
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/genres` | – | With `game_count` |
| POST | `/genres` | Admin | `{ genre_name }` (case-insensitive unique) |
| PUT | `/genres/:id` | Admin | `{ genre_name }` |
| DELETE | `/genres/:id` | Admin | Removes the tag from games (CASCADE on `game_genres`) |

### Cart
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/cart` | User | `{ items[], summary { item_count, subtotal, discount, total } }` |
| POST | `/cart` | User | `{ gameId }` – `409` if already in cart or already owned |
| DELETE | `/cart/:gameId` | User | Remove one game |
| DELETE | `/cart` | User | Empty the cart |

### Orders
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| POST | `/orders/checkout` | User | Transactional purchase of the whole cart → order with items |
| GET | `/orders` | User | The user's purchase history |
| GET | `/orders/:id` | User | Owner or admin only |

### Library & wishlist
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/library` | User | Query: `search`, `genre`, `sort` (`recent`, `title`) |
| GET | `/wishlist` | User | Includes `in_cart` flag |
| POST | `/wishlist` | User | `{ gameId }` – `409` if duplicate or owned |
| DELETE | `/wishlist/:gameId` | User | |

### Reviews
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/games/:id/reviews` | – | `{ reviews[], stats { avg_rating, review_count, five … one } }` |
| POST | `/games/:id/reviews` | User | `{ rating 1–5, review_text }` – must own the game; one per game |
| GET | `/reviews/mine` | User | The user's reviews |
| PUT | `/reviews/:id` | Owner | `{ rating, review_text }` |
| DELETE | `/reviews/:id` | Owner / Admin | |

### Admin
| Method | Endpoint | Auth | Notes |
|---|---|---|---|
| GET | `/admin/dashboard` | Admin | Totals, 30-day daily revenue, top games, revenue by genre, recent orders |
| GET | `/admin/users` | Admin | Query `search`; per-user library/order/review counts and total spent |
| PATCH | `/admin/users/:id/role` | Admin | `{ role: 'user' | 'admin' }` (cannot change your own role) |
| GET | `/admin/orders` | Admin | Query `status`; every order with customer and game titles |

### Health
`GET /health` → database time and name (proves the DB connection).

## 12. Testing

An automated end-to-end API test (40 checks: catalog, auth, cart, checkout transaction, library, wishlist, reviews, admin authorization, CRUD, constraint errors) uses only Node's built-in `fetch`:

```bash
cd backend && npm run test:api
```

Run it with the API running on a freshly seeded database. It creates its own throw-away user, so run `npm run db:setup` afterwards if you want pristine demo data again. The manual feature checklist is in [`docs/testing-checklist.md`](docs/testing-checklist.md).

## Deploying to Vercel

The repo deploys as one Vercel project using **services** (configured in [`vercel.json`](vercel.json)): `frontend/` is built with Vite and served at `/`, and `backend/` runs as an Express function that answers `/api/*`. The database is a free **Neon** Postgres connected through the Vercel Marketplace.

```bash
vercel link
```

```bash
vercel integration add neon --plan free_v3
```

```bash
vercel env add JWT_SECRET production
```

Load the tables and sample data into Neon (the integration writes `DATABASE_URL` to `.env.local`; the backend uses `DATABASE_URL` with SSL whenever it is set):

```bash
vercel env pull .env.local && cd backend && node --env-file=../.env.local src/database/setup.js
```

```bash
vercel deploy --prod
```

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| `password authentication failed for user "postgres"` | `DB_PASSWORD` in `backend/.env` doesn't match the password you chose when installing PostgreSQL. |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL isn't running. Windows: *Services → postgresql-x64-NN → Start*. macOS (Homebrew): `brew services start postgresql`. Linux: `sudo systemctl start postgresql`. |
| `JWT_SECRET is missing` | You didn't create `backend/.env` – copy it from `.env.example`. |
| Frontend shows *"Cannot reach the GameVault server"* | Start the backend (`npm run dev` in `backend`) and keep it on port 5000, or change the proxy target in `frontend/vite.config.js`. |
| `EADDRINUSE: :::5000` | Another program uses port 5000 (on macOS, AirPlay Receiver). Set `PORT=5001` in `backend/.env` and start Vite with `VITE_API_PROXY=http://localhost:5001 npm run dev`. |
| `bcrypt` fails to install | Use Node 18+ (prebuilt binaries). As a last resort, `npm install bcryptjs` and change the `require('bcrypt')` in `authController.js` to `require('bcryptjs')` – the API is identical. |
| `psql` is not recognized (Windows) | Use `npm run db:setup` instead, or add `C:\Program Files\PostgreSQL\<version>\bin` to PATH. |
| Images don't load | Artwork is loaded from the public Steam CDN, so an internet connection is required. Broken images show a branded placeholder. |
| "Game has been purchased and cannot be deleted" | Intended: `order_items` uses `ON DELETE RESTRICT` to protect sales history. Edit the game instead. |
| Logged out unexpectedly | The JWT expired (`JWT_EXPIRES_IN`) – log in again. |

## 14. Project structure

```
GameVault/
├── backend/
│   ├── src/
│   │   ├── config/        env.js (settings), db.js (pool + withTransaction)
│   │   ├── controllers/   auth, game, genre, cart, order, library, wishlist, review, admin
│   │   ├── database/      setup.js (creates + seeds the DB)
│   │   ├── middleware/    auth.js (JWT, admin guard), errorHandler.js
│   │   ├── routes/        index.js (every endpoint in one file)
│   │   ├── services/      gameService.js (shared catalog queries)
│   │   ├── utils/         ApiError, response helper, validators
│   │   ├── app.js         Express app
│   │   └── server.js      entry point
│   ├── tests/api.test.js  end-to-end API test
│   └── .env.example
├── frontend/
│   └── src/
│       ├── assets/        logo-mark.svg (brand logo, bundled by Vite)
│       ├── components/    Navbar, GameCard, HeroCarousel, GameShelf, Price, Rating, Modal, ReviewSection, admin/…
│       ├── context/       Auth, Cart, Toast, Confirm providers
│       ├── hooks/         useFetch, useGameActions
│       ├── layouts/       MainLayout
│       ├── pages/         Home, Browse, GameDetails, Login, Register, Cart, Checkout, OrderConfirmation,
│       │                  Library, Wishlist, Profile, AdminDashboard, NotFound
│       └── services/      api.js (Axios + one function per endpoint)
├── database/              schema.sql, seed.sql, erd.md
├── docs/                  project-report.md, testing-checklist.md, screenshots/
└── README.md
```

---

**Sample data note.** The catalog contains 25 games: all 20 suggested titles plus Civilization VI, Cities: Skylines, Rocket League, Phasmophobia and Euro Truck Simulator 2 (to cover the Strategy, Simulation, Sports and Horror genres). Artwork is hot-linked from the Steam CDN for educational, non-commercial use. *Minecraft* is not sold on Steam, so its cover, banner and screenshots come from Wikimedia Commons (official Mojang art, CC BY 3.0); all game names and images belong to their respective owners. GameVault's own name, logo and design are original.
