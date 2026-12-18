// Administrator API. The router checks the role before any function in this file runs.
import { checkProduct } from '../../shared/validation.js';
import { HttpError, json, placeholders, readJson, readNumber } from '../lib/http.js';
import { expireStaleOrders, loadItems, loadOrder, mapOrder, notifyStatus, setOrderStatus } from '../lib/orders.js';
import { likePattern, loadTags, mapProduct, PRODUCT_SELECT, slugify } from '../lib/products.js';
import { RULES, SALE_STATUSES, STATUSES } from '../lib/rules.js';

const IMAGE_TYPES = [
  { type: 'image/jpeg', ext: 'jpg', starts: [0xff, 0xd8, 0xff] },
  { type: 'image/png', ext: 'png', starts: [0x89, 0x50, 0x4e, 0x47] },
];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Every important admin action is written to the audit log.
function auditStatement(env, adminId, action, entity, entityId, oldValue, newValue) {
  return env.DB.prepare(
    'INSERT INTO audit_log (admin_id, action, entity, entity_id, old_value, new_value) VALUES (?, ?, ?, ?, ?, ?)',
  ).bind(adminId, action, entity, String(entityId), oldValue === null ? null : String(oldValue), newValue === null ? null : String(newValue));
}

const isDate = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text || '');

/* ---------- dashboard ---------- */

// Builds the WHERE part shared by every dashboard query, from the filters in the URL.
function dashboardFilters(params, withStatus) {
  const where = [];
  const values = [];

  if (isDate(params.get('from'))) {
    where.push('o.created_at >= ?');
    values.push(params.get('from'));
  }
  if (isDate(params.get('to'))) {
    where.push("o.created_at < date(?, '+1 day')");
    values.push(params.get('to'));
  }
  if (params.get('category')) {
    where.push('c.slug = ?');
    values.push(params.get('category'));
  }
  if (withStatus) {
    const status = params.get('status') || 'sales';
    if (status === 'sales') {
      where.push(`o.status IN ${placeholders(SALE_STATUSES)}`);
      values.push(...SALE_STATUSES);
    } else if (STATUSES.includes(status)) {
      where.push('o.status = ?');
      values.push(status);
    }
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', values };
}

const SALES_FROM = `FROM orders o
  JOIN order_items oi ON oi.order_id = o.id
  JOIN products p ON p.id = oi.product_id
  JOIN categories c ON c.id = p.category_id`;
const LINE_TOTAL = 'SUM(oi.unit_price * oi.quantity)';

export async function dashboard(env, url) {
  await expireStaleOrders(env);
  const filter = dashboardFilters(url.searchParams, true);
  const statusFree = dashboardFilters(url.searchParams, false);
  const one = (sql, values) => env.DB.prepare(sql).bind(...values);

  const [totals, byCategory, overTime, byStatus, topProducts, counts, lowStock] = await Promise.all([
    one(`SELECT COALESCE(${LINE_TOTAL}, 0) AS sales, COUNT(DISTINCT o.id) AS transactions, COALESCE(SUM(oi.quantity), 0) AS units ${SALES_FROM} ${filter.sql}`, filter.values).first(),
    one(`SELECT c.name AS label, ${LINE_TOTAL} AS sales ${SALES_FROM} ${filter.sql} GROUP BY c.id ORDER BY sales DESC`, filter.values).all(),
    one(`SELECT date(o.created_at) AS day, ${LINE_TOTAL} AS sales, COUNT(DISTINCT o.id) AS orders ${SALES_FROM} ${filter.sql} GROUP BY day ORDER BY day`, filter.values).all(),
    one(`SELECT o.status AS status, COUNT(DISTINCT o.id) AS orders ${SALES_FROM} ${statusFree.sql} GROUP BY o.status`, statusFree.values).all(),
    one(`SELECT p.name AS label, SUM(oi.quantity) AS units, ${LINE_TOTAL} AS sales ${SALES_FROM} ${filter.sql} GROUP BY p.id ORDER BY sales DESC LIMIT 5`, filter.values).all(),
    one("SELECT (SELECT COUNT(*) FROM users WHERE role = 'member') AS members, (SELECT COUNT(*) FROM products) AS products", []).first(),
    one('SELECT id, name, stock FROM products WHERE available = 1 AND stock <= ? ORDER BY stock, name LIMIT 20', [RULES.lowStock]).all(),
  ]);

  return json({
    totals: { ...totals, members: counts.members, products: counts.products, lowStockCount: lowStock.results.length },
    salesByCategory: byCategory.results,
    salesOverTime: overTime.results,
    ordersByStatus: byStatus.results,
    topProducts: topProducts.results,
    lowStock: lowStock.results,
  });
}

/* ---------- members ---------- */

// GET /api/admin/members?q=&status=&page=   (JOIN + COUNT + SUM + GROUP BY)
export async function listMembers(env, url) {
  const params = url.searchParams;
  const where = ["u.role = 'member'"];
  const values = [];
  const keyword = (params.get('q') || '').trim().slice(0, 100);
  if (keyword) {
    where.push("(u.full_name LIKE ? ESCAPE '!' OR u.email LIKE ? ESCAPE '!')");
    values.push(likePattern(keyword), likePattern(keyword));
  }
  if (['active', 'suspended'].includes(params.get('status'))) {
    where.push('u.status = ?');
    values.push(params.get('status'));
  }

  const pageSize = readNumber(params.get('pageSize'), 10, 1, 50);
  const { total } = await env.DB.prepare(`SELECT COUNT(*) AS total FROM users u WHERE ${where.join(' AND ')}`).bind(...values).first();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = readNumber(params.get('page'), 1, 1, pages);

  const { results } = await env.DB.prepare(
    `SELECT u.id, u.full_name, u.email, u.phone, u.city, u.state, u.status, u.created_at,
            COUNT(o.id) AS order_count, COALESCE(SUM(CASE WHEN o.status IN ('confirmed','processing','completed') THEN o.total END), 0) AS total_spent
       FROM users u LEFT JOIN orders o ON o.user_id = u.id
      WHERE ${where.join(' AND ')} GROUP BY u.id ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(...values, pageSize, (page - 1) * pageSize)
    .all();

  return json({
    items: results.map((row) => ({
      id: row.id, fullName: row.full_name, email: row.email, phone: row.phone, city: row.city, state: row.state,
      status: row.status, joined: row.created_at, orderCount: row.order_count, totalSpent: row.total_spent,
    })),
    total, page, pages,
  });
}

//edited on 18/12/2027
export async function setMemberStatus(request, env, admin, id) {
  const { status } = await readJson(request);
  if (!['active', 'suspended'].includes(status)) throw new HttpError(400, 'Status must be active or suspended.');

  const member = await env.DB.prepare("SELECT id, status FROM users WHERE id = ? AND role = 'member'").bind(id).first();
  if (!member) throw new HttpError(404, 'Member not found.');

  const statements = [
    env.DB.prepare('UPDATE users SET status = ? WHERE id = ?').bind(status, member.id),
  ];
  if (status === 'suspended') {
    // A suspended member is logged out everywhere straight away.
    statements.push(env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(member.id));
  }
  statements.push(auditStatement(env, admin.id, 'member.status', 'user', member.id, member.status, status));

  await env.DB.batch(statements);
  return json({ ok: true });
}

/* ---------- categories ---------- */

export async function saveCategory(request, env, admin, id) {
  const body = await readJson(request);
  const name = String(body.name ?? '').trim();
  const description = String(body.description ?? '').trim().slice(0, 200);
  if (name.length < 3 || name.length > 60) throw new HttpError(400, 'Category name must be 3 to 60 characters.', { name: 'Category name must be 3 to 60 characters.' });

  const slug = slugify(name);
  const clash = await env.DB.prepare('SELECT id FROM categories WHERE (name = ? OR slug = ?) AND id != ?').bind(name, slug, id || 0).first();
  if (clash) throw new HttpError(409, 'Another category already has that name.', { name: 'Another category already has that name.' });

  if (id) {
    await env.DB.batch([
      env.DB.prepare('UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?').bind(name, slug, description, id),
      auditStatement(env, admin.id, 'category.update', 'category', id, null, name),
    ]);
    return json({ ok: true });
  }
  const result = await env.DB.prepare('INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)').bind(name, slug, description).run();
  await auditStatement(env, admin.id, 'category.create', 'category', result.meta.last_row_id, null, name).run();
  return json({ ok: true, id: result.meta.last_row_id }, 201);
}

export async function deleteCategory(env, admin, id) {
  const category = await env.DB.prepare('SELECT id, name FROM categories WHERE id = ?').bind(id).first();
  if (!category) throw new HttpError(404, 'Category not found.');

  // Business rule: a category that still holds products cannot be deleted.
  const { used } = await env.DB.prepare('SELECT COUNT(*) AS used FROM products WHERE category_id = ?').bind(id).first();
  if (used > 0) throw new HttpError(409, `"${category.name}" still has ${used} product(s). Move or hide them first.`);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id),
    auditStatement(env, admin.id, 'category.delete', 'category', id, category.name, null),
  ]);
  return json({ ok: true });
}

/* ---------- products ---------- */

// GET /api/admin/products?q=&category=&lowStock=1&page=   (also lists hidden products)
export async function listAdminProducts(env, url) {
  const params = url.searchParams;
  const where = ['1 = 1'];
  const values = [];
  const keyword = (params.get('q') || '').trim().slice(0, 100);
  if (keyword) {
    where.push("p.name LIKE ? ESCAPE '!'");
    values.push(likePattern(keyword));
  }
  if (params.get('category')) {
    where.push('c.slug = ?');
    values.push(params.get('category'));
  }
  if (params.get('lowStock') === '1') {
    where.push('p.stock <= ?');
    values.push(RULES.lowStock);
  }

  const pageSize = readNumber(params.get('pageSize'), 10, 1, 50);
  const { total } = await env.DB.prepare(`SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id WHERE ${where.join(' AND ')}`).bind(...values).first();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = readNumber(params.get('page'), 1, 1, pages);

  const { results } = await env.DB.prepare(`${PRODUCT_SELECT} WHERE ${where.join(' AND ')} ORDER BY p.name COLLATE NOCASE LIMIT ? OFFSET ?`)
    .bind(...values, pageSize, (page - 1) * pageSize)
    .all();
  const tags = await loadTags(env, results.map((row) => row.id));
  return json({ items: results.map((row) => mapProduct(row, tags[row.id])), total, page, pages });
}

function readProduct(body) {
  const errors = checkProduct(body);
  const image = String(body.image ?? '').trim();
  // Images are either bundled photos or files uploaded through this server.
  if (!/^\/(photos|api\/uploads)\/[A-Za-z0-9._-]+$/.test(image)) errors.image = 'Choose an image by uploading a JPG, PNG or WebP file.';
  const tags = Array.isArray(body.tags) ? body.tags.map((tag) => String(tag).trim()).filter(Boolean) : [];
  if (tags.length > 8 || tags.some((tag) => tag.length > 30)) errors.tags = 'Use at most 8 tags of up to 30 characters.';
  return { errors, image, tags };
}

async function checkProductRefs(env, body, id) {
  const category = await env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(Number(body.categoryId)).first();
  if (!category) throw new HttpError(400, 'Please choose a category.', { categoryId: 'Please choose a category.' });

  if (body.artisanId) {
    const artisan = await env.DB.prepare('SELECT id FROM artisans WHERE id = ?').bind(body.artisanId).first();
    if (!artisan) throw new HttpError(400, 'Unknown artisan.', { artisanId: 'Unknown artisan.' });
  }
  // The name must be unique inside its category.
  const clash = await env.DB.prepare('SELECT id FROM products WHERE category_id = ? AND name = ? COLLATE NOCASE AND id != ?')
    .bind(category.id, body.name.trim(), id || '')
    .first();
  if (clash) throw new HttpError(409, 'A product with this name already exists in that category.', { name: 'A product with this name already exists in that category.' });
  return category.id;
}

function tagStatements(env, productId, tags) {
  const statements = [env.DB.prepare('DELETE FROM product_tags WHERE product_id = ?').bind(productId)];
  for (const tag of tags) {
    statements.push(env.DB.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)').bind(tag));
    statements.push(
      env.DB.prepare('INSERT OR IGNORE INTO product_tags (product_id, tag_id) SELECT ?, id FROM tags WHERE name = ?').bind(productId, tag),
    );
  }
  return statements;
}

export async function createProduct(request, env, admin) {
  const body = await readJson(request);
  const { errors, image, tags } = readProduct(body);
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please fix the highlighted fields.', errors);
  const categoryId = await checkProductRefs(env, body, null);

  let id = slugify(body.name) || 'product';
  while (await env.DB.prepare('SELECT id FROM products WHERE id = ?').bind(id).first()) id += `-${Math.floor(Math.random() * 90 + 10)}`;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO products (id, category_id, artisan_id, name, description, price, stock, image, available, materials, size, featured)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      id, categoryId, body.artisanId || null, body.name.trim(), body.description.trim(), Number(body.price), Number(body.stock), image,
      body.available === false ? 0 : 1, String(body.materials ?? '').slice(0, 100), String(body.size ?? '').slice(0, 100), body.featured ? 1 : 0,
    ),
    ...tagStatements(env, id, tags),
    auditStatement(env, admin.id, 'product.create', 'product', id, null, `${body.name.trim()} (RM ${Number(body.price).toFixed(2)}, stock ${body.stock})`),
  ]);
  return json({ id }, 201);
}

export async function updateProduct(request, env, admin, id) {
  const before = await env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(id).first();
  if (!before) throw new HttpError(404, 'Product not found.');

  const body = await readJson(request);
  const { errors, image, tags } = readProduct(body);
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please fix the highlighted fields.', errors);
  const categoryId = await checkProductRefs(env, body, id);

  const price = Number(body.price);
  const stock = Number(body.stock);
  const available = body.available === false ? 0 : 1;

  const statements = [
    env.DB.prepare(
      `UPDATE products SET category_id = ?, artisan_id = ?, name = ?, description = ?, price = ?, stock = ?, image = ?,
         available = ?, materials = ?, size = ?, featured = ? WHERE id = ?`,
    ).bind(
      categoryId, body.artisanId || null, body.name.trim(), body.description.trim(), price, stock, image, available,
      String(body.materials ?? '').slice(0, 100), String(body.size ?? '').slice(0, 100), body.featured ? 1 : 0, id,
    ),
    ...tagStatements(env, id, tags),
  ];
  // The audit log records price, stock and availability changes with the old and the new value.
  if (price !== before.price) statements.push(auditStatement(env, admin.id, 'product.price', 'product', id, before.price, price));
  if (stock !== before.stock) statements.push(auditStatement(env, admin.id, 'product.stock', 'product', id, before.stock, stock));
  if (available !== before.available) statements.push(auditStatement(env, admin.id, 'product.availability', 'product', id, before.available, available));
  statements.push(auditStatement(env, admin.id, 'product.update', 'product', id, null, body.name.trim()));

  await env.DB.batch(statements);
  return json({ ok: true });
}

// POST /api/admin/upload  (multipart form with a "file" field)
export async function uploadImage(request, env) {
  let form;
  try {
    form = await request.formData();
  } catch {
    throw new HttpError(400, 'Please send the image as a form upload.');
  }
  const file = form.get('file');
  if (!file || typeof file === 'string') throw new HttpError(400, 'No image was uploaded.');
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(400, 'The image must be 2 MB or smaller.');

  // The type is decided from the file's first bytes, not from its name, which the user controls.
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isWebp = bytes.length > 12 && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  const kind = isWebp
    ? { type: 'image/webp', ext: 'webp' }
    : IMAGE_TYPES.find((item) => item.starts.every((byte, index) => bytes[index] === byte));
  if (!kind) throw new HttpError(400, 'Only JPG, PNG or WebP images are allowed.');

  // The server picks the file name, so a hostile name can never reach storage.
  const name = `${crypto.randomUUID()}.${kind.ext}`;
  await env.UPLOADS.put(`img/${name}`, bytes, { metadata: { type: kind.type } });
  return json({ image: `/api/uploads/${name}` }, 201);
}

export async function serveUpload(env, name) {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name)) throw new HttpError(404, 'Not found.');
  const { value, metadata } = await env.UPLOADS.getWithMetadata(`img/${name}`, 'arrayBuffer');
  if (!value) throw new HttpError(404, 'Not found.');
  return new Response(value, {
    headers: { 'Content-Type': metadata.type, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' },
  });
}

/* ---------- orders ---------- */

// GET /api/admin/orders?status=&q=&from=&to=&page=
export async function listAdminOrders(env, url) {
  await expireStaleOrders(env);
  const params = url.searchParams;
  const where = ['1 = 1'];
  const values = [];
  if (STATUSES.includes(params.get('status'))) {
    where.push('o.status = ?');
    values.push(params.get('status'));
  }
  const keyword = (params.get('q') || '').trim().slice(0, 100);
  if (keyword) {
    where.push("(o.number LIKE ? ESCAPE '!' OR u.full_name LIKE ? ESCAPE '!' OR u.email LIKE ? ESCAPE '!')");
    values.push(likePattern(keyword), likePattern(keyword), likePattern(keyword));
  }
  if (isDate(params.get('from'))) {
    where.push('o.created_at >= ?');
    values.push(params.get('from'));
  }
  if (isDate(params.get('to'))) {
    where.push("o.created_at < date(?, '+1 day')");
    values.push(params.get('to'));
  }

  const pageSize = readNumber(params.get('pageSize'), 10, 1, 50);
  const from = `FROM orders o JOIN users u ON u.id = o.user_id WHERE ${where.join(' AND ')}`;
  const { total } = await env.DB.prepare(`SELECT COUNT(*) AS total ${from}`).bind(...values).first();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = readNumber(params.get('page'), 1, 1, pages);

  const { results } = await env.DB.prepare(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email ${from} ORDER BY o.id DESC LIMIT ? OFFSET ?`,
  )
    .bind(...values, pageSize, (page - 1) * pageSize)
    .all();
  const items = await loadItems(env, results.map((row) => row.id));
  return json({ items: results.map((row) => mapOrder(row, items[row.id])), total, page, pages });
}

export async function changeOrderStatus(request, env, admin, id) {
  const { status } = await readJson(request);
  if (!STATUSES.includes(status)) throw new HttpError(400, 'Unknown order status.');

  const { row, items } = await loadOrder(env, Number(id));
  // setOrderStatus rejects invalid moves (for example Completed -> Processing) with a 409.
  const updated = await setOrderStatus(env, row, items, status, admin.id);
  await auditStatement(env, admin.id, 'order.status', 'order', row.number, row.status, status).run();
  await notifyStatus(env, updated, row.customer_email);
  return json({ order: mapOrder(updated, items) });
}

/* ---------- logs ---------- */

export async function listAudit(env, url) {
  const pageSize = readNumber(url.searchParams.get('pageSize'), 15, 1, 50);
  const { total } = await env.DB.prepare('SELECT COUNT(*) AS total FROM audit_log').first();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = readNumber(url.searchParams.get('page'), 1, 1, pages);

  const { results } = await env.DB.prepare(
    `SELECT a.*, u.full_name AS admin_name FROM audit_log a JOIN users u ON u.id = a.admin_id ORDER BY a.id DESC LIMIT ? OFFSET ?`,
  )
    .bind(pageSize, (page - 1) * pageSize)
    .all();
  return json({
    items: results.map((row) => ({
      id: row.id, admin: row.admin_name, action: row.action, entity: row.entity, entityId: row.entity_id,
      oldValue: row.old_value, newValue: row.new_value, at: row.created_at,
    })),
    total, page, pages,
  });
}

export async function listEmails(env) {
  const { results } = await env.DB.prepare('SELECT id, to_email, subject, status, created_at FROM email_log ORDER BY id DESC LIMIT 30').all();
  return json({ items: results.map((row) => ({ id: row.id, to: row.to_email, subject: row.subject, status: row.status, at: row.created_at })) });
}

