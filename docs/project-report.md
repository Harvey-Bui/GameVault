# GameVault – Project Report
**A Steam-inspired digital game marketplace built on a relational database**

*Course: Database Systems · Stack: PostgreSQL · Node.js/Express · React*

---

## 1. Introduction and objectives

Digital storefronts such as Steam, GOG or the Epic Games Store are, underneath the artwork, large relational systems: a catalog of products, customers, carts, orders, ownership records and reviews, all tied together by keys and business rules. GameVault recreates that core in a form small enough to explain line by line.

**Objectives**

1. Design a normalized (3NF) PostgreSQL schema with primary keys, foreign keys, `UNIQUE` and `CHECK` constraints, indexes and deliberate delete behaviour.
2. Expose the data through a RESTful Express API that performs full CRUD with parameterized SQL, input validation, authentication and role-based authorization.
3. Use a database **transaction** for checkout so a purchase is all-or-nothing.
4. Build a polished React frontend in which every list, button and form reads from or writes to the database through the API.
5. Document the design (ERD, relationships, normalization) and verify every feature.

## 2. System overview

```
┌──────────────────────┐   HTTP/JSON   ┌───────────────────────────┐   SQL ($1,$2…)   ┌──────────────┐
│ React SPA (Vite)     │ ────────────▶ │ Express REST API          │ ───────────────▶ │ PostgreSQL   │
│ pages · components   │  Axios + JWT  │ routes → middleware →     │   node-postgres  │ 14 tables    │
│ Auth/Cart contexts   │ ◀──────────── │ controllers → services    │ ◀─────────────── │ 1 view       │
└──────────────────────┘               └───────────────────────────┘                  └──────────────┘
```

* **Presentation tier** – React components render data and call `services/api.js`. No catalog data is hard-coded in the frontend.
* **Application tier** – Express validates input, checks the JWT and role, runs SQL and returns a consistent JSON envelope.
* **Data tier** – PostgreSQL enforces integrity (keys, uniqueness, checks) and computes derived values (prices after discount, averages, totals).

Two user roles exist: **user** (shopper) and **admin** (store manager). Guests can browse but must log in to use the cart, wishlist, library or reviews.

## 3. Functional requirements

| ID | Requirement | Implemented in |
|---|---|---|
| FR1 | Browse games by section (featured, popular, new, specials, top rated, free) | `GET /api/games?category&sort` · `HomePage` |
| FR2 | Search by title; filter by genre, category, price; sort; paginate | `gameService.listGames` · `BrowsePage` |
| FR3 | View game details (all attributes, gallery, requirements, rating, reviews) | `GET /api/games/:id` · `GameDetailsPage` |
| FR4 | Register, log in, log out; hashed passwords; JWT; protected routes | `authController` · `middleware/auth.js` · `ProtectedRoute` |
| FR5 | Profile with username, email, profile info, purchase history, library, wishlist | `GET/PUT /api/auth/me`, `GET /api/orders` · `ProfilePage` |
| FR6 | Cart: add, remove, view, prices, subtotal, total; cannot buy owned games | `cartController` · `CartPage` |
| FR7 | Checkout: validate, create order + items, add to library, clear cart – in a transaction | `orderController.checkout` · `CheckoutPage` |
| FR8 | Library of owned games with search and filter | `GET /api/library` · `LibraryPage` |
| FR9 | Wishlist: add, remove, view, move to cart; no duplicates | `wishlistController` · `WishlistPage` |
| FR10 | Reviews: owners create, edit, delete; 1–5 rating; live average | `reviewController` · `ReviewSection` |
| FR11 | Admin: game CRUD, genre CRUD, view users, view orders, sales stats; role-based access | `adminController`, `gameController`, `genreController` · `AdminDashboardPage` |

**Non-functional:** parameterized SQL (no injection), consistent JSON responses, meaningful HTTP status codes, responsive layout (375 px phones to wide desktops), loading / empty / error states, confirmation dialogs for destructive actions.

## 4. Technology stack

| Layer | Choice | Why |
|---|---|---|
| Database | **PostgreSQL** | Mature relational engine with `CHECK` constraints, identity columns, arrays, `JSON_AGG`, `FILTER`, triggers and views |
| API | **Node.js + Express 5** | Small, explicit routing; Express 5 forwards errors from async handlers automatically |
| DB driver | **node-postgres (`pg`)** | Raw SQL with `$n` placeholders – the SQL is visible and explainable (no ORM magic) |
| Auth | **bcrypt** + **jsonwebtoken** | Salted adaptive password hashing; stateless signed tokens |
| UI | **React 19 + Vite + Tailwind CSS 4** | Component reuse, fast dev server, utility-first styling with a custom design-token theme |
| Routing / HTTP | **React Router 7**, **Axios** | Client-side pages; interceptors attach the JWT and normalise errors |
| Icons | **Lucide React** | Consistent open-source icon set |

## 5. Database design

### 5.1 Tables

The twelve tables from the brief were kept, and two tables plus one view were added to reach 3NF and support the required UI:

| Added table | Reason |
|---|---|
| `game_screenshots` | A game has many screenshots. Storing them in `games` would be a repeating group (violates 1NF). |
| `system_requirements` | Minimum/recommended specs are a set of attributes per (game, tier). A separate table keeps `games` free of 10 mostly-null columns and makes the tier explicit. |
| *(view)* `v_game_catalog` | One place that computes derived values so they are never stored. |

Small additions to the given columns: `users.display_name/bio/avatar_url` (profile information), `games.is_featured` (admin chooses carousel games), `user_library.order_id` (traceability from ownership back to the purchase).

### 5.2 Constraints

| Kind | Examples |
|---|---|
| Primary keys | `INTEGER GENERATED ALWAYS AS IDENTITY` on every entity table; composite PK `(game_id, genre_id)` on `game_genres` |
| Foreign keys | 18 FKs, every one with an explicit `ON DELETE` rule |
| Unique | `users.username`, `users.email`, `genres.genre_name`, `developers.developer_name`, `publishers.publisher_name`, `games.title`; `(user_id, game_id)` in `cart_items`, `wishlist`, `user_library`, `reviews`; `(order_id, game_id)` in `order_items`; `(game_id, tier)` in `system_requirements` |
| Check | `rating BETWEEN 1 AND 5`; `discount_percentage BETWEEN 0 AND 100`; `price >= 0`; `total_amount >= 0`; `role IN ('user','admin')`; `order_status IN (…)`; `tier IN ('minimum','recommended')`; username length; email shape |
| Types | Money is `NUMERIC(10,2)`; timestamps are `TIMESTAMPTZ`; release dates are `DATE` |

### 5.3 Delete behaviour (chosen deliberately)

| Parent → child | Rule | Reasoning |
|---|---|---|
| users → cart_items, wishlist, reviews, user_library | `CASCADE` | Personal data disappears with the account |
| users → orders | `RESTRICT` | Financial records must be kept; an account with orders cannot be silently deleted |
| games → order_items, user_library | `RESTRICT` | A game someone paid for cannot vanish from their library or from sales history. The API turns this into a clear `409` message. |
| games → cart_items, wishlist, reviews, game_genres, screenshots, requirements | `CASCADE` | Dependent data with no meaning without the game |
| genres → game_genres | `CASCADE` | Deleting a genre only removes the tag |
| developers / publishers → games | `RESTRICT` | Can't delete a studio that still has games |
| orders → order_items | `CASCADE` | Items belong to their order |
| orders → user_library.order_id | `SET NULL` | Ownership survives even if an order record were removed |

### 5.4 Indexes

PostgreSQL automatically indexes primary keys and `UNIQUE` columns. Extra indexes target the access paths the API actually uses: `LOWER(title)` (case-insensitive search), `release_date DESC` (New Releases), `price`, every FK used in joins (`games.developer_id`, `game_genres.genre_id`, `order_items.game_id`, `reviews.game_id`, `wishlist.game_id`, `user_library.game_id`), `orders (user_id, created_at DESC)` for purchase history and `game_screenshots (game_id, sort_order)`.

## 6. Entity Relationship Diagram

The complete ERD with all attributes is in [`database/erd.md`](../database/erd.md) (Mermaid, renders on GitHub and in VS Code).

```mermaid
erDiagram
    USERS ||--o{ CART_ITEMS : has
    USERS ||--o{ ORDERS : places
    USERS ||--o{ USER_LIBRARY : owns
    USERS ||--o{ WISHLIST : saves
    USERS ||--o{ REVIEWS : writes
    DEVELOPERS ||--o{ GAMES : develops
    PUBLISHERS ||--o{ GAMES : publishes
    GAMES ||--o{ GAME_GENRES : tagged
    GENRES ||--o{ GAME_GENRES : groups
    GAMES ||--o{ GAME_SCREENSHOTS : shows
    GAMES ||--o{ SYSTEM_REQUIREMENTS : requires
    GAMES ||--o{ CART_ITEMS : in
    GAMES ||--o{ ORDER_ITEMS : "sold as"
    GAMES ||--o{ USER_LIBRARY : "owned as"
    GAMES ||--o{ WISHLIST : wished
    GAMES ||--o{ REVIEWS : receives
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS |o--o{ USER_LIBRARY : grants
```

## 7. Relationships explained

**One-to-many (1:N)**
* *Developer → Games* and *Publisher → Games*: one studio makes many games; each game references exactly one developer and one publisher through a foreign key in `games`.
* *User → Orders*: a customer can place many orders; each order belongs to one user.
* *Order → Order items*: one order has one or more lines; each line belongs to one order.
* *Game → Screenshots* and *Game → System requirements*: a game owns several images and up to two requirement rows.

**Many-to-many (M:N)** – always resolved with a junction (associative) table:
* *Games ↔ Genres* via `game_genres`. A game has several genres (Hades is Action, Indie and RPG) and a genre has many games. The composite PK `(game_id, genre_id)` stops the same pair being stored twice.
* *Users ↔ Games* appears in four different senses, each its own junction table with extra attributes:
  * `cart_items` – "wants to buy now" (+ `added_at`)
  * `wishlist` – "wants to buy later" (+ `added_at`)
  * `user_library` – "owns" (+ `purchase_date`, `order_id`)
  * `reviews` – "has reviewed" (+ `rating`, `review_text`, timestamps)

  Each carries `UNIQUE (user_id, game_id)`, so a user can't have a game in the cart twice, own it twice or review it twice. These are enforced by the database, not just by application code.
* *Orders ↔ Games* via `order_items`, which also stores `purchase_price`.

## 8. Normalization

**First Normal Form** – every column holds one atomic value and there are no repeating groups. Genres, screenshots and requirement tiers, which are naturally lists, live in their own tables rather than as comma-separated strings or `screenshot1, screenshot2, …` columns.

**Second Normal Form** – every non-key attribute depends on the *whole* key. The only composite key is `game_genres (game_id, genre_id)`, which has no non-key attributes. Junction tables with surrogate keys (`cart_items`, `wishlist`, …) hold only attributes about that pairing (e.g. `added_at`, `rating`), never attributes of the game or the user alone.

**Third Normal Form** – no non-key attribute depends on another non-key attribute.
* Developer and publisher *names* would depend on each other through the game if stored in `games` (`game_id → developer_name`, and the same name repeated in many rows → update anomalies). They are extracted to `developers` / `publishers` and referenced by id.
* Genre names are stored once in `genres`.
* **Derived values are not stored.** `final_price` depends on `price` and `discount_percentage`; `avg_rating` and `review_count` depend on `reviews`; cart totals depend on cart rows. All are computed in `v_game_catalog` or in the query, so they can never become stale:

```sql
ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) AS final_price
ROUND(AVG(rating)::NUMERIC, 2)                            AS avg_rating
```

**Intentional, justified redundancy.** Two stored values look derivable but are *historical facts*, not derived data:
* `order_items.purchase_price` – the price actually paid. If an admin later changes a game's price or discount, past orders must not change.
* `orders.total_amount` – the amount charged at checkout, kept as an audit record (equal to the sum of its items at the time of the transaction).

## 9. CRUD implementation

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Users | `POST /auth/register` (`INSERT … RETURNING`) | `GET /auth/me`, `GET /admin/users` | `PUT /auth/me`, `PATCH /admin/users/:id/role` | (cascade rules defined; not exposed in UI by design) |
| Games | `POST /games` | `GET /games`, `GET /games/:id` | `PUT /games/:id` | `DELETE /games/:id` |
| Genres | `POST /genres` | `GET /genres` | `PUT /genres/:id` | `DELETE /genres/:id` |
| Cart | `POST /cart` | `GET /cart` | – | `DELETE /cart/:gameId`, `DELETE /cart` |
| Orders | `POST /orders/checkout` | `GET /orders`, `GET /orders/:id`, `GET /admin/orders` | – | – (financial history) |
| Library | (created by checkout) | `GET /library` | – | – |
| Wishlist | `POST /wishlist` | `GET /wishlist` | – | `DELETE /wishlist/:gameId` |
| Reviews | `POST /games/:id/reviews` | `GET /games/:id/reviews`, `GET /reviews/mine` | `PUT /reviews/:id` | `DELETE /reviews/:id` |
| Developers / publishers | upserted inside game create/update | `GET /developers`, `GET /publishers` | – | – |

**Example – creating a game (admin).** One transaction finds or creates the developer and publisher, inserts the game, then writes its genres, screenshots and requirements. If a genre id is invalid, everything is rolled back.

```sql
INSERT INTO developers (developer_name) VALUES ($1)
ON CONFLICT (developer_name) DO UPDATE SET developer_name = EXCLUDED.developer_name
RETURNING developer_id;
```

**Example – preventing duplicates with the database.**

```sql
INSERT INTO cart_items (user_id, game_id) VALUES ($1, $2)
ON CONFLICT (user_id, game_id) DO NOTHING;   -- rowCount = 0 → API returns 409
```

**Example – checkout transaction** (`backend/src/controllers/orderController.js`):

```sql
BEGIN;
SELECT ci.game_id, ROUND(g.price * (100 - g.discount_percentage) / 100.0, 2) AS final_price
  FROM cart_items ci JOIN games g ON g.game_id = ci.game_id
 WHERE ci.user_id = $1 FOR UPDATE OF ci;                  -- lock the cart (no double checkout)
-- validate: cart not empty, no game already in user_library
INSERT INTO orders (user_id, total_amount, order_status) VALUES ($1, $2, 'completed') RETURNING order_id;
INSERT INTO order_items (order_id, game_id, purchase_price) VALUES (...);   -- per game
INSERT INTO user_library (user_id, game_id, order_id, purchase_date) VALUES (...);
DELETE FROM cart_items WHERE user_id = $1;
DELETE FROM wishlist  WHERE user_id = $1 AND game_id = ANY($2);
COMMIT;   -- any error → ROLLBACK, nothing is saved
```

**Example – admin revenue for the last 30 days, including days with no sales.**

```sql
SELECT TO_CHAR(d.day, 'YYYY-MM-DD') AS day, COALESCE(SUM(o.total_amount), 0) AS revenue
FROM GENERATE_SERIES(CURRENT_DATE - INTERVAL '29 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
LEFT JOIN orders o ON o.created_at::date = d.day::date AND o.order_status = 'completed'
GROUP BY d.day ORDER BY d.day;
```

## 10. API architecture

```
request → cors → express.json → morgan (log)
        → routes/index.js
            → authenticate      (verify JWT, reload user from DB)
            → requireAdmin      (role check, 403 otherwise)
            → controller        (validate input → SQL via pg → sendSuccess)
        → errorHandler          (ApiError / PG error code → JSON error)
```

* **Layers.** `routes` (URL → handler), `middleware` (auth, errors), `controllers` (one per resource), `services` (shared catalog queries), `utils` (validation, error type, response helper), `config` (env + DB pool + `withTransaction`).
* **Security.** All SQL uses placeholders, so user input is never concatenated into SQL. Passwords are hashed with bcrypt (10 salt rounds); hashes are never returned. Login gives the same error for unknown user and wrong password. The JWT stores only `userId` and `role`, and the user is re-read from the database on each protected request so role changes apply immediately. Admin endpoints are protected on the server, not just hidden in the UI.
* **Validation.** A small `Validator` class collects every problem and returns them together (`400` with `details[]`). Database constraint violations are mapped to friendly messages (`23505` → 409 duplicate, `23503` → 409 referenced, `23514` → 400 out of range).
* **Consistent responses.** `{ success, data, message }` on success and `{ success:false, error:{ message, details } }` on failure.

## 11. Frontend

Reusable building blocks: `GameCard`, `GameShelf`, `HeroCarousel`, `Price`/`DiscountBadge`, `RatingStars`/`StarInput`, `Modal`, `ReviewSection`, `OrderSummary`, `StatusStates` (spinner, skeletons, empty, error), `ProtectedRoute`. Global state lives in four contexts: **Auth** (user + token), **Cart** (server-synced cart, badge count), **Toast** (notifications) and **Confirm** (promise-based confirmation dialog). The `useFetch` hook gives every page the same loading / error / retry behaviour; `useGameActions` centralises add-to-cart, wishlist and buy-now logic (including the redirect to login for guests).

### Screenshots

| | |
|---|---|
| ![Store](screenshots/01-home.jpg) Storefront with featured carousel and special offers | ![Details](screenshots/02-game-details.jpg) Game details: gallery, purchase box, requirements |
| ![Order](screenshots/03-order-confirmation.jpg) Order confirmation after the checkout transaction | ![Reviews](screenshots/04-reviews.jpg) Reviews with live average and distribution |
| ![Admin](screenshots/05-admin-edit-game.jpg) Admin: edit game form | ![Mobile](screenshots/06-mobile-home.jpg) Mobile layout (375 px) |

## 12. Challenges and solutions

| Challenge | Solution |
|---|---|
| Showing a final price and rating everywhere without storing derived data | Created the `v_game_catalog` view; every list query selects from it. |
| Preventing a user buying the same game twice, even with two fast clicks | Three layers: `UNIQUE(user_id, game_id)` on `user_library`, an ownership check before insert, and `SELECT … FOR UPDATE` on the cart inside the checkout transaction. |
| Partial purchases if something fails mid-checkout | `withTransaction()` helper: `BEGIN`, run all statements on one client, `COMMIT`, or `ROLLBACK` on any error. |
| Admins deleting games that customers already bought | `ON DELETE RESTRICT` on `order_items`/`user_library`; the API checks first and explains the `409`. |
| Prices changing after purchase | `order_items.purchase_price` snapshots the price paid. |
| Keeping developer/publisher names consistent when admins type them | Lookup tables with `UNIQUE` names and an `INSERT … ON CONFLICT` upsert, plus autocomplete in the form. |
| Postgres returns `NUMERIC` and `BIGINT` as strings | Registered `pg` type parsers so money and counts arrive as numbers and `DATE` stays `YYYY-MM-DD` (no timezone shift). |
| Reliable artwork | Used the official Steam CDN store assets (and Wikimedia Commons for Minecraft, which is not on Steam) and verified every URL returned HTTP 200; `GameImage` shows a branded fallback if a URL ever breaks. |
| Average rating with no reviews / days without sales | `COALESCE(…, 0)` and `GENERATE_SERIES` with a `LEFT JOIN`. |

## 13. Testing

* **Automated:** `backend/tests/api.test.js` – 40 end-to-end checks against the live API and database, all passing (see [`testing-checklist.md`](testing-checklist.md)).
* **Manual / browser:** the full shopper and admin journeys were exercised in a browser at desktop and 375 px mobile widths, including registration, login, add to cart / wishlist, checkout, library, reviewing and admin editing.

## 14. Conclusion

GameVault meets the brief: a working, attractive marketplace whose behaviour is driven entirely by a normalized PostgreSQL schema. The database does the heavy lifting: constraints guarantee no duplicate ownership, valid ratings and safe deletes; a view supplies derived values; a transaction makes checkout atomic. The API stays thin and readable, and the React frontend turns it into a storefront that works on phones and desktops.

**Possible extensions:** refunds that remove library entries (the `order_status` values already allow it), gifting (a library row with `order_id = NULL`), full-text search with `tsvector`, tags and user-generated collections, and pagination for reviews.
