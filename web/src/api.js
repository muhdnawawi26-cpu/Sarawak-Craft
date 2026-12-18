// Talks to our own backend (the Worker in src/ at the project root) with fetch.
// The CSRF token comes from the server at login and is sent back with every request that changes data.
let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {}; // { fieldName: message } so forms can show errors beside the right input
  }
}

async function send(path, options) {
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError('Cannot reach the server. Please check your connection.', 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || 'Something went wrong. Please try again.', response.status, data.fields);
  return data;
}

export function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (csrfToken) headers['X-CSRF-Token'] = csrfToken;
  return send(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

// Image upload for the admin product form.
export function uploadImage(file) {
  const form = new FormData();
  form.append('file', file);
  return send('/admin/upload', { method: 'POST', headers: { 'X-CSRF-Token': csrfToken }, body: form });
}

// Builds "?a=1&b=2" and leaves out empty values.
export function queryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== '' && value !== undefined && value !== null) search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}
