import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const IMAGES_DIR = path.resolve(process.cwd(), 'public', 'assets', 'images');
const RESPONSIVE_WIDTHS = [480, 800];

async function needsUpdate(srcStat, destPath) {
  const destStat = await fs.stat(destPath).catch(() => null);
  return !destStat || destStat.mtimeMs < srcStat.mtimeMs;
}

async function main() {
  const entries = await fs.readdir(IMAGES_DIR, { withFileTypes: true });
  const baseWebps = entries
    .filter(
      (e) =>
        e.isFile() &&
        e.name.toLowerCase().endsWith('.webp') &&
        !/-(?:480|600|800)w\.webp$/i.test(e.name)
    )
    .map((e) => e.name);

  let created = 0;
  let skipped = 0;

  for (const file of baseWebps) {
    const srcPath = path.join(IMAGES_DIR, file);
    const stem = file.replace(/\.webp$/i, '');

    try {
      const srcStat = await fs.stat(srcPath);
      const avifPath = path.join(IMAGES_DIR, `${stem}.avif`);

      if (await needsUpdate(srcStat, avifPath)) {
        await sharp(srcPath).avif({ quality: 52, effort: 4 }).toFile(avifPath);
        created += 1;
      } else {
        skipped += 1;
      }

      for (const width of RESPONSIVE_WIDTHS) {
        const wWebp = path.join(IMAGES_DIR, `${stem}-${width}w.webp`);
        const wAvif = path.join(IMAGES_DIR, `${stem}-${width}w.avif`);

        if (await needsUpdate(srcStat, wWebp)) {
          await sharp(srcPath)
            .resize({ width, withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(wWebp);
          created += 1;
        } else {
          skipped += 1;
        }

        if (await needsUpdate(srcStat, wAvif)) {
          await sharp(srcPath)
            .resize({ width, withoutEnlargement: true })
            .avif({ quality: 52, effort: 4 })
            .toFile(wAvif);
          created += 1;
        } else {
          skipped += 1;
        }
      }
    } catch (err) {
      console.error(`Failed to optimize ${file}:`, err.message);
    }
  }

  console.log(`Image optimization complete: ${created} created, ${skipped} up-to-date.`);
}

main();
