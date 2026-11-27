// Shared MySQL connection pool
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: 'utf8mb4',
  // DATE columns as plain 'YYYY-MM-DD' text, so the time zone (Bangladesh is UTC+6) can't shift the day
  dateStrings: ['DATE'],
  connectionLimit: 10,
});

module.exports = pool;
