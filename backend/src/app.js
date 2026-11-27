// Express app setup (kept separate from server.js so it is easy to test)
const express = require('express');
const authRoutes = require('./routes/auth');

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);

// Unknown route
app.use((req, res) => res.status(404).json({ error: 'NOT_FOUND' }));

// Any error: bad JSON gives 400, everything else 500
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'BAD_JSON' });
  console.error(err);
  res.status(500).json({ error: 'SERVER_ERROR' });
});

module.exports = app;
