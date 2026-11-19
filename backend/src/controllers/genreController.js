// Genre CRUD. Reading is public; writing is admin-only (see routes).
const { query } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/response');
const { parseId, Validator } = require('../utils/validate');

// GET /api/genres – each genre with the number of games in it
async function list(_req, res) {
  const { rows } = await query(
    `SELECT ge.genre_id, ge.genre_name, COUNT(gg.game_id) AS game_count
     FROM genres ge LEFT JOIN game_genres gg ON gg.genre_id = ge.genre_id
     GROUP BY ge.genre_id ORDER BY ge.genre_name`
  );
  sendSuccess(res, rows);
}

function readName(body) {
  const v = new Validator(body);
  const name = v.string('genre_name', { required: true, min: 2, max: 50, label: 'Genre name' });
  v.check();
  return name;
}

async function assertUniqueName(name, exceptId = 0) {
  const { rowCount } = await query(
    'SELECT 1 FROM genres WHERE LOWER(genre_name) = LOWER($1) AND genre_id <> $2',
    [name, exceptId]
  );
  if (rowCount) throw ApiError.conflict(`Genre "${name}" already exists`);
}

// POST /api/genres
async function create(req, res) {
  const name = readName(req.body);
  await assertUniqueName(name);
  const { rows } = await query('INSERT INTO genres (genre_name) VALUES ($1) RETURNING *', [name]);
  sendSuccess(res, { ...rows[0], game_count: 0 }, { status: 201, message: 'Genre created' });
}

// PUT /api/genres/:id
async function update(req, res) {
  const id = parseId(req.params.id);
  const name = readName(req.body);
  await assertUniqueName(name, id);
  const { rows } = await query('UPDATE genres SET genre_name = $1 WHERE genre_id = $2 RETURNING *', [name, id]);
  if (!rows[0]) throw ApiError.notFound('Genre not found');
  sendSuccess(res, rows[0], { message: 'Genre updated' });
}

// DELETE /api/genres/:id – game_genres rows are removed by ON DELETE CASCADE
async function remove(req, res) {
  const id = parseId(req.params.id);
  const { rowCount } = await query('DELETE FROM genres WHERE genre_id = $1', [id]);
  if (!rowCount) throw ApiError.notFound('Genre not found');
  sendSuccess(res, { genre_id: id }, { message: 'Genre deleted' });
}

module.exports = { list, create, update, remove };
