const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db/pool');
const AppError = require('../utils/AppError');
const M = require('../validators/messages');
const { env } = require('../config/env');

const toPublicUser = (row) => ({ id: row.id, name: row.name, email: row.email, createdAt: row.created_at });

const signToken = (userId) => jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash],
    );
    const user = toPublicUser(rows[0]);
    return { user, token: signToken(user.id) };
  } catch (err) {
    if (err.code === '23505') throw AppError.conflict(M.EMAIL_TAKEN, { field: 'email' });
    throw err;
  }
}

async function login({ email, password }) {
  const { rows } = await db.query(
    'SELECT id, name, email, password_hash, created_at FROM users WHERE LOWER(email) = $1',
    [email],
  );
  const row = rows[0];
  // Same message for unknown email and wrong password, so accounts cannot be enumerated.
  if (!row || !(await bcrypt.compare(password, row.password_hash))) {
    throw new AppError(401, M.INVALID_CREDENTIALS);
  }
  const user = toPublicUser(row);
  return { user, token: signToken(user.id) };
}

async function getById(userId) {
  const { rows } = await db.query('SELECT id, name, email, created_at FROM users WHERE id = $1', [userId]);
  if (!rows[0]) throw AppError.unauthorized('Your account no longer exists. Please sign up again.');
  return toPublicUser(rows[0]);
}

module.exports = { register, login, getById };
