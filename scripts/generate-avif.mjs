import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'assets', 'images');

async function main() {
  const entries = await fs.readdir(IMAGES_DIR, { withFileTypes: true });
  const webpFiles = entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.webp'))
    .map((e) => e.name);

  let created = 0;
  let skipped = 0;

  for (const file of webpFiles) {
    const srcPath = path.join(IMAGES_DIR, file);
    const avifName = file.replace(/\.webp$/i, '.avif');
    const destPath = path.join(IMAGES_DIR, avifName);

    try {
      const [srcStat, destStat] = await Promise.all([
        fs.stat(srcPath),
        fs.stat(destPath).catch(() => null),
      ]);
      if (destStat && destStat.mtimeMs >= srcStat.mtimeMs) {
        skipped += 1;
        continue;
      }
      await sharp(srcPath)
        .avif({ quality: 52, effort: 4 })
        .toFile(destPath);
      created += 1;
    } catch (err) {
      console.error(`Failed to convert ${file}:`, err.message);
    }
  }

  console.log(`AVIF optimization complete: ${created} created, ${skipped} up-to-date.`);
}

main();
