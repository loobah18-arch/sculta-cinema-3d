import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_LICENSE_RE = /public domain|cc0|cc[- ]by/i;
const BAD_FILE_RE = /\.(svg|pdf|ogg|webm|tif|tiff|gif)$|logo|icon|coat_of_arms|flag_of|signature|diagram/i;
export const isAllowedLicense = (lic = '') => ALLOWED_LICENSE_RE.test(String(lic || ''));

async function fetchInfoByTitle(title) {
  const apiUrl = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', titles: title,
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1024',
  });
  const res = await fetch(apiUrl, { headers: { 'User-Agent': 'ScultaCinema3D/2.0' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) return null;
  const data = await res.json();
  const page = Object.values(data?.query?.pages || {})[0];
  return page?.imageinfo?.[0] ? { title: page.title, info: page.imageinfo[0] } : null;
}

async function searchCommonsPhoto(query, usedTitles = new Set()) {
  const apiUrl = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '8',
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1024',
  });
  const res = await fetch(apiUrl, { headers: { 'User-Agent': 'ScultaCinema3D/2.0' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) return null;
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});
  for (const p of pages) {
    if (!p?.title || usedTitles.has(p.title) || BAD_FILE_RE.test(p.title)) continue;
    const info = p?.imageinfo?.[0];
    if (!info || !/^image\/(jpeg|png)$/i.test(info.mime || '')) continue;
    if ((info.width || 0) < 400 || (info.height || 0) < 300) continue;
    const lic = info?.extmetadata?.LicenseShortName?.value || '';
    if (!isAllowedLicense(lic)) continue;
    return { title: p.title, info };
  }
  return null;
}

export async function fetchCasePhotos(photos = [], outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  const used = new Set();
  const credits = ['# Image Credits', ''];

  for (const spec of photos) {
    try {
      let hit = spec.file ? await fetchInfoByTitle(spec.file) : null;
      if (!hit && spec.query) hit = await searchCommonsPhoto(spec.query, used);
      if (!hit) throw new Error('no matching open-license photo');
      const lic = hit.info?.extmetadata?.LicenseShortName?.value || '';
      if (!isAllowedLicense(lic)) throw new Error(`disallowed license: ${lic}`);
      used.add(hit.title);
      const imgRes = await fetch(hit.info.thumburl || hit.info.url, { headers: { 'User-Agent': 'ScultaCinema3D/2.0' }, signal: AbortSignal.timeout(25000) });
      if (!imgRes.ok) throw new Error(`image HTTP ${imgRes.status}`);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      fs.writeFileSync(path.join(outDir, `${spec.id}.jpg`), buf);
      out[spec.id] = { dataUrl: `data:image/jpeg;base64,${buf.toString('base64')}`, caption: spec.caption, license: lic, source: hit.title };
      credits.push(`- **${spec.caption}** — ${hit.title} (${lic})`);
      console.log(`[photos] OK ${spec.id} <- ${hit.title} (${Math.round(buf.length / 1024)} KB, ${lic})`);
    } catch (e) {
      console.warn(`[photos] skip ${spec.id}: ${e.message}`);
    }
  }
  fs.writeFileSync(path.join(outDir, 'credits.md'), credits.join('\n') + '\n');
  return out;
}
