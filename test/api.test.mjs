// End-to-end API tests. Start the Worker first (npm run api) with a fresh database (npm run db:reset),
// then run: npm test
// Test IDs match docs/TESTING.md. Set BASE_URL to test another server.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { test } from 'node:test';

const BASE = process.env.BASE_URL || 'http://localhost:8787';
const ADMIN = { email: 'admin@sarawakcraft.example', password: 'Admin@Craft2026!' };
const MEMBER_PASSWORD = 'Member@Craft2026!';

// A tiny browser: it keeps the session cookie and the CSRF token between calls.
class Client {
  cookie = '';
  csrf = '';

  async call(method, path, body, { headers = {}, raw = false } = {}) {
    const { 'X-CSRF-Token': ownToken, ...otherHeaders } = headers;
    const options = { method, headers: { Origin: BASE, ...otherHeaders } };
    if (this.cookie) options.headers.Cookie = this.cookie;
    // A test can pass its own token (or null for "none") to try a forged request.
    const token = 'X-CSRF-Token' in headers ? ownToken : this.csrf;
    if (token) options.headers['X-CSRF-Token'] = token;
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = raw ? body : JSON.stringify(body);
    }
    const response = await fetch(BASE + path, options);
    const setCookie = response.headers.getSetCookie().find((cookie) => cookie.startsWith('sc_session='));
    if (setCookie) this.cookie = setCookie.split(';')[0];
    const data = await response.json().catch(() => ({}));
    if (data.csrfToken) this.csrf = data.csrfToken;
    return { status: response.status, data };
  }

  async login(email, password) {
    const result = await this.call('POST', '/api/login', { email, password });
    assert.equal(result.status, 200, `login failed: ${JSON.stringify(result.data)}`);
    return result.data.user;
  }
}

let counter = 0;
const uniqueEmail = () => `tester${Date.now()}${counter++}@test.example`;

const profile = (email, overrides = {}) => ({
  fullName: 'Siti Aminah binti Ali', email, phone: '012-876 5432', address: 'Lot 12, Jalan Muara Tuang',
  city: 'Kota Samarahan', postcode: '94300', state: 'Sarawak', password: MEMBER_PASSWORD, confirmPassword: MEMBER_PASSWORD,
  ...overrides,
});

async function newMember(overrides) {
  const client = new Client();
  const result = await client.call('POST', '/api/register', profile(uniqueEmail(), overrides));
  assert.equal(result.status, 200, JSON.stringify(result.data));
  return client;
}

async function newAdmin() {
  const client = new Client();
  await client.login(ADMIN.email, ADMIN.password);
  return client;
}

const shipping = { fullName: 'Siti Aminah binti Ali', phone: '0128765432', address: 'Lot 12, Jalan Muara Tuang', city: 'Kota Samarahan', postcode: '94300', state: 'Sarawak' };
const demoCard = { name: 'DEMO BUYER', number: '4242 4242 4242 4242', expiry: '12/34', cvv: '123' };
const checkoutBody = (items, payment = { method: 'card', card: demoCard }) => ({ items, shipping, delivery: 'standard', payment, notes: '' });

async function stockOf(id) {
  const { data } = await new Client().call('GET', `/api/products/${id}`);
  return data.product.stock;
}

// The admin creates a throw-away product so tests never depend on the seed stock.
async function createProduct(admin, stock, price = 50) {
  const name = `Test Craft ${Date.now()}${counter++}`;
  const result = await admin.call('POST', '/api/admin/products', {
    name, description: 'A product created by an automated test to check stock handling.', price, stock,
    categoryId: 1, image: '/photos/pua-scarf.jpg', available: true, tags: [],
  });
  assert.equal(result.status, 201, JSON.stringify(result.data));
  return result.data.id;
}

/* ---------- required functional tests ---------- */

test('F1 browse and search: keyword, category and price filters, sorting, pagination', async () => {
  const guest = new Client();
  const search = await guest.call('GET', '/api/products?q=beaded&sort=price_asc&pageSize=50');
  assert.equal(search.status, 200);
  assert.ok(search.data.items.length >= 3);
  for (const item of search.data.items) {
    assert.ok(`${item.name} ${item.description} ${item.materials}`.toLowerCase().includes('beaded'));
    assert.equal(item.available, true);
  }
  const prices = search.data.items.map((item) => item.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));

  const filtered = await guest.call('GET', '/api/products?category=wood-carvings&minPrice=50&maxPrice=100&pageSize=50');
  assert.ok(filtered.data.items.length >= 1);
  for (const item of filtered.data.items) {
    assert.equal(item.category, 'wood-carvings');
    assert.ok(item.price >= 50 && item.price <= 100);
  }

  const page1 = await guest.call('GET', '/api/products?pageSize=8&page=1&sort=name');
  const page2 = await guest.call('GET', '/api/products?pageSize=8&page=2&sort=name');
  assert.equal(page1.data.items.length, 8);
  assert.ok(page1.data.total >= 20);
  assert.equal(page1.data.pages, Math.ceil(page1.data.total / 8));
  assert.notEqual(page1.data.items[0].id, page2.data.items[0].id);
});

test('F2 registration, login, profile edit and logout; password stored as a hash', async () => {
  const email = uniqueEmail();
  const client = new Client();
  const registered = await client.call('POST', '/api/register', profile(email));
  assert.equal(registered.status, 200);
  assert.equal(registered.data.user.email, email);

  const edited = await client.call('PUT', '/api/me', { ...shipping, fullName: 'Siti Aminah Updated', city: 'Kuching' });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.user.city, 'Kuching');

  await client.call('POST', '/api/logout', {});
  assert.equal((await client.call('GET', '/api/me')).data.user, null);

  const again = new Client();
  await again.login(email, MEMBER_PASSWORD);
  assert.equal((await again.call('GET', '/api/me')).data.user.fullName, 'Siti Aminah Updated');

  // Read the stored value straight from the database.
  const output = execSync(
    `npx wrangler d1 execute sarawakcraft-db --local --json --command "SELECT password_hash FROM users WHERE email = '${email}'"`,
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  );
  const stored = JSON.parse(output)[0].results[0].password_hash;
  assert.match(stored, /^pbkdf2\$100000\$/);
  assert.ok(!stored.includes(MEMBER_PASSWORD));
});

test('F3 cart and checkout: a public user must log in; the server totals the cart correctly', async () => {
  const guest = new Client();
  const denied = await guest.call('POST', '/api/checkout', checkoutBody([{ id: 'pua-kumbu-scarf', quantity: 1 }]));
  assert.equal(denied.status, 401); // the page redirects to the login page on this answer

  const member = await newMember();
  const order = await member.call('POST', '/api/checkout', checkoutBody([
    { id: 'iban-beaded-necklace', quantity: 2 }, { id: 'mini-hornbill-carving', quantity: 1 },
  ]));
  assert.equal(order.status, 201);
  assert.equal(order.data.order.subtotal, 65 * 2 + 38); // 168 from server prices, not from the browser
  assert.equal(order.data.order.shippingFee, 0); // free standard delivery from RM 150
  assert.equal(order.data.order.total, 168);
});

test('F4 checkout and receipt: order status, stock reduced, receipt and email', async () => {
  const admin = await newAdmin();
  const productId = await createProduct(admin, 10);
  const member = await newMember();

  const result = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 3 }]));
  assert.equal(result.status, 201);
  assert.equal(result.data.order.status, 'confirmed'); // card payment is confirmed at once
  assert.equal(await stockOf(productId), 7);

  const receipt = await member.call('GET', `/api/orders/${result.data.order.id}`);
  assert.equal(receipt.data.order.items[0].quantity, 3);
  assert.equal(receipt.data.order.history[0].to, 'confirmed');

  const emails = await admin.call('GET', '/api/admin/emails');
  assert.ok(emails.data.items.some((mail) => mail.subject.includes(result.data.order.number)));

  // FPX waits on the bank page: pending first, confirmed after approval.
  const fpx = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 1 }], { method: 'fpx', bank: 'Maybank2u' }));
  assert.equal(fpx.data.order.status, 'pending_payment');
  const paid = await member.call('POST', `/api/orders/${fpx.data.order.id}/pay`, { result: 'success' });
  assert.equal(paid.data.order.status, 'confirmed');
});

test('F5 admin management: price, stock and status changes reach the member and the audit log', async () => {
  const admin = await newAdmin();
  const productId = await createProduct(admin, 10, 50);
  const member = await newMember();
  const order = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 1 }]));

  const current = (await new Client().call('GET', `/api/products/${productId}`)).data.product;
  const update = await admin.call('PUT', `/api/admin/products/${productId}`, {
    ...current, categoryId: 1, artisanId: current.artisanId || '', price: 64.5, stock: 25, tags: current.tags,
  });
  assert.equal(update.status, 200, JSON.stringify(update.data));

  const seen = (await new Client().call('GET', `/api/products/${productId}`)).data.product;
  assert.equal(seen.price, 64.5);
  assert.equal(seen.stock, 25);

  const moved = await admin.call('PATCH', `/api/admin/orders/${order.data.order.id}/status`, { status: 'processing' });
  assert.equal(moved.status, 200);
  assert.equal((await member.call('GET', `/api/orders/${order.data.order.id}`)).data.order.status, 'processing');

  const audit = await admin.call('GET', '/api/admin/audit?pageSize=50');
  const actions = audit.data.items.filter((row) => row.entityId === productId || row.entityId === order.data.order.number).map((row) => row.action);
  assert.ok(actions.includes('product.price') && actions.includes('product.stock') && actions.includes('order.status'));
});

/* ---------- boundary / invalid input ---------- */

test('B1 password boundary: 9 characters and missing character types are rejected, 10 is accepted', async () => {
  const client = new Client();
  for (const bad of ['Aa1!aaaaa', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoNumbersHere!', 'NoSpecial12345']) {
    const result = await client.call('POST', '/api/register', profile(uniqueEmail(), { password: bad, confirmPassword: bad }));
    assert.equal(result.status, 400, bad);
    assert.ok(result.data.fields.password);
  }
  const good = await client.call('POST', '/api/register', profile(uniqueEmail(), { password: 'Aa1!aaaaaa', confirmPassword: 'Aa1!aaaaaa' }));
  assert.equal(good.status, 200);
  const mismatch = await new Client().call('POST', '/api/register', profile(uniqueEmail(), { confirmPassword: 'Different@Pass1' }));
  assert.ok(mismatch.data.fields.confirmPassword);
});

test('B2 contact fields: phone, postcode, name, email and duplicate email', async () => {
  const client = new Client();
  const cases = [
    [{ phone: '0212345678' }, 'phone'], [{ phone: '012345' }, 'phone'], [{ postcode: '9430' }, 'postcode'],
    [{ fullName: 'Al' }, 'fullName'], [{ fullName: 'Bob123' }, 'fullName'], [{ state: 'Atlantis' }, 'state'],
    [{ address: 'Short' }, 'address'], [{ email: 'not-an-email' }, 'email'],
  ];
  for (const [change, field] of cases) {
    const result = await client.call('POST', '/api/register', profile(uniqueEmail(), change));
    assert.equal(result.status, 400, field);
    assert.ok(result.data.fields[field], `expected an error for ${field}`);
  }
  const plus60 = await client.call('POST', '/api/register', profile(uniqueEmail(), { phone: '+60 12-876 5432' }));
  assert.equal(plus60.data.user.phone, '0128765432'); // +60 is accepted and stored as 0...

  const email = uniqueEmail();
  await new Client().call('POST', '/api/register', profile(email.toUpperCase()));
  const duplicate = await new Client().call('POST', '/api/register', profile(email));
  assert.equal(duplicate.status, 409); // stored in lowercase, so the same address twice is refused
});

test('B3 product fields: price, stock, name and description limits', async () => {
  const admin = await newAdmin();
  const base = { name: `Boundary ${Date.now()}`, description: 'Long enough description for the boundary test.', price: 10, stock: 5, categoryId: 1, image: '/photos/pua-scarf.jpg', tags: [] };
  const bad = [
    [{ price: 0 }, 'price'], [{ price: 100000 }, 'price'], [{ price: 12.345 }, 'price'], [{ price: -5 }, 'price'],
    [{ stock: 10000 }, 'stock'], [{ stock: -1 }, 'stock'], [{ stock: 1.5 }, 'stock'],
    [{ name: 'Ab' }, 'name'], [{ description: 'Too short' }, 'description'],
  ];
  for (const [change, field] of bad) {
    const result = await admin.call('POST', '/api/admin/products', { ...base, ...change });
    assert.equal(result.status, 400, JSON.stringify(change));
    assert.ok(result.data.fields[field]);
  }
  const edge = await admin.call('POST', '/api/admin/products', { ...base, price: 99999.99, stock: 9999 });
  assert.equal(edge.status, 201); // the largest allowed values are accepted
  const duplicate = await admin.call('POST', '/api/admin/products', { ...base, price: 99999.99, stock: 9999 });
  assert.equal(duplicate.status, 409); // name must be unique inside its category
});

/* ---------- security / authorization ---------- */

test('S1 authorization: admin API refuses visitors and members, member cannot read another order', async () => {
  const guest = new Client();
  assert.equal((await guest.call('GET', '/api/admin/dashboard')).status, 401);

  const member = await newMember();
  for (const [method, path] of [['GET', '/api/admin/dashboard'], ['GET', '/api/admin/members'], ['POST', '/api/admin/products'], ['GET', '/api/admin/audit']]) {
    assert.equal((await member.call(method, path, method === 'POST' ? {} : undefined)).status, 403, path);
  }
  const other = await newMember();
  const order = await other.call('POST', '/api/checkout', checkoutBody([{ id: 'beaded-choker-necklace', quantity: 1 }]));
  assert.equal((await member.call('GET', `/api/orders/${order.data.order.id}`)).status, 404);
  assert.equal((await member.call('POST', `/api/orders/${order.data.order.id}/cancel`, {})).status, 404);
});

test('S2 CSRF: a request without the security token or from another site is blocked', async () => {
  const member = await newMember();
  const noToken = await member.call('PUT', '/api/me', shipping, { headers: { 'X-CSRF-Token': null } });
  assert.equal(noToken.status, 403);
  const wrongToken = await member.call('PUT', '/api/me', shipping, { headers: { 'X-CSRF-Token': 'wrong' } });
  assert.equal(wrongToken.status, 403);
  const crossSite = await member.call('PUT', '/api/me', shipping, { headers: { Origin: 'https://evil.example' } });
  assert.equal(crossSite.status, 403);
  assert.equal((await member.call('PUT', '/api/me', shipping)).status, 200); // the normal request still works
});

test('S3 injection: SQL injection and script tags are treated as plain text', async () => {
  const guest = new Client();
  const total = (await guest.call('GET', '/api/products?pageSize=1')).data.total;
  const attack = await guest.call('GET', `/api/products?q=${encodeURIComponent("' OR 1=1 --")}`);
  assert.equal(attack.status, 200);
  assert.equal(attack.data.items.length, 0); // it is searched for as text, it does not return everything
  assert.ok(total > 0);

  const login = await guest.call('POST', '/api/login', { email: "admin@sarawakcraft.example' OR '1'='1", password: "' OR '1'='1" });
  assert.equal(login.status, 401);

  const xss = await guest.call('POST', '/api/register', profile(uniqueEmail(), { fullName: '<script>alert(1)</script>' }));
  assert.equal(xss.status, 400);
  assert.ok(xss.data.fields.fullName);
});

test('S4 sessions: five wrong passwords lock the account, passwords never appear in responses', async () => {
  const email = uniqueEmail();
  await new Client().call('POST', '/api/register', profile(email));
  const attacker = new Client();
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await attacker.call('POST', '/api/login', { email, password: 'Wrong@Password1' })).status, 401);
  }
  const locked = await attacker.call('POST', '/api/login', { email, password: MEMBER_PASSWORD });
  assert.equal(locked.status, 429); // even the right password is refused while locked

  const admin = await newAdmin();
  const members = await admin.call('GET', '/api/admin/members?pageSize=50');
  assert.ok(!JSON.stringify(members.data).includes('pbkdf2'));
});

/* ---------- transactions / business rules ---------- */

test('T1 overselling: two members buy the last unit at the same moment, only one succeeds', async () => {
  const admin = await newAdmin();
  const productId = await createProduct(admin, 1);
  const [first, second] = await Promise.all([newMember(), newMember()]);

  const results = await Promise.all([
    first.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 1 }])),
    second.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 1 }])),
  ]);
  const statuses = results.map((result) => result.status).sort();
  assert.deepEqual(statuses, [201, 409]);
  assert.equal(await stockOf(productId), 0); // never negative
});

test('T2 transaction rollback: if the second item is short, nothing is saved and no stock changes', async () => {
  const admin = await newAdmin();
  const plenty = await createProduct(admin, 20);
  const scarce = await createProduct(admin, 1);
  const member = await newMember();

  const failed = await member.call('POST', '/api/checkout', checkoutBody([{ id: plenty, quantity: 2 }, { id: scarce, quantity: 5 }]));
  assert.equal(failed.status, 409);
  assert.equal(await stockOf(plenty), 20);
  assert.equal(await stockOf(scarce), 1);
  assert.equal((await member.call('GET', '/api/orders')).data.orders.length, 0); // no partial order

  // Rules checked on the server: quantity limit, cash on delivery limit, unpaid order limit.
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: plenty, quantity: 11 }]))).status, 409);
  const big = await createProduct(admin, 20, 400);
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: big, quantity: 2 }], { method: 'cod' }))).status, 409);
  const fpx = { method: 'fpx', bank: 'Maybank2u' };
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: plenty, quantity: 1 }], fpx))).status, 201);
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: plenty, quantity: 1 }], fpx))).status, 201);
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: plenty, quantity: 1 }], fpx))).status, 409);
});

test('T3 order flow: invalid status moves are rejected, cancelling gives the stock back', async () => {
  const admin = await newAdmin();
  const productId = await createProduct(admin, 10);
  const member = await newMember();
  const placed = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 4 }]));
  const id = placed.data.order.id;
  assert.equal(await stockOf(productId), 6);

  const skip = await admin.call('PATCH', `/api/admin/orders/${id}/status`, { status: 'completed' });
  assert.equal(skip.status, 409); // Confirmed cannot jump straight to Completed
  assert.equal((await admin.call('PATCH', `/api/admin/orders/${id}/status`, { status: 'processing' })).status, 200);
  assert.equal((await admin.call('PATCH', `/api/admin/orders/${id}/status`, { status: 'completed' })).status, 200);
  assert.equal((await admin.call('PATCH', `/api/admin/orders/${id}/status`, { status: 'processing' })).status, 409); // completed is final

  const second = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 2 }]));
  assert.equal(await stockOf(productId), 4);
  assert.equal((await member.call('POST', `/api/orders/${second.data.order.id}/cancel`, {})).status, 200);
  assert.equal(await stockOf(productId), 6); // the 2 units are back
  assert.equal((await member.call('POST', `/api/orders/${second.data.order.id}/cancel`, {})).status, 409); // cannot cancel twice
  assert.equal(await stockOf(productId), 6); // and the stock is not returned twice
});

/* ---------- failure / error handling ---------- */

test('T4 business rules R11 and R12: minimum order RM 40, at most 2 of a low-stock product', async () => {
  const admin = await newAdmin();
  const cheap = await createProduct(admin, 20, 39.9);
  const low = await createProduct(admin, 5);
  const member = await newMember();

  // R11: RM 39.90 is below the minimum, RM 79.80 is fine.
  const small = await member.call('POST', '/api/checkout', checkoutBody([{ id: cheap, quantity: 1 }]));
  assert.equal(small.status, 409);
  assert.match(small.data.error, /minimum order/i);
  assert.equal(await stockOf(cheap), 20);
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: cheap, quantity: 2 }]))).status, 201);

  // R12: with only 5 left, 3 units are refused and 2 are allowed.
  const greedy = await member.call('POST', '/api/checkout', checkoutBody([{ id: low, quantity: 3 }]));
  assert.equal(greedy.status, 409);
  assert.match(greedy.data.error, /at most 2/);
  assert.equal(await stockOf(low), 5);
  assert.equal((await member.call('POST', '/api/checkout', checkoutBody([{ id: low, quantity: 2 }]))).status, 201);
  assert.equal(await stockOf(low), 3);
});

test('E1 bad requests get clear errors without technical details', async () => {
  const member = await newMember();
  const broken = await member.call('POST', '/api/checkout', '{not json', { raw: true });
  assert.equal(broken.status, 400);
  assert.deepEqual(Object.keys(broken.data), ['error']);

  const empty = await member.call('POST', '/api/checkout', checkoutBody([]));
  assert.equal(empty.status, 400);
  const unknown = await member.call('POST', '/api/checkout', checkoutBody([{ id: 'no-such-product', quantity: 1 }]));
  assert.equal(unknown.status, 409);
  const fractional = await member.call('POST', '/api/checkout', checkoutBody([{ id: 'pua-kumbu-scarf', quantity: 1.5 }]));
  assert.equal(fractional.status, 400);
});

test('E2 not found and wrong method: 404 / 405 with a short message and no stack trace', async () => {
  const guest = new Client();
  const missing = await guest.call('GET', '/api/products/does-not-exist');
  assert.equal(missing.status, 404);
  assert.equal((await guest.call('GET', '/api/nothing-here')).status, 404);
  const wrongMethod = await guest.call('DELETE', '/api/products');
  assert.equal(wrongMethod.status, 405);
  for (const result of [missing, wrongMethod]) {
    const text = JSON.stringify(result.data);
    assert.ok(!/at .*\.js|SQLITE|stack/i.test(text));
  }
});

test('E3 image upload: only real JPG/PNG/WebP under 2 MB, stored under a server-chosen name', async () => {
  const admin = await newAdmin();
  const upload = async (bytes, name) => {
    const form = new FormData();
    form.append('file', new Blob([bytes]), name);
    const response = await fetch(`${BASE}/api/admin/upload`, { method: 'POST', body: form, headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.csrf, Origin: BASE } });
    return { status: response.status, data: await response.json() };
  };
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const ok = await upload(png, '../../evil.php.png');
  assert.equal(ok.status, 201);
  assert.match(ok.data.image, /^\/api\/uploads\/[a-f0-9-]{36}\.png$/); // renamed by the server

  const fake = await upload(new TextEncoder().encode('<?php echo 1; ?>'), 'shell.png');
  assert.equal(fake.status, 400); // a wrong file type is refused even if the name says .png
  const big = await upload(new Uint8Array(2 * 1024 * 1024 + 1), 'big.png');
  assert.equal(big.status, 400);
});

/* ---------- gap tests added to match the brief's 15 test IDs (see docs/TASK_DIVISION.md) ---------- */

test('B1-brief registration: bad email, bad phone, 9-character password, mismatched confirmation', async () => {
  const client = new Client();
  const cases = [
    [{ email: 'not-an-email' }, 'email'], [{ email: 'a@b' }, 'email'],
    [{ phone: '12345' }, 'phone'], [{ phone: 'abcdefghij' }, 'phone'],
    [{ password: 'Aa1!aaaaa', confirmPassword: 'Aa1!aaaaa' }, 'password'],
    [{ confirmPassword: 'Different@Pass1' }, 'confirmPassword'],
  ];
  for (const [change, field] of cases) {
    const result = await client.call('POST', '/api/register', profile(uniqueEmail(), change));
    assert.equal(result.status, 400, JSON.stringify(change));
    assert.ok(result.data.fields[field], `expected an error for ${field}`);
  }
});

test('B2-brief cart quantity: 0, negative and above stock are refused on the server', async () => {
  const admin = await newAdmin();
  const productId = await createProduct(admin, 3);
  const member = await newMember();
  for (const quantity of [0, -1]) {
    const result = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity }]));
    assert.equal(result.status, 400, `quantity ${quantity}`);
  }
  const tooMany = await member.call('POST', '/api/checkout', checkoutBody([{ id: productId, quantity: 4 }]));
  assert.equal(tooMany.status, 409); // 4 is above the stock of 3
  assert.equal(await stockOf(productId), 3);
  assert.equal((await member.call('GET', '/api/orders')).data.orders.length, 0);
});

test('S2-brief stored XSS: script text in a product or profile field is refused or stored only as text', async () => {
  const admin = await newAdmin();
  const attack = '<script>alert(1)</script>';
  const base = { name: `XSS ${Date.now()}`, description: 'Long enough description for the XSS test.', price: 10, stock: 5, categoryId: 1, image: '/photos/pua-scarf.jpg', tags: [] };
  for (const change of [{ name: attack }, { description: `${attack} long enough description` }]) {
    const result = await admin.call('POST', '/api/admin/products', { ...base, ...change });
    assert.equal(result.status, 400, JSON.stringify(change)); // refused, so it can never be stored
  }
  const member = await newMember();
  const address = await member.call('PUT', '/api/me', { ...shipping, address: `Lot 1 ${attack}` });
  assert.equal(address.status, 400);
  assert.ok(address.data.fields.address);
});

test('E1-brief checkout fails midway: a later item fails, nothing is saved and every stock is unchanged', async () => {
  const admin = await newAdmin();
  const first = await createProduct(admin, 10);
  const second = await createProduct(admin, 10);
  const scarce = await createProduct(admin, 1);
  const member = await newMember();
  const failed = await member.call('POST', '/api/checkout', checkoutBody([
    { id: first, quantity: 2 }, { id: second, quantity: 3 }, { id: scarce, quantity: 2 },
  ]));
  assert.equal(failed.status, 409);
  assert.equal(await stockOf(first), 10);
  assert.equal(await stockOf(second), 10);
  assert.equal(await stockOf(scarce), 1);
  assert.equal((await member.call('GET', '/api/orders')).data.orders.length, 0);
  assert.ok(!/SQLITE|stack|at .*\.js/i.test(JSON.stringify(failed.data))); // clear message, no internals
});

/* ---------- admin dashboard, members and categories ---------- */

test('D1 dashboard: live totals, charts data and working filters', async () => {
  const admin = await newAdmin();
  const all = (await admin.call('GET', '/api/admin/dashboard')).data;
  assert.ok(all.totals.sales > 0 && all.totals.transactions > 0 && all.totals.members >= 7 && all.totals.products >= 22);
  assert.ok(all.salesByCategory.length >= 3 && all.salesOverTime.length >= 5 && all.ordersByStatus.length >= 3);

  const categorySum = all.salesByCategory.reduce((sum, row) => sum + row.sales, 0);
  assert.ok(Math.abs(categorySum - all.totals.sales) < 0.01); // the chart adds up to the headline number

  const one = (await admin.call('GET', '/api/admin/dashboard?category=wood-carvings')).data;
  assert.ok(one.totals.sales < all.totals.sales);
  assert.deepEqual(one.salesByCategory.map((row) => row.label), ['Wood Carvings']);

  const none = (await admin.call('GET', '/api/admin/dashboard?from=2099-01-01')).data;
  assert.equal(none.totals.transactions, 0);
  const cancelled = (await admin.call('GET', '/api/admin/dashboard?status=cancelled')).data;
  assert.ok(cancelled.totals.transactions > 0 && cancelled.totals.transactions < all.totals.transactions + 50);
});

test('D2 admin lists: members filter and pagination, orders filter, category rules', async () => {
  const admin = await newAdmin();
  const members = (await admin.call('GET', '/api/admin/members?q=siti&pageSize=5')).data;
  assert.ok(members.items.length >= 1);
  assert.ok(members.items.every((member) => /siti/i.test(member.fullName + member.email)));
  assert.ok(members.items[0].orderCount >= 0);

  const orders = (await admin.call('GET', '/api/admin/orders?status=completed&pageSize=5')).data;
  assert.ok(orders.items.length > 0 && orders.items.every((order) => order.status === 'completed'));

  const name = `Test Category ${Date.now()}`;
  const created = await admin.call('POST', '/api/admin/categories', { name, description: 'Temporary' });
  assert.equal(created.status, 201);
  assert.equal((await admin.call('POST', '/api/admin/categories', { name })).status, 409); // names are unique
  assert.equal((await admin.call('DELETE', '/api/admin/categories/1')).status, 409); // still holds products
  assert.equal((await admin.call('DELETE', `/api/admin/categories/${created.data.id}`)).status, 200);

  // A suspended member cannot log in.
  const member = await newMember();
  const id = (await admin.call('GET', `/api/admin/members?q=${encodeURIComponent((await member.call('GET', '/api/me')).data.user.email)}`)).data.items[0].id;
  assert.equal((await admin.call('PATCH', `/api/admin/members/${id}`, { status: 'suspended' })).status, 200);
  assert.equal((await member.call('GET', '/api/me')).data.user, null);
});
