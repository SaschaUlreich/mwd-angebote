// Baut die statische HTML-Seite aus den geprüften Daten.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const eur = (n) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

function carousel(id, banners, cls) {
  if (!banners.length) return '';
  const slides = banners.map((b, i) => `
      <a class="slide" href="${esc(b.href)}" aria-label="Banner ${i + 1} von ${banners.length}">
        <img src="${esc(b.file)}" alt="${esc(b.alt)}" width="${b.width}" height="${b.height}" ${i ? 'loading="lazy"' : ''}>
      </a>`).join('');
  const dots = banners.length > 1 ? `
    <div class="dots" role="tablist">${banners.map((_, i) => `<button type="button" aria-label="Banner ${i + 1}" data-i="${i}"></button>`).join('')}</div>` : '';
  return `
  <section class="hero ${cls}" id="${id}" aria-roledescription="carousel">
    <div class="track">${slides}
    </div>${dots}
  </section>`;
}

function card(o) {
  const old = o.oldPrice && o.oldPrice > o.price ? `<s class="old">${eur(o.oldPrice)}</s>` : '';
  return `
    <li class="card">
      <a href="${esc(o.href)}">
        <div class="thumb"><img src="${esc(o.file)}" alt="${esc(o.imgAlt)}" loading="lazy"></div>
        <div class="info">
          ${o.manufacturer ? `<span class="brand">${esc(o.manufacturer)}</span>` : ''}
          <span class="name">${esc(o.name)}</span>
          <span class="price">${o.isFrom ? '<small>ab</small> ' : ''}${eur(o.price)} ${old}</span>
        </div>
        <span class="cta">Zum Shop</span>
      </a>
    </li>`;
}

export function renderPage({ banners, offers, fetchedAt, totalOffers }) {
  const stand = new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Vienna' }).format(fetchedAt);
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Angebote – M+W Dental (Testseite)</title>
<style>
  :root { --ink:#1d1d1b; --muted:#6b6b68; --line:#dcdcd8; --bg:#fafaf8; --accent:#e5671e; --r:12px; --stroke:1px; }
  * { box-sizing:border-box; margin:0; }
  body { font:16px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color:var(--ink); background:var(--bg); }
  .wrap { max-width:1200px; margin:0 auto; padding:32px 20px 48px; }
  header { display:flex; justify-content:space-between; align-items:baseline; gap:16px; margin-bottom:20px; }
  h1 { font-size:28px; letter-spacing:-.01em; }
  h2 { font-size:20px; margin:40px 0 16px; }
  .meta { color:var(--muted); font-size:14px; }

  .hero { position:relative; border-radius:var(--r); overflow:hidden; border:var(--stroke) solid var(--line); background:#fff; }
  .track { display:flex; overflow-x:auto; scroll-snap-type:x mandatory; scrollbar-width:none; scroll-behavior:smooth; }
  .track::-webkit-scrollbar { display:none; }
  .slide { flex:0 0 100%; scroll-snap-align:start; display:block; }
  .slide img { display:block; width:100%; height:auto; }
  .dots { position:absolute; left:0; right:0; bottom:12px; display:flex; justify-content:center; gap:8px; }
  .dots button { width:10px; height:10px; border-radius:50%; border:var(--stroke) solid #fff; background:rgba(0,0,0,.35); padding:0; cursor:pointer; }
  .dots button[aria-selected="true"] { background:#fff; }
  .hero-mobile { display:none; }
  @media (max-width: 767px) { .hero-desktop { display:none; } .hero-mobile { display:block; } }

  .grid { list-style:none; padding:0; display:grid; grid-template-columns:repeat(5, 1fr); gap:16px; }
  @media (max-width: 1000px) { .grid { grid-template-columns:repeat(3, 1fr); } }
  @media (max-width: 640px) { .grid { grid-template-columns:repeat(2, 1fr); } }
  .card a { display:flex; flex-direction:column; height:100%; background:#fff; border:var(--stroke) solid var(--line); border-radius:var(--r); overflow:hidden; color:inherit; text-decoration:none; transition:border-color .15s; }
  .card a:hover { border-color:var(--ink); }
  .thumb { aspect-ratio:1; display:grid; place-items:center; padding:16px; border-bottom:var(--stroke) solid var(--line); }
  .thumb img { max-width:100%; max-height:100%; object-fit:contain; }
  .info { display:flex; flex-direction:column; gap:4px; padding:14px 14px 8px; flex:1; }
  .brand { font-size:12px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .name { font-weight:600; font-size:15px; }
  .price { margin-top:auto; padding-top:8px; font-size:20px; font-weight:700; color:var(--accent); }
  .price small { font-size:13px; font-weight:600; }
  .old { font-size:13px; font-weight:400; color:var(--muted); margin-left:6px; }
  .cta { margin:8px 14px 14px; padding:9px 12px; text-align:center; font-size:14px; font-weight:600; border:var(--stroke) solid var(--ink); border-radius:8px; }
  .card a:hover .cta { background:var(--ink); color:#fff; }
  footer { margin-top:40px; padding-top:16px; border-top:var(--stroke) solid var(--line); color:var(--muted); font-size:13px; }
  footer a { color:inherit; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Angebote</h1>
    <span class="meta">Stand: ${esc(stand)}</span>
  </header>
${carousel('hero-d', banners.desktop, 'hero-desktop')}
${carousel('hero-m', banners.mobile.length ? banners.mobile : banners.desktop, 'hero-mobile')}

  <h2>Die ${offers.length} günstigsten Angebote</h2>
  <ul class="grid">${offers.map(card).join('')}
  </ul>

  <footer>
    Preise laut <a href="https://www.mwdental.de/angebote">mwdental.de/angebote</a> (${totalOffers} Angebote insgesamt), Stand ${esc(stand)}. „ab“ = günstigste Variante. Maßgeblich ist der Preis im Shop.<br>
    Testseite, wird täglich automatisch aktualisiert.
  </footer>
</div>
<script>
  // Banner-Karussell: Punkte und Autoplay (8 s wie im Shop). Pausiert bei Hover und wenn der Tab nicht sichtbar ist.
  document.querySelectorAll('.hero').forEach((hero) => {
    const track = hero.querySelector('.track');
    const dots = [...hero.querySelectorAll('.dots button')];
    if (dots.length < 2) return;
    const n = dots.length;
    const current = () => Math.round(track.scrollLeft / track.clientWidth);
    const go = (i) => track.scrollTo({ left: ((i + n) % n) * track.clientWidth });
    const mark = () => dots.forEach((d, i) => d.setAttribute('aria-selected', String(i === current())));
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    let hover = false;
    hero.addEventListener('mouseenter', () => (hover = true));
    hero.addEventListener('mouseleave', () => (hover = false));
    setInterval(() => { if (!hover && !document.hidden && hero.offsetParent) go(current() + 1); }, 8000);
    mark();
  });
</script>
</body>
</html>
`;
}
