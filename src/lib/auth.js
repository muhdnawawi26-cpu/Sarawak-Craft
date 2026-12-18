// Passwords, sessions and permission checks.
import { HttpError } from './http.js';

const ITERATIONS = 100000; // the most PBKDF2 rounds Cloudflare Workers allows
const SESSION_DAYS = 7;
const COOKIE_NAME = 'sc_session';

const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

function toHex(bytes) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Compares every character, so the time taken does not reveal where two secrets differ.
function safeEqual(a, b) {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return difference === 0;
}

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

// Stored as pbkdf2$iterations$salt$hash. A random salt means equal passwords get different hashes.
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iterations, salt, expected] = stored.split('$');
  if (scheme !== 'pbkdf2') return false;
  const actual = toBase64(await derive(password, fromBase64(salt), Number(iterations)));
  return safeEqual(actual, expected);
}

/* ---------- sessions ---------- */

async function sha256(text) {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

function randomToken() {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

// Only a hash of the token is stored, so a leaked database cannot be used to log in.
export async function createSession(env, userId) {
  const token = randomToken();
  const csrfToken = randomToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(token), userId, csrfToken, expires)
    .run();
  return { token, csrfToken };
}

// HttpOnly stops JavaScript reading it (XSS), Secure keeps it on https, SameSite blocks cross-site sending (CSRF).
export function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_DAYS * 86400}`;
}

export function clearCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

function readToken(request) {
  const match = new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([a-f0-9]{64})`).exec(request.headers.get('Cookie') || '');
  return match ? match[1] : null;
}

// Returns { user, csrfToken, tokenHash } for a valid session, otherwise null.
export async function findSession(request, env) {
  const token = readToken(request);
  if (!token) return null;

  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.full_name, u.email, u.phone, u.address, u.city, u.postcode, u.state, u.role, u.status, s.csrf_token, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first();

  if (!row || row.expires_at < new Date().toISOString() || row.status !== 'active') return null;
  const { csrf_token: csrfToken, expires_at: _expires, ...user } = row;
  return { user, csrfToken, tokenHash };
}

export async function destroySession(env, tokenHash) {
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}

/* ---------- permission checks (run on the server for every protected route) ---------- */

export function requireLogin(session) {
  if (!session) throw new HttpError(401, 'Please log in to continue.');
  return session.user;
}

export function requireAdmin(session) {
  const user = requireLogin(session);
  if (user.role !== 'admin') throw new HttpError(403, 'Administrator access only.');
  return user;
}

// CSRF protection: a request that changes data must come from our own site and carry the
// secret token the page received at login. A forged request from another site has neither.
export function checkCsrf(request, session) {
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    throw new HttpError(403, 'Cross-site request blocked.');
  }
  if (session && request.headers.get('X-CSRF-Token') !== session.csrfToken) {
    throw new HttpError(403, 'Security token missing or wrong. Please refresh the page.');
  }
}
