// Registration, login, logout and the member's own profile.
import { checkContact, checkPassword, checkRegistration, normalizePhone } from '../../shared/validation.js';
import { clearCookie, createSession, destroySession, hashPassword, requireLogin, sessionCookie, verifyPassword } from '../lib/auth.js';
import { HttpError, json, readJson } from '../lib/http.js';
import { RULES } from '../lib/rules.js';

export function publicUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    city: row.city,
    postcode: row.postcode,
    state: row.state,
    role: row.role,
  };
}

async function startSession(env, row) {
  const { token, csrfToken } = await createSession(env, row.id);
  return json({ user: publicUser(row), csrfToken }, 200, { 'Set-Cookie': sessionCookie(token) });
}

export async function register(request, env) {
  const body = await readJson(request);
  const errors = checkRegistration(body);
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please fix the highlighted fields.', errors);

  const email = body.email.trim().toLowerCase(); // stored in lowercase so one address is one account
  const taken = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (taken) throw new HttpError(409, 'That email is already registered.', { email: 'That email is already registered.' });

  const result = await env.DB.prepare(
    `INSERT INTO users (full_name, email, phone, address, city, postcode, state, password_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      body.fullName.trim(), email, normalizePhone(body.phone), body.address.trim(), body.city.trim(),
      body.postcode.trim(), body.state, await hashPassword(body.password),
    )
    .run();

  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(result.meta.last_row_id).first();
  return startSession(env, row);
}

export async function login(request, env) {
  const body = await readJson(request);
  const email = String(body.email ?? '').trim().toLowerCase();
  const wrong = new HttpError(401, 'Wrong email or password.'); // same message for both, so emails cannot be guessed

  const row = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  if (!row) throw wrong;

  if (row.locked_until && row.locked_until > new Date().toISOString()) {
    throw new HttpError(429, 'Too many wrong passwords. Please try again in a few minutes.');
  }

  if (!(await verifyPassword(String(body.password ?? ''), row.password_hash))) {
    const failed = row.failed_logins + 1;
    const lockedUntil = failed >= RULES.loginAttempts ? new Date(Date.now() + RULES.lockMinutes * 60000).toISOString() : null;
    await env.DB.prepare('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?')
      .bind(lockedUntil ? 0 : failed, lockedUntil, row.id)
      .run();
    throw wrong;
  }

  if (row.status !== 'active') throw new HttpError(403, 'This account has been suspended. Please contact us.');

  await env.DB.prepare('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?').bind(row.id).run();
  return startSession(env, row);
}

export async function logout(env, session) {
  if (session) await destroySession(env, session.tokenHash);
  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie() });
}

export function me(session) {
  if (!session) return json({ user: null });
  return json({ user: publicUser(session.user), csrfToken: session.csrfToken });
}

export async function updateProfile(request, env, session) {
  const user = requireLogin(session);
  const body = await readJson(request);
  const errors = checkContact(body);
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please fix the highlighted fields.', errors);

  await env.DB.prepare('UPDATE users SET full_name = ?, phone = ?, address = ?, city = ?, postcode = ?, state = ? WHERE id = ?')
    .bind(body.fullName.trim(), normalizePhone(body.phone), body.address.trim(), body.city.trim(), body.postcode.trim(), body.state, user.id)
    .run();

  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first();
  return json({ user: publicUser(row) });
}

export async function changePassword(request, env, session) {
  const user = requireLogin(session);
  const body = await readJson(request);

  const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(user.id).first();
  if (!(await verifyPassword(String(body.currentPassword ?? ''), row.password_hash))) {
    throw new HttpError(400, 'Your current password is wrong.', { currentPassword: 'Your current password is wrong.' });
  }
  const problem = checkPassword(body.newPassword);
  if (problem) throw new HttpError(400, problem, { newPassword: problem });
  if (body.newPassword !== body.confirmPassword) {
    throw new HttpError(400, 'Passwords do not match.', { confirmPassword: 'Passwords do not match.' });
  }

  await env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(await hashPassword(body.newPassword), user.id).run();
  // Other devices must log in again with the new password.
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(user.id, session.tokenHash).run();
  return json({ ok: true });
}

