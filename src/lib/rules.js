// Business rules. They live on the server, so hiding a button in the page is never the only protection.

import { STATUSES, TRANSITIONS } from '../../shared/orderStatus.js';

export { STATUSES, TRANSITIONS };

// Orders that count as sales in the dashboard (money received or promised).
export const SALE_STATUSES = ['confirmed', 'processing', 'completed'];

// A member may cancel by themselves only before the shop starts preparing the order.
export const MEMBER_CAN_CANCEL = ['pending_payment', 'confirmed'];

export function canMove(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

export const RULES = {
  maxPerProduct: 10, // R1: at most 10 units of one product in one order
  maxOpenPending: 2, // R2: at most 2 unpaid orders at the same time
  pendingMinutes: 30, // R3: an unpaid order is cancelled after 30 minutes and its stock is released
  codMaxTotal: 500, // R4: cash on delivery is not offered for orders above RM 500
  freeShippingFrom: 150, // R5: free standard delivery from RM 150
  standardFee: 8,
  expressFee: 15,
  lowStock: 5, // products with this much stock or less are shown as "low stock"
  loginAttempts: 5, // R6: 5 wrong passwords lock the account for 15 minutes
  lockMinutes: 15,
  minOrderSubtotal: 40, // R11: an order must be at least RM 40 before delivery
  lowStockMaxPerOrder: 2, // R12: when a product is low on stock, one order may take at most 2
};

export function shippingFee(delivery, subtotal) {
  if (delivery === 'express') return RULES.expressFee;
  return subtotal >= RULES.freeShippingFrom ? 0 : RULES.standardFee;
}
