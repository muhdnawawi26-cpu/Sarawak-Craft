// Shared order logic: loading an order, changing its status safely, and expiring unpaid orders.
import { HttpError, placeholders } from './http.js';
import { canMove, RULES } from './rules.js';
import { sendEmail, statusEmail } from './email.js';

export function mapOrder(row, items = [], history = []) {
  return {
    id: row.id,
    number: row.number,
    status: row.status,
    subtotal: row.subtotal,
    shippingFee: row.shipping_fee,
    total: row.total,
    delivery: row.delivery,
    paymentMethod: row.payment_method,
    bank: row.bank,
    shipping: {
      fullName: row.ship_name, phone: row.ship_phone, address: row.ship_address,
      city: row.ship_city, postcode: row.ship_postcode, state: row.ship_state,
    },
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customer: row.customer_name, // only filled in the admin views
    customerEmail: row.customer_email,
    items: items.map((item) => ({ productId: item.product_id, name: item.product_name, price: item.unit_price, quantity: item.quantity })),
    history: history.map((entry) => ({ from: entry.from_status, to: entry.to_status, at: entry.changed_at })),
  };
}

export async function loadItems(env, orderIds) {
  if (orderIds.length === 0) return {};
  const { results } = await env.DB.prepare(
    `SELECT * FROM order_items WHERE order_id IN ${placeholders(orderIds)} ORDER BY id`,
  )
    .bind(...orderIds)
    .all();
  const byOrder = {};
  for (const item of results) {
    if (!byOrder[item.order_id]) byOrder[item.order_id] = [];
    byOrder[item.order_id].push(item);
  }
  return byOrder;
}

export async function loadOrder(env, id) {
  const row = await env.DB.prepare(
    `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`,
  )
    .bind(id)
    .first();
  if (!row) throw new HttpError(404, 'Order not found.');

  const items = (await loadItems(env, [row.id]))[row.id] || [];
  const { results: history } = await env.DB.prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY id')
    .bind(row.id)
    .all();
  return { row, items, history };
}

// Moves an order to a new status. Cancelled and failed orders give their stock back.
// Everything runs in one batch (one transaction), and the status is changed last, so if two
// requests race (for example a double click on Cancel) the stock is only returned once.
export async function setOrderStatus(env, row, items, to, changedBy) {
  if (!canMove(row.status, to)) {
    throw new HttpError(409, `An order that is ${row.status.replace('_', ' ')} cannot become ${to.replace('_', ' ')}.`);
  }

  const stillOld = 'EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = ?)';
  const statements = [];

  if (to === 'cancelled' || to === 'failed') {
    for (const item of items) {
      statements.push(
        env.DB.prepare(`UPDATE products SET stock = stock + ? WHERE id = ? AND ${stillOld}`).bind(item.quantity, item.product_id, row.id, row.status),
      );
    }
  }
  statements.push(
    env.DB.prepare(
      `INSERT INTO order_status_history (order_id, from_status, to_status, changed_by)
       SELECT ?, ?, ?, ? WHERE ${stillOld}`,
    ).bind(row.id, row.status, to, changedBy, row.id, row.status),
  );
  statements.push(
    env.DB.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ? AND status = ?").bind(to, row.id, row.status),
  );

  const results = await env.DB.batch(statements);
  if (results[results.length - 1].meta.changes !== 1) {
    throw new HttpError(409, 'This order was just changed by someone else. Please refresh.');
  }
  return { ...row, status: to };
}

export async function notifyStatus(env, order, toEmail) {
  const mail = statusEmail(order);
  await sendEmail(env, order.user_id, toEmail, mail.subject, mail.body);
}

// Business rule R3: an unpaid order is cancelled after 30 minutes, so reserved stock is not stuck forever.
export async function expireStaleOrders(env) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM orders WHERE status = 'pending_payment' AND created_at < datetime('now', ?)`,
  )
    .bind(`-${RULES.pendingMinutes} minutes`)
    .all();

  for (const row of results) {
    const items = (await loadItems(env, [row.id]))[row.id] || [];
    try {
      await setOrderStatus(env, row, items, 'failed', null);
    } catch {
      // Someone paid or cancelled it at the same moment, which is fine.
    }
  }
}
