// SMS sender. Stub for now: prints to console.
// Later: swap the body for a real Bangladesh SMS gateway (FR-20).
const isProd = process.env.NODE_ENV === 'production';

// Dev only: the last 200 messages, so API tests can check them (see routes/dev.js)
const outbox = [];

async function sendSms(phone, message) {
  console.log(`[SMS to ${phone}] ${message}`);

  if (!isProd) {
    outbox.push({ phone, message, sent_at: new Date().toISOString() });
    if (outbox.length > 200) outbox.shift();
  }
}

// Dev only: messages sent to one phone, oldest first
const sentTo = (phone) => outbox.filter((m) => m.phone === phone);

module.exports = { sendSms, sentTo };
