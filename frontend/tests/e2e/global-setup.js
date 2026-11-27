// Runs once before the UI tests:
// 1. checks the backend is up
// 2. makes a fresh admin (new phone each run) and saves the number for the admin test
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BACKEND = process.env.BACKEND_URL || "http://localhost:4000";

module.exports = async () => {
  try {
    await fetch(`${BACKEND}/api/health`);
  } catch {
    throw new Error(`Backend is not running at ${BACKEND}. Start it first: cd backend && npm run dev`);
  }

  const adminPhone = "016" + String(Math.floor(Math.random() * 1e8)).padStart(8, "0");
  const script = path.join(__dirname, "..", "..", "..", "backend", "scripts", "make-admin.js");
  execFileSync(process.execPath, [script, adminPhone], { cwd: path.dirname(path.dirname(script)), stdio: "inherit" });

  fs.writeFileSync(path.join(__dirname, ".admin-phone"), adminPhone);
};
