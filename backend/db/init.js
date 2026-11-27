// Creates the database (if missing), runs schema.sql, then every file in seeds/
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function init() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });

  const db = process.env.DB_NAME;
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${db}\` CHARACTER SET utf8mb4`);
  await conn.query(`USE \`${db}\``);

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await conn.query(sql);

  // Seed data (each seed file is safe to run again)
  const seedDir = path.join(__dirname, 'seeds');
  for (const file of fs.readdirSync(seedDir).filter((f) => f.endsWith('.sql')).sort()) {
    await conn.query(fs.readFileSync(path.join(seedDir, file), 'utf8'));
  }

  console.log(`Database "${db}" is ready`);
  await conn.end();
}

init().catch((err) => {
  console.error('DB init failed:', err.message);
  process.exit(1);
});
