// Runs every Postman collection in tests/postman, one after another
const fs = require('fs');
const path = require('path');
const newman = require('newman');

const dir = path.join(__dirname, 'postman');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.postman_collection.json')).sort();
const baseUrl = process.env.BASE_URL || 'http://localhost:4000';

// Run one collection; resolves true if every test passed
function runOne(file) {
  return new Promise((resolve) => {
    newman.run(
      {
        collection: require(path.join(dir, file)),
        envVar: [{ key: 'baseUrl', value: baseUrl }],
        reporters: 'cli',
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
