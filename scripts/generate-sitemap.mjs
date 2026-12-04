import fs from 'node:fs/promises';
import path from 'node:path';

const BASE_URL = 'https://lakshysareedraping.vercel.app';

const ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/services', priority: '0.9', changefreq: 'weekly' },
  { path: '/services/pre-pleating', priority: '0.9', changefreq: 'monthly' },
  { path: '/services/bridal-draping', priority: '0.9', changefreq: 'monthly' },
  { path: '/services/wedding-event-draping', priority: '0.8', changefreq: 'monthly' },
  { path: '/occasions/bridal-muhurtham', priority: '0.9', changefreq: 'monthly' },
  { path: '/occasions/reception-styling', priority: '0.8', changefreq: 'monthly' },
  { path: '/occasions/bridesmaid-group-draping', priority: '0.8', changefreq: 'monthly' },
  { path: '/gallery', priority: '0.8', changefreq: 'weekly' },
  { path: '/guides', priority: '0.8', changefreq: 'monthly' },
  { path: '/guides/packing-pre-pleated-kanjeevaram-destination-wedding', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/nine-yard-madisar-vs-nivi-bridal-drape', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/blouse-petticoat-prep-checklist', priority: '0.7', changefreq: 'monthly' },
  { path: '/guides/post-wedding-silk-storage-zari-care', priority: '0.7', changefreq: 'monthly' },
  { path: '/partners', priority: '0.7', changefreq: 'monthly' },
  { path: '/offers', priority: '0.7', changefreq: 'weekly' },
  { path: '/track-booking', priority: '0.8', changefreq: 'weekly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.8', changefreq: 'monthly' },
  { path: '/faq', priority: '0.6', changefreq: 'monthly' },
  { path: '/booking-help', priority: '0.6', changefreq: 'monthly' },
  { path: '/legal/privacy-policy', priority: '0.4', changefreq: 'yearly' },
  { path: '/legal/terms-conditions', priority: '0.4', changefreq: 'yearly' },
  { path: '/legal/cancellation-policy', priority: '0.5', changefreq: 'yearly' },
];

async function main() {
  const today = new Date().toISOString().split('T')[0];
  const entries = ROUTES.map(
    (r) =>
      `  <url>\n    <loc>${BASE_URL}${r.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  const dest = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  await fs.writeFile(dest, xml, 'utf8');
  console.log(`Generated sitemap.xml with ${ROUTES.length} routes.`);
}

main();
