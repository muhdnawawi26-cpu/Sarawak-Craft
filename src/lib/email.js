// "Sends" an email. Every message is saved in email_log. If a Resend API key is configured
// (wrangler secret put RESEND_API_KEY) it is also delivered for real; otherwise it is only logged.

export async function sendEmail(env, userId, to, subject, body) {
  let status = 'logged';

  if (env.RESEND_API_KEY) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_FROM, to, subject, text: body }),
      });
      status = response.ok ? 'sent' : 'failed';
    } catch {
      status = 'failed';
    }
  }

  // A failing mail service must never break checkout, so errors are only recorded.
  await env.DB.prepare('INSERT INTO email_log (user_id, to_email, subject, body, status) VALUES (?, ?, ?, ?, ?)')
    .bind(userId, to, subject, body, status)
    .run();
}

function describeItems(items) {
  return items.map((item) => `  ${item.quantity} x ${item.product_name}  RM ${(item.unit_price * item.quantity).toFixed(2)}`).join('\n');
}

export function receiptEmail(order, items) {
  return {
    subject: `Sarawak Craft receipt ${order.number}`,
    body:
      `Hello ${order.ship_name},\n\nThank you for your order ${order.number}.\n\n${describeItems(items)}\n\n` +
      `Delivery: RM ${order.shipping_fee.toFixed(2)}\nTotal: RM ${order.total.toFixed(2)}\nPayment: ${order.payment_method.toUpperCase()}\n` +
      `Status: ${order.status.replace('_', ' ')}\n\nSarawak Craft`,
  };
}

export function statusEmail(order) {
  return {
    subject: `Order ${order.number} is now ${order.status.replace('_', ' ')}`,
    body: `Hello ${order.ship_name},\n\nYour order ${order.number} is now: ${order.status.replace('_', ' ')}.\n\nSarawak Craft`,
  };
}
