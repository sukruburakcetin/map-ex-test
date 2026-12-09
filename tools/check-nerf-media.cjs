const fs = require('node:fs');
const path = require('node:path');

const days = Number(process.argv[2] ?? 14);
if (process.argv.length > 3 || !Number.isInteger(days) || days < 0) {
  console.error('Usage: node tools/check-nerf-media.cjs [days]');
  process.exitCode = 2;
} else {
  const source = fs.readFileSync(path.join(__dirname, '../src/features/nerf/nerfCatalog.ts'), 'utf8');
  const catalog = source.match(/export const nerfCatalog: readonly NerfCatalogSite\[\] = (\[[\s\S]*?\n\]);/);
  if (!catalog) throw new Error('Could not read the NeRF catalog.');
  const sites = JSON.parse(catalog[1]);
  const now = Date.now();
  const cutoff = now + days * 86400000;
  let flagged = 0;
  for (const site of sites) {
    for (const field of ['video', 'thumbnail']) {
      if (!site[field]) {
        console.log(`Missing ${field} | ${site.title}`);
        flagged++;
        continue;
      }
      const url = new URL(site[field]);
      const expiry = url.searchParams.get('oe');
      if (!/(^|\.)fbcdn\.net$/i.test(url.hostname) || !expiry || !/^[0-9a-f]{8}$/i.test(expiry)) continue;
      const expiresAt = Number.parseInt(expiry, 16) * 1000;
      if (expiresAt > cutoff) continue;
      console.log(`${expiresAt <= now ? 'Expired' : 'Expiring'} ${field} | ${site.title} | ${new Date(expiresAt).toISOString()}`);
      flagged++;
    }
  }
  console.log(`Checked ${sites.length} NeRF sites. ${flagged} missing, expired, or expiring media links within ${days} days.`);
  if (flagged) process.exitCode = 1;
}
