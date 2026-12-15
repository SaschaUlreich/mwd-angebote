// Nächtlicher Build: Banner + Angebote von mwdental.de holen, prüfen, Bilder speichern, Seite nach dist/ schreiben.
// Jeder Fehler beendet den Prozess mit Code 1 → GitHub-Workflow schlägt fehl → nichts wird deployt, Mail kommt.
import { createHash } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { imageSize } from 'image-size';
import { BASE, parseBanners, parseOffers, cheapest } from './lib/parse.mjs';
import { renderPage } from './lib/render.mjs';

const outDir = () => process.env.OUT_DIR || 'dist';
const OFFER_COUNT = 5;
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; MWD-Angebotsseite/1.0; +https://github.com)',
  'Accept-Language': 'de-DE,de;q=0.9',
};

class CheckError extends Error {}
const check = (cond, msg) => { if (!cond) throw new CheckError(msg); };

async function get(url, { tries = 2 } = {}) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} für ${url}`);
      return res;
    } catch (e) {
      last = e;
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new CheckError(`Shop nicht erreichbar: ${last.message}`);
}

export const live = {
  text: async (path) => (await get(new URL(path, BASE).href)).text(),
  binary: async (url) => {
    const res = await get(url);
    const type = res.headers.get('content-type') || '';
    check(type.startsWith('image/'), `Kein Bild (${type || 'ohne Content-Type'}): ${url}`);
    return Buffer.from(await res.arrayBuffer());
  },
};

// Bild laden und nach Inhalt benennen: neues Bild = neuer Name, auch wenn M+W den Dateinamen nicht ändert.
async function saveImage(source, url) {
  const OUT = outDir();
  const buf = await source.binary(url);
  const { width, height, type } = imageSize(buf);
  const name = `img/${createHash('sha256').update(buf).digest('hex').slice(0, 16)}.${type === 'jpg' ? 'jpg' : type}`;
  await writeFile(`${OUT}/${name}`, buf);
  return { file: name, width, height };
}

export async function build(source = live, now = new Date()) {
  const OUT = outDir();
  // 1. Auslesen
  const [homeHtml, offersHtml] = await Promise.all([source.text('/'), source.text('/angebote')]);
  const banners = parseBanners(homeHtml);
  const allOffers = parseOffers(offersHtml);

  // 2. Prüfen
  check(banners.desktop.length > 0, 'Keine Banner im Hero-Slider gefunden (Startseite umgebaut?)');
  check(allOffers.length > 0, 'Keine Angebote auf /angebote gefunden (Seite umgebaut?)');
  const usable = allOffers.filter((o) => o.name && o.href && o.img && Number.isFinite(o.price) && o.price > 0);
  check(usable.length === allOffers.length,
    `${allOffers.length - usable.length} Angebot(e) ohne Name, Link, Bild oder Preis – Template geändert?`);
  const offers = cheapest(usable, OFFER_COUNT);

  // 3. Bilder laden (alles oder nichts)
  await rm(OUT, { recursive: true, force: true });
  await mkdir(`${OUT}/img`, { recursive: true });
  const withFile = async (list, key) => Promise.all(list.map(async (x) => ({ ...x, ...(await saveImage(source, x[key])) })));
  const result = {
    banners: { desktop: await withFile(banners.desktop, 'src'), mobile: await withFile(banners.mobile, 'src') },
    offers: await withFile(offers, 'img'),
    totalOffers: allOffers.length,
    fetchedAt: now,
  };

  // 4. Seite + Rohdaten schreiben
  await writeFile(`${OUT}/index.html`, renderPage(result));
  await writeFile(`${OUT}/data.json`, JSON.stringify(result, null, 2));
  await writeFile(`${OUT}/.nojekyll`, '');
  await writeFile(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const r = await build();
    console.log(`OK: ${r.banners.desktop.length} Desktop-Banner, ${r.banners.mobile.length} Mobile-Banner, ` +
      `${r.offers.length} von ${r.totalOffers} Angeboten`);
    for (const b of r.banners.desktop) console.log(`  Banner: ${b.src}`);
    for (const o of r.offers) console.log(`  ${o.isFrom ? 'ab ' : ''}${o.price.toFixed(2)} € – ${o.name}`);
  } catch (e) {
    console.error(`::error::${e instanceof CheckError ? 'Prüfung fehlgeschlagen' : 'Build-Fehler'}: ${e.message}`);
    process.exit(1);
  }
}
