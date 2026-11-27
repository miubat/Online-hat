// SMS sender. Stub for now: prints to console.
// Later: swap the body for a real Bangladesh SMS gateway (also used by FR-20).
async function sendSms(phone, message) {
  console.log(`[SMS to ${phone}] ${message}`);
}

module.exports = { sendSms };
