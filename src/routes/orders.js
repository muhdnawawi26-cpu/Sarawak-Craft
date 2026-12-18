// Member checkout, receipts and order history.
import { BANKS, checkCard, checkContact, normalizePhone } from '../../shared/validation.js';
import { requireLogin } from '../lib/auth.js';
import { sendEmail, receiptEmail } from '../lib/email.js';
import { HttpError, json, money, placeholders, readJson } from '../lib/http.js';
import { expireStaleOrders, loadItems, loadOrder, mapOrder, notifyStatus, setOrderStatus } from '../lib/orders.js';
import { MEMBER_CAN_CANCEL, RULES, shippingFee } from '../lib/rules.js';

// Cleans up the cart sent by the browser. Never trust it: ids, quantities and duplicates are all checked.
function readItems(body) {
  if (!Array.isArray(body.items) || body.items.length === 0) throw new HttpError(400, 'Your cart is empty.');
  if (body.items.length > 50) throw new HttpError(400, 'Too many different items in one order.');

  const merged = new Map();
  for (const item of body.items) {
    const id = typeof item?.id === 'string' ? item.id : '';
    const quantity = Number(item?.quantity);
    if (!id || !Number.isInteger(quantity) || quantity < 1) throw new HttpError(400, 'Each cart item needs a product and a whole-number quantity.');
    merged.set(id, (merged.get(id) || 0) + quantity);
  }
  return [...merged].map(([id, quantity]) => ({ id, quantity }));
}

function readPayment(body) {
  const payment = body.payment || {};
  if (!['fpx', 'card', 'cod'].includes(payment.method)) throw new HttpError(400, 'Please choose a payment method.');

  const errors = {};
  if (payment.method === 'fpx' && !BANKS.includes(payment.bank)) errors.bank = 'Please choose your bank.';
  if (payment.method === 'card') Object.assign(errors, checkCard(payment.card));
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please check your payment details.', errors);
  return payment;
}

export async function checkout(request, env, session) {
  const user = requireLogin(session);
  if (user.role === 'admin') throw new HttpError(403, 'Administrator accounts cannot place orders.');

  const body = await readJson(request);
  const shipping = body.shipping || {};
  const errors = checkContact(shipping);
  if (Object.keys(errors).length > 0) throw new HttpError(400, 'Please fix the highlighted fields.', errors);
  if (!['standard', 'express'].includes(body.delivery)) throw new HttpError(400, 'Please choose a delivery method.');
  const notes = String(body.notes ?? '').trim().slice(0, 300);
  const payment = readPayment(body);
  const wanted = readItems(body);

  await expireStaleOrders(env);

  // R2: a member can have at most 2 unpaid orders at once.
  const { open } = await env.DB.prepare("SELECT COUNT(*) AS open FROM orders WHERE user_id = ? AND status = 'pending_payment'").bind(user.id).first();
  if (open >= RULES.maxOpenPending) {
    throw new HttpError(409, 'You already have 2 unpaid orders. Please pay or cancel one first.');
  }

  // The server reads the real price and stock. The prices in the browser are never used.
  const { results: found } = await env.DB.prepare(
    `SELECT id, name, price, stock, available FROM products WHERE id IN ${placeholders(wanted)}`,
  )
    .bind(...wanted.map((item) => item.id))
    .all();
  const byId = new Map(found.map((product) => [product.id, product]));

  const lines = [];
  let subtotal = 0;
  for (const { id, quantity } of wanted) {
    const product = byId.get(id);
    if (!product || product.available !== 1) throw new HttpError(409, 'An item in your cart is no longer available. Please remove it.');
    if (quantity > RULES.maxPerProduct) throw new HttpError(409, `You can buy at most ${RULES.maxPerProduct} of ${product.name} per order.`); // R1
    if (quantity > product.stock) {
      const left = product.stock === 0 ? 'sold out' : `only ${product.stock} left`;
      throw new HttpError(409, `Sorry, ${product.name} is ${left}.`);
    }
    // R12: when only a few are left, one order may take at most 2, so more shoppers get a chance.
    if (product.stock <= RULES.lowStock && quantity > RULES.lowStockMaxPerOrder) {
      throw new HttpError(409, `Only a few ${product.name} are left, so you can buy at most ${RULES.lowStockMaxPerOrder} per order.`);
    }
    lines.push({ product, quantity });
    subtotal += product.price * quantity;
  }
  subtotal = money(subtotal);
  // R11: small orders are not worth the delivery cost, so the minimum is RM 40 before delivery.
  if (subtotal < RULES.minOrderSubtotal) {
    throw new HttpError(409, `The minimum order is RM ${RULES.minOrderSubtotal} before delivery. Your items come to RM ${subtotal.toFixed(2)}.`);
  }
  const fee = shippingFee(body.delivery, subtotal);
  const total = money(subtotal + fee);

  // R4: cash on delivery is limited, because the courier carries the risk.
  if (payment.method === 'cod' && total > RULES.codMaxTotal) {
    throw new HttpError(409, `Cash on delivery is only available for orders up to RM ${RULES.codMaxTotal}.`);
  }

  // FPX waits for the bank page. Card and cash on delivery are confirmed straight away.
  const status = payment.method === 'fpx' ? 'pending_payment' : 'confirmed';
  const number = `SC-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

  // One batch = one transaction. The stock column cannot go below 0 (CHECK constraint), so if
  // another buyer took the last unit first, the update fails and EVERYTHING here is rolled back.
  const statements = [
    env.DB.prepare(
      `INSERT INTO orders (number, user_id, status, subtotal, shipping_fee, total, delivery, payment_method, bank,
         ship_name, ship_phone, ship_address, ship_city, ship_postcode, ship_state, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      number, user.id, status, subtotal, fee, total, body.delivery, payment.method, payment.method === 'fpx' ? payment.bank : '',
      shipping.fullName.trim(), normalizePhone(shipping.phone), shipping.address.trim(), shipping.city.trim(),
      shipping.postcode.trim(), shipping.state, notes,
    ),
  ];
  for (const { product, quantity } of lines) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
         VALUES ((SELECT id FROM orders WHERE number = ?), ?, ?, ?, ?)`,
      ).bind(number, product.id, product.name, product.price, quantity),
    );
    statements.push(env.DB.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').bind(quantity, product.id));
  }
  statements.push(
    env.DB.prepare(
      'INSERT INTO order_status_history (order_id, from_status, to_status, changed_by) VALUES ((SELECT id FROM orders WHERE number = ?), NULL, ?, ?)',
    ).bind(number, status, user.id),
  );

  try {
    await env.DB.batch(statements);
  } catch (error) {
    if (/CHECK constraint|SQLITE_CONSTRAINT/i.test(String(error.message))) {
      throw new HttpError(409, 'Sorry, someone else just bought the last units. Please review your cart.');
    }
    throw error;
  }

  const created = await env.DB.prepare('SELECT id FROM orders WHERE number = ?').bind(number).first();
  const { row, items } = await loadOrder(env, created.id);
  if (status === 'confirmed') await emailReceipt(env, user, row, items);
  return json({ order: mapOrder(row, items) }, 201);
}

async function emailReceipt(env, user, row, items) {
  const mail = receiptEmail(row, items);
  await sendEmail(env, user.id, user.email, mail.subject, mail.body);
}

// POST /api/orders/:id/pay  { result: 'success' | 'cancel' }   (the simulated bank page for FPX)
export async function payOrder(request, env, session, id) {
  const user = requireLogin(session);
  const { result } = await readJson(request);
  const { row, items } = await loadOwnOrder(env, user, id);
  if (row.payment_method !== 'fpx' || row.status !== 'pending_payment') {
    throw new HttpError(409, 'This order is not waiting for an online-banking payment.');
  }

  const updated = await setOrderStatus(env, row, items, result === 'success' ? 'confirmed' : 'cancelled', user.id);
  if (result === 'success') await emailReceipt(env, user, updated, items);
  return json({ order: mapOrder(updated, items) });
}

// Members may cancel their own order until the shop starts processing it.
export async function cancelOrder(env, session, id) {
  const user = requireLogin(session);
  const { row, items } = await loadOwnOrder(env, user, id);
  if (!MEMBER_CAN_CANCEL.includes(row.status)) {
    throw new HttpError(409, 'This order can no longer be cancelled. Please contact us.');
  }
  const updated = await setOrderStatus(env, row, items, 'cancelled', user.id);
  await notifyStatus(env, updated, user.email);
  return json({ order: mapOrder(updated, items) });
}

async function loadOwnOrder(env, user, id) {
  const order = await loadOrder(env, Number(id));
  // 404 (not 403) for someone else's order, so order numbers cannot be probed.
  if (order.row.user_id !== user.id) throw new HttpError(404, 'Order not found.');
  return order;
}

export async function myOrders(env, session) {
  const user = requireLogin(session);
  await expireStaleOrders(env);
  const { results } = await env.DB.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').bind(user.id).all();
  const items = await loadItems(env, results.map((row) => row.id));
  return json({ orders: results.map((row) => mapOrder(row, items[row.id])) });
}

export async function getOrder(env, session, id) {
  const user = requireLogin(session);
  await expireStaleOrders(env);
  const { row, items, history } = await loadOrder(env, Number(id));
  if (row.user_id !== user.id && user.role !== 'admin') throw new HttpError(404, 'Order not found.');
  return json({ order: mapOrder(row, items, history) });
}
