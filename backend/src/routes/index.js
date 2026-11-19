// All API routes in one place so the full REST surface is easy to read.
// Express 5 forwards errors thrown in async handlers to the error middleware.
const { Router } = require('express');
const { authenticate, optionalAuth, requireAdmin } = require('../middleware/auth');
const auth = require('../controllers/authController');
const games = require('../controllers/gameController');
const genres = require('../controllers/genreController');
const cart = require('../controllers/cartController');
const orders = require('../controllers/orderController');
const library = require('../controllers/libraryController');
const wishlist = require('../controllers/wishlistController');
const reviews = require('../controllers/reviewController');
const admin = require('../controllers/adminController');

const router = Router();
const adminOnly = [authenticate, requireAdmin];

// ---- Authentication ----
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', authenticate, auth.me);
router.put('/auth/me', authenticate, auth.updateMe);

// ---- Games (read: public, write: admin) ----
router.get('/games', games.list);
router.get('/games/:id', optionalAuth, games.getOne);
router.post('/games', adminOnly, games.create);
router.put('/games/:id', adminOnly, games.update);
router.delete('/games/:id', adminOnly, games.remove);
router.get('/developers', games.listDevelopers);
router.get('/publishers', games.listPublishers);

// ---- Genres ----
router.get('/genres', genres.list);
router.post('/genres', adminOnly, genres.create);
router.put('/genres/:id', adminOnly, genres.update);
router.delete('/genres/:id', adminOnly, genres.remove);

// ---- Cart ----
router.get('/cart', authenticate, cart.getCart);
router.post('/cart', authenticate, cart.addToCart);
router.delete('/cart', authenticate, cart.clearCart);
router.delete('/cart/:gameId', authenticate, cart.removeFromCart);

// ---- Orders ----
router.post('/orders/checkout', authenticate, orders.checkout);
router.get('/orders', authenticate, orders.listMine);
router.get('/orders/:id', authenticate, orders.getOne);

// ---- Library ----
router.get('/library', authenticate, library.getLibrary);

// ---- Wishlist ----
router.get('/wishlist', authenticate, wishlist.getWishlist);
router.post('/wishlist', authenticate, wishlist.addToWishlist);
router.delete('/wishlist/:gameId', authenticate, wishlist.removeFromWishlist);

// ---- Reviews ----
router.get('/games/:id/reviews', reviews.listForGame);
router.post('/games/:id/reviews', authenticate, reviews.create);
router.get('/reviews/mine', authenticate, reviews.listMine);
router.put('/reviews/:id', authenticate, reviews.update);
router.delete('/reviews/:id', authenticate, reviews.remove);

// ---- Admin ----
router.get('/admin/dashboard', adminOnly, admin.dashboard);
router.get('/admin/users', adminOnly, admin.users);
router.patch('/admin/users/:id/role', adminOnly, admin.setRole);
router.get('/admin/orders', adminOnly, admin.orders);

module.exports = router;
