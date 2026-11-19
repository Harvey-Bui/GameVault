// End-to-end API test. Requires the API to be running (npm run dev) on a
// freshly seeded database (npm run db:setup).
//   Usage: npm run test:api            (default http://localhost:5000/api)
//          API_URL=http://host:port/api npm run test:api
// Uses only Node's built-in fetch and assert – no extra dependencies.
const assert = require('assert/strict');

const API = process.env.API_URL || 'http://localhost:5000/api';
let passed = 0;
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✔ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✖ ${name}\n      ${err.message}`);
  }
}

(async () => {
  const stamp = Date.now();
  const ctx = {};

  console.log('\nDatabase & catalog');
  await test('health check reaches PostgreSQL', async () => {
    const r = await call('GET', '/health');
    assert.equal(r.status, 200);
    assert.ok(r.body.data.db_time);
  });
  await test('lists games from the database', async () => {
    const r = await call('GET', '/games?limit=100');
    assert.equal(r.status, 200);
    assert.ok(r.body.data.games.length >= 20, 'expected at least 20 seeded games');
    ctx.games = r.body.data.games;
  });
  await test('search by title is case-insensitive', async () => {
    const r = await call('GET', '/games?search=elden');
    assert.equal(r.body.data.games[0].title, 'Elden Ring');
  });
  await test('filter by genre + price + specials', async () => {
    const r = await call('GET', '/games?genre=RPG&maxPrice=20&category=specials');
    assert.ok(r.body.data.games.length > 0);
    for (const g of r.body.data.games) {
      assert.ok(g.genres.includes('RPG'));
      assert.ok(g.final_price <= 20);
      assert.ok(g.discount_percentage > 0);
    }
  });
  await test('game details include genres, screenshots, requirements, rating', async () => {
    const r = await call('GET', `/games/${ctx.games[0].game_id}`);
    assert.equal(r.status, 200);
    assert.ok(r.body.data.screenshots.length > 0);
    assert.ok(Array.isArray(r.body.data.requirements));
    assert.ok('avg_rating' in r.body.data);
  });
  await test('unknown game returns 404', async () => {
    assert.equal((await call('GET', '/games/999999')).status, 404);
  });
  await test('invalid id returns 400', async () => {
    assert.equal((await call('GET', '/games/abc')).status, 400);
  });

  console.log('\nAuthentication');
  const user = { username: `tester_${stamp}`, email: `tester_${stamp}@example.com`, password: 'Password@123' };
  await test('register validates input', async () => {
    const r = await call('POST', '/auth/register', { body: { username: 'x', email: 'bad', password: '1' } });
    assert.equal(r.status, 400);
    assert.ok(r.body.error.details.length >= 3);
  });
  await test('register creates a user and returns a JWT', async () => {
    const r = await call('POST', '/auth/register', { body: user });
    assert.equal(r.status, 201);
    assert.ok(r.body.data.token);
    assert.equal(r.body.data.user.password_hash, undefined, 'hash must never be returned');
  });
  await test('duplicate username/email is rejected', async () => {
    assert.equal((await call('POST', '/auth/register', { body: user })).status, 409);
  });
  await test('wrong password is rejected', async () => {
    assert.equal((await call('POST', '/auth/login', { body: { login: user.username, password: 'nope12345' } })).status, 401);
  });
  await test('login works with email', async () => {
    const r = await call('POST', '/auth/login', { body: { login: user.email, password: user.password } });
    assert.equal(r.status, 200);
    ctx.token = r.body.data.token;
  });
  await test('GET /auth/me requires a token', async () => {
    assert.equal((await call('GET', '/auth/me')).status, 401);
    const r = await call('GET', '/auth/me', { token: ctx.token });
    assert.equal(r.body.data.username, user.username);
  });
  await test('profile can be updated', async () => {
    const r = await call('PUT', '/auth/me', { token: ctx.token, body: { display_name: 'Tester', bio: 'Hello' } });
    assert.equal(r.body.data.display_name, 'Tester');
  });

  const paid = ctx.games.filter((g) => g.final_price > 0);
  const [g1, g2, g3] = paid;

  console.log('\nWishlist');
  await test('add to wishlist', async () => {
    assert.equal((await call('POST', '/wishlist', { token: ctx.token, body: { gameId: g1.game_id } })).status, 201);
  });
  await test('duplicate wishlist entry is rejected', async () => {
    assert.equal((await call('POST', '/wishlist', { token: ctx.token, body: { gameId: g1.game_id } })).status, 409);
  });
  await test('wishlist lists the game', async () => {
    const r = await call('GET', '/wishlist', { token: ctx.token });
    assert.ok(r.body.data.some((w) => w.game_id === g1.game_id));
  });

  console.log('\nCart & checkout');
  await test('checkout with an empty cart fails', async () => {
    assert.equal((await call('POST', '/orders/checkout', { token: ctx.token })).status, 400);
  });
  await test('add two games to cart', async () => {
    await call('POST', '/cart', { token: ctx.token, body: { gameId: g1.game_id } });
    const r = await call('POST', '/cart', { token: ctx.token, body: { gameId: g2.game_id } });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.items.length, 2);
  });
  await test('duplicate cart item is rejected', async () => {
    assert.equal((await call('POST', '/cart', { token: ctx.token, body: { gameId: g1.game_id } })).status, 409);
  });
  await test('cart totals are computed correctly', async () => {
    const r = await call('GET', '/cart', { token: ctx.token });
    const expected = Math.round((g1.final_price + g2.final_price) * 100) / 100;
    assert.equal(r.body.data.summary.total, expected);
  });
  await test('remove from cart', async () => {
    await call('POST', '/cart', { token: ctx.token, body: { gameId: g3.game_id } });
    const r = await call('DELETE', `/cart/${g3.game_id}`, { token: ctx.token });
    assert.equal(r.body.data.items.length, 2);
  });
  await test('checkout creates order, order items and library rows (transaction)', async () => {
    const r = await call('POST', '/orders/checkout', { token: ctx.token });
    assert.equal(r.status, 201);
    assert.equal(r.body.data.items.length, 2);
    ctx.orderId = r.body.data.order_id;
    const cartAfter = await call('GET', '/cart', { token: ctx.token });
    assert.equal(cartAfter.body.data.items.length, 0, 'cart should be empty');
    const lib = await call('GET', '/library', { token: ctx.token });
    assert.equal(lib.body.data.length, 2);
    const wish = await call('GET', '/wishlist', { token: ctx.token });
    assert.ok(!wish.body.data.some((w) => w.game_id === g1.game_id), 'purchased game leaves wishlist');
  });
  await test('cannot add an owned game to the cart', async () => {
    assert.equal((await call('POST', '/cart', { token: ctx.token, body: { gameId: g1.game_id } })).status, 409);
  });
  await test('order history and order detail', async () => {
    const r = await call('GET', '/orders', { token: ctx.token });
    assert.equal(r.body.data.length, 1);
    assert.equal((await call('GET', `/orders/${ctx.orderId}`, { token: ctx.token })).status, 200);
  });
  await test('library search filters by title', async () => {
    const r = await call('GET', `/library?search=${encodeURIComponent(g2.title.slice(0, 4))}`, { token: ctx.token });
    assert.ok(r.body.data.every((g) => g.title.toLowerCase().includes(g2.title.slice(0, 4).toLowerCase())));
  });

  console.log('\nReviews');
  await test('cannot review a game you do not own', async () => {
    const r = await call('POST', `/games/${g3.game_id}/reviews`, { token: ctx.token, body: { rating: 5, review_text: 'x' } });
    assert.equal(r.status, 403);
  });
  await test('rating outside 1–5 is rejected', async () => {
    const r = await call('POST', `/games/${g1.game_id}/reviews`, { token: ctx.token, body: { rating: 7, review_text: 'x' } });
    assert.equal(r.status, 400);
  });
  await test('create review and average updates', async () => {
    const before = (await call('GET', `/games/${g1.game_id}/reviews`)).body.data.stats.review_count;
    const r = await call('POST', `/games/${g1.game_id}/reviews`, { token: ctx.token, body: { rating: 4, review_text: 'Great game!' } });
    assert.equal(r.status, 201);
    ctx.reviewId = r.body.data.review_id;
    const after = (await call('GET', `/games/${g1.game_id}/reviews`)).body.data.stats.review_count;
    assert.equal(after, before + 1);
  });
  await test('second review for the same game is rejected', async () => {
    const r = await call('POST', `/games/${g1.game_id}/reviews`, { token: ctx.token, body: { rating: 4, review_text: 'again' } });
    assert.equal(r.status, 409);
  });
  await test('edit review', async () => {
    const r = await call('PUT', `/reviews/${ctx.reviewId}`, { token: ctx.token, body: { rating: 5, review_text: 'Even better' } });
    assert.equal(r.body.data.rating, 5);
  });

  console.log('\nAdmin & authorization');
  const adminLogin = await call('POST', '/auth/login', { body: { login: 'admin', password: 'Admin@123' } });
  ctx.admin = adminLogin.body.data?.token;
  await test('regular user cannot access admin endpoints', async () => {
    assert.equal((await call('GET', '/admin/dashboard', { token: ctx.token })).status, 403);
    assert.equal((await call('POST', '/games', { token: ctx.token, body: {} })).status, 403);
  });
  await test('other users cannot edit my review', async () => {
    const other = await call('POST', '/auth/login', { body: { login: 'maya_plays', password: 'Password@123' } });
    const r = await call('PUT', `/reviews/${ctx.reviewId}`, { token: other.body.data.token, body: { rating: 1, review_text: 'hack' } });
    assert.equal(r.status, 403);
  });
  await test('delete review', async () => {
    assert.equal((await call('DELETE', `/reviews/${ctx.reviewId}`, { token: ctx.token })).status, 200);
  });
  await test('admin dashboard returns statistics', async () => {
    const r = await call('GET', '/admin/dashboard', { token: ctx.admin });
    assert.equal(r.status, 200);
    assert.ok(r.body.data.totals.revenue > 0);
    assert.equal(r.body.data.daily_revenue.length, 30);
  });
  await test('admin lists users and orders', async () => {
    assert.ok((await call('GET', '/admin/users', { token: ctx.admin })).body.data.length >= 5);
    assert.ok((await call('GET', '/admin/orders', { token: ctx.admin })).body.data.length >= 10);
  });
  await test('admin genre CRUD', async () => {
    const c = await call('POST', '/genres', { token: ctx.admin, body: { genre_name: `Test ${stamp}` } });
    assert.equal(c.status, 201);
    const id = c.body.data.genre_id;
    assert.equal((await call('POST', '/genres', { token: ctx.admin, body: { genre_name: `test ${stamp}` } })).status, 409);
    const u = await call('PUT', `/genres/${id}`, { token: ctx.admin, body: { genre_name: `Puzzle ${stamp}` } });
    assert.equal(u.body.data.genre_name, `Puzzle ${stamp}`);
    assert.equal((await call('DELETE', `/genres/${id}`, { token: ctx.admin })).status, 200);
  });
  await test('admin game CRUD', async () => {
    const genres = (await call('GET', '/genres')).body.data;
    const body = {
      title: `Test Game ${stamp}`, description: 'A test game.', developer_name: `Test Dev ${stamp}`,
      publisher_name: 'Valve', release_date: '2025-01-15', price: 19.99, discount_percentage: 10,
      cover_image: 'https://example.com/c.jpg', banner_image: 'https://example.com/b.jpg',
      genre_ids: [genres[0].genre_id], screenshots: ['https://example.com/s1.jpg'],
      requirements: { minimum: { os: 'Windows 10', memory: '8 GB RAM' } },
    };
    const c = await call('POST', '/games', { token: ctx.admin, body });
    assert.equal(c.status, 201, JSON.stringify(c.body));
    const id = c.body.data.game_id;
    assert.equal(c.body.data.final_price, 17.99);
    const u = await call('PUT', `/games/${id}`, { token: ctx.admin, body: { price: 29.99, discount_percentage: 0 } });
    assert.equal(u.body.data.final_price, 29.99);
    assert.equal(u.body.data.title, body.title, 'untouched fields keep their value');
    assert.equal((await call('DELETE', `/games/${id}`, { token: ctx.admin })).status, 200);
    assert.equal((await call('GET', `/games/${id}`)).status, 404);
  });
  await test('purchased games cannot be deleted (FK RESTRICT)', async () => {
    assert.equal((await call('DELETE', `/games/${g1.game_id}`, { token: ctx.admin })).status, 409);
  });
  await test('invalid game data is rejected', async () => {
    const r = await call('POST', '/games', { token: ctx.admin, body: { title: '', price: -5 } });
    assert.equal(r.status, 400);
  });

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch((err) => {
  console.error('Test run crashed – is the API running at', API, '?\n', err.message);
  process.exit(1);
});
