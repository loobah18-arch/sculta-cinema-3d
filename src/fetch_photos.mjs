import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_LICENSE_RE = /public domain|cc0|cc[- ]by/i;
export const isAllowedLicense = (lic = '') => ALLOWED_LICENSE_RE.test(String(lic || ''));

export async function fetchCasePhotos(photos = [], outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  const credits = ['# Image Credits', ''];
  for (const spec of photos) {
    try {
      const apiUrl = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
        action: 'query', format: 'json', titles: spec.file,
        prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1024',
      });
      const res = await fetch(apiUrl, { headers: { 'User-Agent': 'ScultaCinema3D/1.0' }, signal: AbortSignal.timeout(20000) });
      const data = await res.json();
      const page = Object.values(data?.query?.pages || {})[0];
      const info = page?.imageinfo?.[0];
      const lic = info?.extmetadata?.LicenseShortName?.value || '';
      if (!info || !isAllowedLicense(lic)) throw new Error(`bad license: ${lic}`);
      const imgRes = await fetch(info.thumburl || info.url, { headers: { 'User-Agent': 'ScultaCinema3D/1.0' }, signal: AbortSignal.timeout(25000) });
      const buf = Buffer.from(await imgRes.arrayBuffer());
      fs.writeFileSync(path.join(outDir, `${spec.id}.jpg`), buf);
      out[spec.id] = { dataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`, caption: spec.caption, license: lic };
      credits.push(`- **${spec.caption}** — ${spec.file} (${lic})`);
      console.log(`[photos] OK ${spec.id} (${Math.round(buf.length / 1024)} KB)`);
    } catch (e) {
      console.warn(`[photos] skip ${spec.id}: ${e.message}`);
    }
  }
  fs.writeFileSync(path.join(outDir, 'credits.md'), credits.join('\n') + '\n');
  return out;
}
