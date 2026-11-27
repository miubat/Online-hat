// Starts the API server
require('dotenv').config({ quiet: true });

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env first.');
  process.exit(1);
}

const app = require('./app');
const port = process.env.PORT || 4000;

app.listen(port, () => console.log(`Kheto API running on http://localhost:${port}`));
