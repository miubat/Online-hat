// Creates the database (if missing), then runs:
//   1. schema.sql      - new tables (CREATE TABLE IF NOT EXISTS)
//   2. migrations/*.sql - changes to existing tables, each file runs only once
//   3. seeds/*.sql      - starting data (safe to run again)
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

  // Migrations: remember which files already ran
  await conn.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name   VARCHAR(100) PRIMARY KEY,
    run_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const [done] = await conn.query('SELECT name FROM schema_migrations');
  const doneNames = done.map((r) => r.name);

  const migrationDir = path.join(__dirname, 'migrations');
  for (const file of fs.readdirSync(migrationDir).filter((f) => f.endsWith('.sql')).sort()) {
    if (doneNames.includes(file)) continue;
    await conn.query(fs.readFileSync(path.join(migrationDir, file), 'utf8'));
    await conn.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
    console.log(`Migration ran: ${file}`);
  }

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
