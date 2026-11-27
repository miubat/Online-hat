// Runs every Postman collection in tests/postman, one after another
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const newman = require('newman');

const dir = path.join(__dirname, 'postman');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.postman_collection.json')).sort();
const baseUrl = process.env.BASE_URL || 'http://localhost:4000';

// A 3 MB fake image for the "file too large" test (too big to keep in git)
const bigFile = path.join(dir, 'files', 'big.jpg');
if (!fs.existsSync(bigFile)) fs.writeFileSync(bigFile, Buffer.alloc(3 * 1024 * 1024));

// A fresh admin for each run (new number, so the OTP rate limit never blocks it)
const adminPhone = '016' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0');
execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'make-admin.js'), adminPhone], { stdio: 'inherit' });

// Run one collection; resolves true if every test passed
function runOne(file) {
  return new Promise((resolve) => {
    newman.run(
      {
        collection: require(path.join(dir, file)),
        envVar: [
          { key: 'baseUrl', value: baseUrl },
          { key: 'adminPhone', value: adminPhone },
        ],
        reporters: 'cli',
        workingDir: dir, // upload files are found from here, e.g. files/shop.png
      },
      (err, summary) => resolve(!err && summary.run.failures.length === 0)
    );
  });
}

(async () => {
  let allPassed = true;
  for (const f of files) {
    if (!(await runOne(f))) allPassed = false; // keep going so we see every result
  }
  process.exit(allPassed ? 0 : 1);
})();
