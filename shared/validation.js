// Field rules from the assessment brief (section 5).
// This file is used by the browser (to warn early) and by the Worker (the real check),
// so both sides always agree on what is valid.

export const STATES = [
  'Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang',
  'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu',
];

export const BANKS = [
  'Affin Bank', 'Agrobank', 'Alliance Bank', 'AmBank', 'Bank Islam', 'Bank Muamalat', 'Bank Rakyat', 'BSN',
  'CIMB Bank', 'Citibank', 'Hong Leong Bank', 'HSBC Bank', 'Maybank2u', 'OCBC Bank', 'Public Bank', 'RHB Bank',
  'Standard Chartered', 'UOB Bank',
];

// Only these published test cards are accepted, so nobody types a real card into the demo.
export const DEMO_CARDS = ['4242424242424242', '5555555555554444'];

// Every function returns an error message, or '' when the value is fine.

export function checkFullName(value) {
  const name = String(value ?? '').trim();
  if (name.length < 3 || name.length > 100) return 'Full name must be 3 to 100 characters.';
  if (!/^[\p{L} '.@/-]+$/u.test(name)) return "Full name may only use letters, spaces and ' - . @ /";
  return '';
}

export function checkEmail(value) {
  const email = String(value ?? '').trim();
  if (email.length > 100) return 'Email must be at most 100 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.';
  return '';
}

// Malaysian mobile: 01 plus 8 or 9 digits, and +60 may replace the 0.
export function normalizePhone(value) {
  const digits = String(value ?? '').replace(/[\s-]/g, '');
  if (/^\+?601\d{8,9}$/.test(digits)) return '0' + digits.replace(/^\+?60/, '');
  if (/^01\d{8,9}$/.test(digits)) return digits;
  return '';
}

export function checkPhone(value) {
  return normalizePhone(value) ? '' : 'Enter a Malaysian mobile number, e.g. 012-876 5432.';
}

// Free text never needs angle brackets, so they are refused (stops stored XSS even before output escaping).
const NO_MARKUP = 'Please remove the < and > characters.';
const hasMarkup = (value) => /[<>]/.test(String(value ?? ''));

export function checkAddress(value) {
  if (hasMarkup(value)) return NO_MARKUP;
  const length = String(value ?? '').trim().length;
  return length >= 10 && length <= 200 ? '' : 'Address must be 10 to 200 characters.';
}

export function checkCity(value) {
  if (hasMarkup(value)) return NO_MARKUP;
  const length = String(value ?? '').trim().length;
  return length >= 2 && length <= 60 ? '' : 'Please enter your city or town.';
}

export function checkPostcode(value) {
  return /^[0-9]{5}$/.test(String(value ?? '').trim()) ? '' : 'Postcodes have 5 digits.';
}

export function checkState(value) {
  return STATES.includes(value) ? '' : 'Please choose a state from the list.';
}

export function checkPassword(value) {
  const password = String(value ?? '');
  if (password.length < 10 || password.length > 64) return 'Password must be 10 to 64 characters.';
  if (!/[A-Z]/.test(password)) return 'Password needs an uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password needs a lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password needs a number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password needs a special character.';
  return '';
}

// Checks the fields shared by registration, profile editing and checkout delivery.
// Returns an object of { field: message } for the fields that are wrong.
export function checkContact(fields) {
  const errors = {};
  const results = {
    fullName: checkFullName(fields.fullName),
    phone: checkPhone(fields.phone),
    address: checkAddress(fields.address),
    city: checkCity(fields.city),
    postcode: checkPostcode(fields.postcode),
    state: checkState(fields.state),
  };
  for (const [field, message] of Object.entries(results)) {
    if (message) errors[field] = message;
  }
  return errors;
}

export function checkRegistration(fields) {
  const errors = checkContact(fields);
  const emailError = checkEmail(fields.email);
  if (emailError) errors.email = emailError;
  const passwordError = checkPassword(fields.password);
  if (passwordError) errors.password = passwordError;
  else if (fields.password !== fields.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function checkCard(card) {
  const errors = {};
  if (!String(card?.name ?? '').trim()) errors.cardName = 'Enter the name on the card.';
  if (!DEMO_CARDS.includes(String(card?.number ?? '').replace(/\s/g, ''))) {
    errors.cardNumber = 'Demo checkout: only the demo card works. Please do not enter a real card.';
  }
  const match = /^(\d{2})\/(\d{2})$/.exec(String(card?.expiry ?? '').trim());
  const month = match ? Number(match[1]) : 0;
  const year = match ? 2000 + Number(match[2]) : 0;
  const now = new Date();
  if (month < 1 || month > 12) {
    errors.cardExpiry = 'Enter the expiry as MM/YY.';
  } else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    errors.cardExpiry = 'This card has expired.';
  }
  if (!/^\d{3}$/.test(String(card?.cvv ?? '').trim())) errors.cardCvv = 'Enter the 3-digit CVV.';
  return errors;
}

/* ---------- product fields (admin) ---------- */

export function checkProductName(value) {
  if (hasMarkup(value)) return NO_MARKUP;
  const length = String(value ?? '').trim().length;
  return length >= 3 && length <= 100 ? '' : 'Product name must be 3 to 100 characters.';
}

export function checkProductDescription(value) {
  if (hasMarkup(value)) return NO_MARKUP;
  const length = String(value ?? '').trim().length;
  return length >= 20 && length <= 1000 ? '' : 'Description must be 20 to 1000 characters.';
}

// Above 0 and up to 99,999.99 with at most 2 decimal places.
export function checkPrice(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(text)) return 'Price must be a number with at most 2 decimal places.';
  const price = Number(text);
  return price > 0 && price <= 99999.99 ? '' : 'Price must be above 0 and at most 99,999.99.';
}

export function checkStock(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return 'Stock must be a whole number.';
  return Number(text) <= 9999 ? '' : 'Stock must be between 0 and 9,999.';
}

export function checkProduct(fields) {
  const errors = {};
  const results = {
    name: checkProductName(fields.name),
    description: checkProductDescription(fields.description),
    price: checkPrice(fields.price),
    stock: checkStock(fields.stock),
  };
  for (const [field, message] of Object.entries(results)) {
    if (message) errors[field] = message;
  }
  return errors;
}
