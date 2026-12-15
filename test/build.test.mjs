import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseBanners, parseOffers, cheapest } from '../lib/parse.mjs';
import { build } from '../build.mjs';

const fx = (f) => readFile(new URL(`./fixtures/${f}`, import.meta.url));
const home = (await fx('home.html')).toString();
const angebote = (await fx('angebote.html')).toString();

test('Banner: Desktop- und Mobile-Set aus dem Hero-Slider', () => {
  const b = parseBanners(home);
  assert.equal(b.desktop.length, 2);
  assert.equal(b.mobile.length, 3);
  assert.match(b.desktop[0].src, /^https:\/\/www\.mwdental\.de\/media\/wysiwyg\/Rabatte\/.*1250x416_33\.png$/);
  assert.match(b.desktop[0].href, /^https:\/\/www\.mwdental\.de\/rabatt33\?.*utm_source=angebotsseite/);
  assert.match(b.desktop[0].href, /utm_campaign=202612_rabatt33/);
  assert.equal(b.mobile[1].alt, 'Highlights & Bestdeals Kataloge 04/2026'); // title als Alt-Ersatz
  assert.equal(b.desktop[0].alt, 'Aktion bei M+W Dental: rabatt33');       // Fallback
});

test('Angebote: Preise, ab-Kennzeichnung, versteckter Normalpreis', () => {
  const o = parseOffers(angebote);
  assert.equal(o.length, 12);
  const top = cheapest(o, 5);
  assert.deepEqual(top.map((x) => x.price), [24.2, 27.8, 45.3, 53.4, 63.5]);
  assert.equal(top[0].name, 'M+W Select Permaplast LH Viscous Flow');
  assert.equal(top[0].isFrom, true);
  const clinpro = o.find((x) => x.name.startsWith('Clinpro™ Glycine'));
  assert.equal(clinpro.isFrom, false);
  assert.equal(o[1].oldPrice, null); // no-display → nicht zeigen
  assert.equal(o[0].oldPrice, 72.5);
});

const fakeSource = (overrides = {}) => ({
  text: async (p) => (p === '/' ? home : angebote),
  binary: async (url) => fx(url.includes('1250x416') ? 'img/banner_wide.png' : url.includes('416x416') ? 'img/banner_sq.png' : 'img/product.jpg'),
  ...overrides,
});

test('Build: schreibt Seite und Bilder', async () => {
  process.env.OUT_DIR = 'test-out';
  const r = await build(fakeSource(), new Date('2026-12-15T03:00:00Z'));
  assert.equal(r.offers.length, 5);
  const html = (await readFile('test-out/index.html')).toString();
  assert.match(html, /Die 5 günstigsten Angebote/);
  assert.match(html, /noindex/);
  assert.match(r.banners.desktop[0].file, /^img\/[0-9a-f]{16}\.png$/);
});

test('Build: bricht ab, wenn keine Banner gefunden werden', async () => {
  const src = fakeSource({ text: async (p) => (p === '/' ? '<html></html>' : angebote) });
  await assert.rejects(build(src), /Keine Banner/);
});

test('Build: bricht ab, wenn ein Angebot keinen Preis hat', async () => {
  const broken = angebote.replace('data-price-amount="24.2"', '');
  const src = fakeSource({ text: async (p) => (p === '/' ? home : broken) });
  await assert.rejects(build(src), /ohne Name, Link, Bild oder Preis/);
});
