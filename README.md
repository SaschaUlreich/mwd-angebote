# M+W Angebotsseite (Test)

Statische Seite, die jede Nacht die Hero-Banner und die 5 günstigsten Angebote von mwdental.de spiegelt.

## Ablauf
1. GitHub Actions startet täglich um 03:00 UTC (oder per „Run workflow“).
2. `build.mjs` liest die Startseite (Hero-Slider, Desktop + Mobile) und `/angebote`.
3. Prüfungen: Banner gefunden, Angebote gefunden, jedes Angebot mit Name, Link, Bild und Preis, alle Bilder ladbar.
4. Bilder werden nach Inhalt benannt (Hash) und mit der Seite nach `dist/` geschrieben.
5. Deploy auf GitHub Pages. Jeder Deploy ersetzt die ganze Seite: alte Banner verschwinden automatisch.

Schlägt eine Prüfung fehl, bricht der Job ab, die alte Seite bleibt online und GitHub schickt eine Mail.

## Lokal
```
npm ci
npm test         # Parser- und Build-Tests mit echten HTML-Ausschnitten
npm run build    # holt live von mwdental.de, schreibt dist/
```

## Woran der Parser hängt
- Banner: erstes `.mgz-element-image_carousel` in einer `.mgz-element-row` mit `mgz-hidden-xs` (Desktop) bzw. nur auf xs sichtbar (Mobile). Bild aus `data-src`.
- Angebote: Magento-Standard `.product-item`, Preise aus `data-price-amount` (`finalPrice`, `oldPrice`).
