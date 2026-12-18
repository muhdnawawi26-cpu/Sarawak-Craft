// Order flow: Pending Payment -> Confirmed -> Processing -> Completed, plus Cancelled / Failed.
// Anything not listed here is an invalid move. The server enforces it; the admin screen uses it
// only to offer the right choices.
export const TRANSITIONS = {
  pending_payment: ['confirmed', 'cancelled', 'failed'],
  confirmed: ['processing', 'cancelled'],
  processing: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  failed: [],
};

export const STATUSES = Object.keys(TRANSITIONS);
