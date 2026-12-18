// Small helpers shared by all routes.

// An error we throw on purpose: the message is safe to show the user.
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // optional { fieldName: message } for form errors
  }
}

const SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
};

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...SECURITY_HEADERS, ...extraHeaders } });
}

// Reads the JSON body. A broken body is the client's mistake (400), not a server crash.
export async function readJson(request) {
  try {
    const body = await request.json();
    if (body === null || typeof body !== 'object' || Array.isArray(body)) throw new Error('not an object');
    return body;
  } catch {
    throw new HttpError(400, 'The request body must be valid JSON.');
  }
}

// Reads ?page=2&pageSize=12 style numbers and keeps them inside a sensible range.
export function readNumber(value, fallback, min, max) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return fallback;
  return Math.min(Math.max(number, min), max);
}

// "(?, ?, ?)" for a list used with IN, so values are always passed as parameters (no SQL injection).
export function placeholders(list) {
  return `(${list.map(() => '?').join(', ')})`;
}

export const money = (value) => Math.round(value * 100) / 100;
