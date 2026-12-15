// Liest Banner und Angebote aus dem Server-HTML von mwdental.de.
// Keine festen IDs: Die Klassen kommen vom Magezon-Page-Builder bzw. vom Magento-Standard-Template.
import * as cheerio from 'cheerio';

export const BASE = 'https://www.mwdental.de/';

// Links auf unsere Seite umetikettieren, damit M+W die Klicks in der Analyse zuordnen kann.
export function tagLink(href) {
  const url = new URL(href, BASE);
  url.searchParams.set('utm_source', 'angebotsseite');
  url.searchParams.set('utm_medium', 'preview');
  return url.href;
}

function imgSrc($img) {
  const s = $img.attr('data-src') || $img.attr('src') || '';
  if (!s || s.startsWith('data:')) return null;
  return new URL(s, BASE).href;
}

function bannerAlt($a, href) {
  const own = ($a.find('img').attr('alt') || $a.attr('title') || '').trim();
  if (own) return own;
  const slug = new URL(href, BASE).pathname.replace(/^\/|\.html$/g, '') || 'Aktion';
  return `Aktion bei M+W Dental: ${slug}`;
}

function carouselItems($, $carousel) {
  const seen = new Set();
  const items = [];
  $carousel.find('a.mgz-carousel-custom_link').each((_, a) => {
    const $a = $(a);
    const src = imgSrc($a.find('img').first());
    if (!src || seen.has(src)) return;
    seen.add(src);
    const rawHref = $a.attr('href') || '/';
    items.push({ src, href: tagLink(rawHref), alt: bannerAlt($a, rawHref) });
  });
  return items;
}

// Hero-Slider: erstes Bild-Karussell der Startseite, je eine Zeile für Desktop und für Mobile.
export function parseBanners(html) {
  const $ = cheerio.load(html);
  const rows = $('.mgz-element-row').filter((_, r) => $(r).find('.mgz-element-image_carousel').length > 0);
  const cls = (r) => ($(r).attr('class') || '').split(/\s+/);
  const desktopRow = rows.filter((_, r) => cls(r).includes('mgz-hidden-xs')).first();
  const mobileRow = rows.filter((_, r) => {
    const c = cls(r);
    return c.includes('mgz-hidden-xl') && c.includes('mgz-hidden-sm') && !c.includes('mgz-hidden-xs');
  }).first();
  const desktop = desktopRow.length ? carouselItems($, desktopRow.find('.mgz-element-image_carousel').first()) : [];
  const mobile = mobileRow.length ? carouselItems($, mobileRow.find('.mgz-element-image_carousel').first()) : [];
  return { desktop, mobile };
}

// Angebotsliste: Magento-Standard (.product-item, data-price-amount).
export function parseOffers(html) {
  const $ = cheerio.load(html);
  const offers = [];
  $('.product-item').each((_, el) => {
    const $el = $(el);
    const $link = $el.find('a.product-item-link').first();
    const final = $el.find('[data-price-type="finalPrice"]').first();
    const old = $el.find('[data-price-type="oldPrice"]').first();
    const oldHidden = old.closest('.old-price').hasClass('no-display');
    const label = $el.find('.normal-price .price-label, .special-price .price-label').first().text().trim();
    offers.push({
      name: $link.text().trim(),
      href: $link.attr('href') ? tagLink($link.attr('href')) : null,
      manufacturer: $el.find('.product-item-manufacturer').first().text().trim() || null,
      img: imgSrc($el.find('img.product-image-photo').first()),
      imgAlt: $link.text().trim(),
      price: final.length ? Number(final.attr('data-price-amount')) : null,
      // Normalpreis nur zeigen, wenn der Shop ihn auch zeigt
      oldPrice: old.length && !oldHidden ? Number(old.attr('data-price-amount')) : null,
      isFrom: /^ab$/i.test(label),
      label: label || null,
    });
  });
  return offers;
}

export function cheapest(offers, n) {
  return [...offers].sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, 'de')).slice(0, n);
}
