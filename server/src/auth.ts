import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { transaction, type Db } from './db.ts';
import { ApiError } from './errors.ts';
import type { User } from './types.ts';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;
const SESSION_MS = 30 * 24 * 3600_000;
export const WELCOME_COINS = 100_000; // stored in cents: 1,000.00 coins

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scryptAsync(password, salt, 64)).toString('hex')}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt = '', hash = ''] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await scryptAsync(password, Buffer.from(salt, 'hex'), 64);
  // A malformed stored hash is a failed sign-in, not a crash (timingSafeEqual throws on length mismatch).
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}

/** Hashed once, then checked against unknown usernames so they take as long as wrong passwords. */
let dummyHash: Promise<string> | undefined;

/** The token from an `Authorization: Bearer <token>` header, or '' when absent or malformed. */
function bearer(header: string | undefined): string {
  return header?.startsWith('Bearer ') ? header.slice(7) : '';
}

export function getUser(db: Db, id: number): User {
  return db.prepare('SELECT id, username, email, balance FROM users WHERE id = ?').get(id) as unknown as User;
}

function createSession(db: Db, userId: number, now: number): string {
  // Opportunistic cleanup keeps the table from growing with sessions nobody will use again.
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha256(token), userId, now + SESSION_MS);
  return token;
}

export async function register(db: Db, input: Record<string, unknown>, now = Date.now()) {
  const username = String(input.username ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const password = String(input.password ?? '');
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw new ApiError(400, 'invalid_username', 'Username: 3–20 letters, numbers or underscores.');
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'invalid_email', 'Enter a valid email address.');
  }
  if (password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'invalid_password', 'Password must be 8–128 characters.');
  }
  if (input.isAdult !== true) throw new ApiError(400, 'age_required', 'You must confirm you are 18 or older.');

  const passwordHash = await hashPassword(password);
  return transaction(db, () => {
    if (db.prepare('SELECT 1 FROM users WHERE username = ? OR email = ?').get(username, email)) {
      throw new ApiError(409, 'account_exists', 'That username or email is already registered.');
    }
    const id = Number(
      db.prepare('INSERT INTO users (username, email, password_hash, balance, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(username, email, passwordHash, WELCOME_COINS, now).lastInsertRowid,
    );
    db.prepare("INSERT INTO transactions (user_id, type, amount, created_at) VALUES (?, 'welcome', ?, ?)")
      .run(id, WELCOME_COINS, now);
    return { token: createSession(db, id, now), user: getUser(db, id) };
  });
}

export async function login(db: Db, input: Record<string, unknown>, now = Date.now()) {
  const identifier = String(input.identifier ?? '').trim();
  const password = String(input.password ?? '').slice(0, 129);
  const row = db.prepare('SELECT id, password_hash FROM users WHERE username = ? OR email = ?')
    .get(identifier, identifier) as { id: number; password_hash: string } | undefined;
  dummyHash ??= hashPassword(randomBytes(16).toString('hex'));
  const valid = await verifyPassword(password, row?.password_hash ?? await dummyHash);
  if (!row || !valid) {
    throw new ApiError(401, 'bad_credentials', 'Incorrect username or password.');
  }
  return { token: createSession(db, row.id, now), user: getUser(db, row.id) };
}

export function authenticate(db: Db, header: string | undefined, now = Date.now()): number {
  const token = bearer(header);
  const row = db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
    .get(sha256(token), now) as { user_id: number } | undefined;
  if (!row) throw new ApiError(401, 'unauthorized', 'Please sign in again.');
  return row.user_id;
}

export function logout(db: Db, header: string | undefined) {
  const token = bearer(header);
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}
