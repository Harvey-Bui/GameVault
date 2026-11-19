# GameVault – Entity Relationship Diagram

The diagram below is written in [Mermaid](https://mermaid.js.org/) and renders automatically on GitHub and in VS Code (with the *Markdown Preview Mermaid Support* extension).

```mermaid
erDiagram
    USERS ||--o{ CART_ITEMS : "has in cart"
    USERS ||--o{ ORDERS : places
    USERS ||--o{ USER_LIBRARY : owns
    USERS ||--o{ WISHLIST : saves
    USERS ||--o{ REVIEWS : writes

    DEVELOPERS ||--o{ GAMES : develops
    PUBLISHERS ||--o{ GAMES : publishes

    GAMES ||--o{ GAME_GENRES : "classified as"
    GENRES ||--o{ GAME_GENRES : groups
    GAMES ||--o{ GAME_SCREENSHOTS : shows
    GAMES ||--o{ SYSTEM_REQUIREMENTS : requires

    GAMES ||--o{ CART_ITEMS : "added to"
    GAMES ||--o{ ORDER_ITEMS : "sold as"
    GAMES ||--o{ USER_LIBRARY : "owned as"
    GAMES ||--o{ WISHLIST : "wished as"
    GAMES ||--o{ REVIEWS : receives

    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS |o--o{ USER_LIBRARY : grants

    USERS {
        int user_id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar role "user | admin"
        varchar display_name
        varchar bio
        text avatar_url
        timestamptz created_at
    }
    DEVELOPERS {
        int developer_id PK
        varchar developer_name UK
    }
    PUBLISHERS {
        int publisher_id PK
        varchar publisher_name UK
    }
    GAMES {
        int game_id PK
        varchar title UK
        text description
        int developer_id FK
        int publisher_id FK
        date release_date
        numeric price "NUMERIC(10,2) >= 0"
        smallint discount_percentage "0..100"
        text cover_image
        text banner_image
        boolean is_featured
        timestamptz created_at
    }
    GENRES {
        int genre_id PK
        varchar genre_name UK
    }
    GAME_GENRES {
        int game_id PK,FK
        int genre_id PK,FK
    }
    GAME_SCREENSHOTS {
        int screenshot_id PK
        int game_id FK
        text image_url
        smallint sort_order
    }
    SYSTEM_REQUIREMENTS {
        int requirement_id PK
        int game_id FK
        varchar tier "minimum | recommended"
        varchar os
        varchar processor
        varchar memory
        varchar graphics
        varchar storage
    }
    CART_ITEMS {
        int cart_item_id PK
        int user_id FK
        int game_id FK
        timestamptz added_at
    }
    ORDERS {
        int order_id PK
        int user_id FK
        numeric total_amount
        varchar order_status
        timestamptz created_at
    }
    ORDER_ITEMS {
        int order_item_id PK
        int order_id FK
        int game_id FK
        numeric purchase_price
    }
    USER_LIBRARY {
        int library_id PK
        int user_id FK
        int game_id FK
        int order_id FK "nullable"
        timestamptz purchase_date
    }
    WISHLIST {
        int wishlist_id PK
        int user_id FK
        int game_id FK
        timestamptz added_at
    }
    REVIEWS {
        int review_id PK
        int user_id FK
        int game_id FK
        smallint rating "1..5"
        text review_text
        timestamptz created_at
        timestamptz updated_at
    }
```

## Relationships

| Relationship | Type | Implemented by | On delete |
|---|---|---|---|
| developers → games | One-to-many | `games.developer_id` FK | RESTRICT (cannot delete a studio that still has games) |
| publishers → games | One-to-many | `games.publisher_id` FK | RESTRICT |
| games ↔ genres | **Many-to-many** | junction table `game_genres` with composite PK `(game_id, genre_id)` | CASCADE both sides |
| games → game_screenshots | One-to-many | `game_screenshots.game_id` | CASCADE |
| games → system_requirements | One-to-many (max 2: minimum/recommended) | `UNIQUE(game_id, tier)` | CASCADE |
| users → orders | One-to-many | `orders.user_id` | RESTRICT (keep financial history) |
| orders → order_items | One-to-many (at least one item) | `order_items.order_id` | CASCADE |
| games → order_items | One-to-many | `order_items.game_id` | RESTRICT (a sold game cannot be deleted) |
| users ↔ games via **cart_items** | Many-to-many | `UNIQUE(user_id, game_id)` | CASCADE |
| users ↔ games via **wishlist** | Many-to-many | `UNIQUE(user_id, game_id)` | CASCADE |
| users ↔ games via **user_library** | Many-to-many | `UNIQUE(user_id, game_id)` | user CASCADE, game RESTRICT |
| users ↔ games via **reviews** | Many-to-many (one review per user per game) | `UNIQUE(user_id, game_id)` + `CHECK(rating BETWEEN 1 AND 5)` | CASCADE |
| orders → user_library | One-to-many (optional) | `user_library.order_id` | SET NULL |

### Reading the diagram

* `||--o{` means **exactly one** on the left and **zero or more** on the right.
* `||--|{` means **exactly one** on the left and **one or more** on the right (an order always has items).
* `|o--o{` means **zero or one** on the left (a library entry may exist without an order, e.g. a gift).

### Derived (not stored) values

| Value | How it is computed |
|---|---|
| Final / sale price | `ROUND(price * (100 - discount_percentage) / 100, 2)` |
| Average rating | `AVG(reviews.rating)` grouped by game |
| Review count, sales count | `COUNT(*)` on `reviews` / `order_items` |
| Cart subtotal | `SUM(final price)` of the user's `cart_items` |

These are exposed through the `v_game_catalog` view so the API never stores stale aggregates.
