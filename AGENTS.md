# AGENTS.md — X-SUIT STORE

Static store for X-SUIT STORE (Arabic, RTL, Egyptian dialect). No build step, no framework,
no bundler. Every page is a standalone `.html` file at the repo root, served by Cloudflare Pages
from `main`. Deploy = merge to `main`; Pages rebuilds in 40s–13min.

Read this file before changing anything here.

## Rules

1. **Do not duplicate code.** If a helper, style or block already exists, use it. Search first
   (`rg "selector" assets/`), then edit the one owner.
2. **Check before creating a file.** New behaviour belongs in the existing layer if one fits:
   `assets/js/xsuit-p1.js`, `assets/js/xsuit-extra.js`, `assets/js/xsuit-apple.js`,
   `assets/css/xsuit-p1.css`, `assets/css/xsuit-apple.css`. Add a new file only when none does.
3. **Keep files under 300 lines.** `app.js` (2208) and `style.css` (1500) predate this rule;
   do not grow them. Add to a layer file instead, and split only with a before/after check.
4. **Everything in its place.** Page markup in the page's `.html`; shared style in
   `assets/css`; shared behaviour in `assets/js`; product data in `assets/js/data.js`.
   Never put CSS or JS inline in a page — the CSP blocks inline `<script>`.

## Verify before saying "done"

- `python3 -m http.server 8141` in the repo root, then open `http://127.0.0.1:8141/`.
- Check 390px wide and 1440px wide. No horizontal scroll, no cut text, no broken images,
  no wrong model numbers, no invented numbers.
- Deploy, then re-check the same two widths on `https://xsuitstore.pages.dev/` with a
  cache-busting query (`?cb=123`). Local success is not live success.
- A change that cannot be verified live gets reverted, not reported as shipped.

## Site rules that are not negotiable

- **CSP is `script-src 'self'`.** Every script is an external file under `assets/js/`.
  No inline handlers, no CDN.
- **Never invent numbers.** No delivery or exchange durations, no discounts, no reviews,
  no centimetre measurements, no prices that are not in `data.js`. If the owner has not
  supplied a fact, the UI stays hidden, not guessed.
- **Ownership line on every page:** `X-SUIT STORE is owned by Nady Ahmed`.
- **No product prices in anything that reaches social media.** Prices stay on site pages.
- **Light editorial theme only.** Off-white `#f7f6f2`, ink `#101010`, gold `#8a6a2b`.
  The old dark theme (`#08090b`) survives only in a few meta tags; do not build on it.
- **Contact and offer slots stay empty** in `assets/js/config.js` until the owner supplies
  them (WhatsApp number, phone, hours, delivery times, reviews, bundles, coupon). Empty = hidden.
- **Do not change published work without a before/after report** to the owner.

## File map

```
index.html                 home: hero + trust strip + 6 cards + CTA (kept short on purpose)
products.html              catalog with filters/search
product.html               main product page (3137); product-<code>.html are the other models
sizes.html                 size-by-weight table + finder
cart.html checkout.html    cart and cash-on-delivery checkout
faq.html about.html contact.html
privacy.html terms.html shipping-returns.html track.html thank-you.html 404.html
blog/                      four articles + index
assets/css/style.css       base theme + all page styles (large, legacy)
assets/css/xsuit-p1.css    P1/P2 layer: drawer, toast, skeleton, reveal, trust bar
assets/css/xsuit-apple.css accessibility + craft layer (contrast, focus, tap targets, type floor)
assets/js/app.js           store engine: render, cart, search, PDP, reveal (large, legacy)
assets/js/data.js          the only source of products, prices and copy
assets/js/config.js        owner data slots + loads the layer files on every page
assets/js/xsuit-p1.js      P1/P2 behaviour
assets/js/xsuit-extra.js   size note, landmark-into-address
assets/js/xsuit-apple.js   theme-color, skeleton settle
assets/js/size-finder.js track.js admin.js
assets/fonts/              Tajawal + Bodoni Moda (OFL, see OFL.txt)
```

## Loading layers

`assets/js/config.js` ends with a small loader that appends the layer `<link>`/`<script>` tags
to every page. A new layer file needs one line there, not 32 page edits. That is why
`style.css` and `app.js` stay untouched by new work.

## Known structure debt

- `app.js` 2208 lines and `style.css` 1500 lines are the two files that make this project hard
  to change. The safe split is by feature, one commit per feature, verified live between commits.
- The 12 `product-*.html` pages are generated from the same template with different data.
  Their shared inline `<style>` (14 lines) is identical in all of them. Extract it into
  `assets/css/product-page.css` the next time those pages are regenerated.
- Those pages also still carry the dark `theme-color` and a dark inline background, which
  flashes before the light theme loads. `xsuit-apple.js` corrects `theme-color` at runtime;
  the flash itself needs the per-page edit.
