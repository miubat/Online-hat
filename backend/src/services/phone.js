// Turns "+8801712345678" / "8801712345678" / "01712345678" into "01712345678".
// Returns null if it is not a valid Bangladesh mobile number.
function normalizePhone(input) {
  if (typeof input !== 'string') return null;

  let phone = input.replace(/[\s-]/g, '');
  if (phone.startsWith('+88')) phone = phone.slice(3);
  else if (phone.startsWith('88')) phone = phone.slice(2);

  // BD mobile: 01 + operator digit (3-9) + 8 digits
  return /^01[3-9]\d{8}$/.test(phone) ? phone : null;
}

module.exports = { normalizePhone };
