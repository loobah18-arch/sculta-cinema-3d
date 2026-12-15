import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_LICENSE_RE = /public domain|cc0|cc[- ]by/i;
const BAD_FILE_RE = /\.(svg|pdf|ogg|webm|tif|tiff|gif)$|logo|icon|coat_of_arms|flag_of|signature|diagram/i;
const UA = 'ScultaCinema3D/2.0 (https://github.com/loobah18-arch/sculta-cinema-3d)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const isAllowedLicense = (lic = '') => ALLOWED_LICENSE_RE.test(String(lic || ''));

async function fetchJsonRetry(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
    if (res.status === 429 || res.status === 503) {
      await sleep(1600 * (attempt + 1));
      continue;
    }
    if (!res.ok) return null;
    const txt = await res.text();
    if (/^You are making too many requests/i.test(txt)) {
      await sleep(1800 * (attempt + 1));
      continue;
    }
    try { return JSON.parse(txt); } catch { return null; }
  }
  return null;
}

async function fetchInfoByTitle(title) {
  const apiUrl = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', titles: title,
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1024',
  });
  const data = await fetchJsonRetry(apiUrl);
  const page = Object.values(data?.query?.pages || {})[0];
  return page?.imageinfo?.[0] ? { title: page.title, info: page.imageinfo[0] } : null;
}

async function searchCommonsPhoto(query, usedTitles = new Set()) {
  const apiUrl = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: query, gsrnamespace: '6', gsrlimit: '10',
    prop: 'imageinfo', iiprop: 'url|extmetadata|mime|size', iiurlwidth: '1024',
  });
  const data = await fetchJsonRetry(apiUrl);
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

  for (let i = 0; i < photos.length; i++) {
    const spec = photos[i];
    if (i > 0) await sleep(1200);
    try {
      let hit = spec.file ? await fetchInfoByTitle(spec.file) : null;
      if (!hit && spec.query) {
        if (spec.file) await sleep(900);
        hit = await searchCommonsPhoto(spec.query, used);
      }
      if (!hit && spec.query) {
        const shortQ = spec.query.split(/\s+/).slice(0, 2).join(' ');
        if (shortQ !== spec.query) { await sleep(900); hit = await searchCommonsPhoto(shortQ, used); }
      }
      if (!hit) throw new Error('no matching open-license photo');
      const lic = hit.info?.extmetadata?.LicenseShortName?.value || '';
      if (!isAllowedLicense(lic)) throw new Error(`disallowed license: ${lic}`);
      used.add(hit.title);
      const imgRes = await fetch(hit.info.thumburl || hit.info.url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(25000) });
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
