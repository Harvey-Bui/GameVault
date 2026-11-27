# GameVault – Final Testing Checklist

Environment used: Windows 11 · Node.js 24 · PostgreSQL 17 · Chromium-based browser.
Legend: ✅ passed · **A** = covered by the automated API test (`npm run test:api`, 40/40 passing) · **B** = verified manually in the browser.

## Database
| Check | Result | How |
|---|---|---|
| PostgreSQL connects successfully | ✅ | `GET /api/health`, server start-up log (A) |
| All 14 tables + view created by `schema.sql` | ✅ | `npm run db:setup` |
| Seed loads 25 games, 5 users, 9 orders, 19 library rows, 16 reviews, 9 wishlist rows, 2 cart rows | ✅ | setup output + row counts |
| Foreign keys enforced (sold game cannot be deleted → 409) | ✅ | A |
| `UNIQUE` prevents duplicate cart / wishlist / library / review rows | ✅ | A |
| `CHECK` rejects rating outside 1–5 | ✅ | A |
| Derived values (final price, avg rating, cart total) computed by SQL | ✅ | A (cart total assertion), B |

## Authentication
| Check | Result | How |
|---|---|---|
| Registration with validation errors for bad input | ✅ | A, B |
| Duplicate username/email rejected | ✅ | A |
| Password stored as bcrypt hash, never returned | ✅ | A |
| Login with username and with email | ✅ | A, B |
| Wrong password rejected (401) | ✅ | A |
| Protected endpoints reject missing token (401) | ✅ | A |
| Protected pages redirect guests to login, then back | ✅ | B |
| Logout clears the session | ✅ | B |
| Profile update and password change | ✅ | A (profile), B |

## Catalog
| Check | Result | How |
|---|---|---|
| Home page sections load from the database | ✅ | B |
| Search by title (case-insensitive) | ✅ | A, B |
| Filter by genre, price, category; sort; pagination | ✅ | A, B |
| Game details: genres, gallery, requirements, rating, reviews | ✅ | A, B |
| Unknown game → 404 page; invalid id → 400 | ✅ | A |

## Cart, checkout, library, wishlist
| Check | Result | How |
|---|---|---|
| Add to cart / duplicate rejected / remove / empty | ✅ | A, B |
| Cannot add an owned game | ✅ | A |
| Subtotal, discount and total correct | ✅ | A, B |
| Empty-cart checkout rejected | ✅ | A |
| Checkout creates order + order items + library rows, clears cart, removes from wishlist | ✅ | A, B |
| Order confirmation page and order history | ✅ | A, B |
| Library shows only the user's games; search and genre filter | ✅ | A, B |
| Wishlist add / duplicate rejected / remove / add to cart | ✅ | A, B |

## Reviews
| Check | Result | How |
|---|---|---|
| Non-owner cannot review (403) | ✅ | A, B |
| Create review; average and count update | ✅ | A, B |
| Second review on the same game rejected (409) | ✅ | A |
| Edit own review | ✅ | A |
| Another user cannot edit my review (403) | ✅ | A |
| Delete review | ✅ | A |

## Admin
| Check | Result | How |
|---|---|---|
| Regular user blocked from admin API (403) and admin page | ✅ | A, B |
| Dashboard statistics and 30-day revenue | ✅ | A, B |
| Game create / update (partial) / delete | ✅ | A, B (edit form) |
| Genre create / duplicate rejected / rename / delete | ✅ | A |
| View users and orders | ✅ | A |

## Frontend / integration
| Check | Result | How |
|---|---|---|
| Frontend ↔ backend communication through the Vite proxy | ✅ | B |
| Loading states, empty states, error states with retry | ✅ | B |
| Toast notifications and confirmation dialogs | ✅ | B |
| Production build (`npm run build`) succeeds | ✅ | build log |
| Desktop layout (~1000–1400 px) – no horizontal overflow | ✅ | B |
| Mobile layout (375 px) – no horizontal overflow, mobile menu | ✅ | B |

## Issues found during testing (fixed)
| Issue | Fix |
|---|---|
| Navbar overflowed by ~30 px at ~1000 px width | Inline search moved to ≥1280 px; a full-width search row is shown under the bar below that |
| Discounted price row pushed the cart button out of small cards on phones | Removed the duplicate badge from card price rows; prices wrap |
| Carousel dots overlapped the price on phones | Dots move to the top-right on small screens |
| A layout effect returned a value, which React treated as a cleanup function | Effects now use block bodies |
