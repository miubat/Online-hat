// Dev only: gives every mango product real mango photos (from db/seeds/photos).
// Test runs make products with a fake photo; run this to make the site look real.
// Usage: npm run demo-photos
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../src/db');
const { removeUpload } = require('../src/services/upload');

const SEED_DIR = path.join(__dirname, '..', 'db', 'seeds', 'photos');
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'products');

// Which photos for which mango (checked against the product title)
const PHOTO_SETS = [
  { match: /himsagar|হিমসাগর/i, files: ['mango-himsagar-1.jpg', 'mango-himsagar-2.jpg'] },
  { match: /langra|ল্যাং/i, files: ['mango-langra-1.jpg'] },
  { match: /./, files: ['mango-himsagar-2.jpg', 'mango-langra-1.jpg'] }, // any other mango
];

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Dev only, not for production');
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  // Mango products: in the Mango category, or "mango"/"আম" in the title
  const [products] = await db.query(
    `SELECT p.id, p.title FROM products p JOIN categories c ON c.id = p.category_id
     WHERE c.name_en = 'Mango' OR p.title LIKE '%mango%' OR p.title LIKE '%আম%'`
  );

  for (const p of products) {
    const { files } = PHOTO_SETS.find((s) => s.match.test(p.title));

    // Remove the old photos (rows and files)
    const [old] = await db.query('SELECT url FROM product_images WHERE product_id = ?', [p.id]);
    old.forEach((img) => removeUpload(img.url));
    await db.query('DELETE FROM product_images WHERE product_id = ?', [p.id]);

    // Each product gets its own copy, so deleting one product never breaks another
    for (const file of files) {
      const name = `${crypto.randomBytes(16).toString('hex')}.jpg`;
      fs.copyFileSync(path.join(SEED_DIR, file), path.join(UPLOAD_DIR, name));
      await db.query('INSERT INTO product_images (product_id, url) VALUES (?, ?)', [p.id, `/uploads/products/${name}`]);
    }
  }

  console.log(`Real photos added to ${products.length} mango products.`);
  await db.end();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
