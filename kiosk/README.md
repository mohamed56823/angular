# Amaranté — In-Store Dress Kiosk

A self-contained, touch-first kiosk for browsing your in-store dress
collection. It's a single HTML file with no build step, no server, and no
external network calls, so it's safe to run on kiosk hardware that has
spotty or no internet access.

## What it does

- **Browse** the full collection in a large-tile touch grid, filterable by
  category (Casual, Work, Evening, Wedding, Summer, Party).
- **Filter** by color, size, and price from a slide-out panel.
- **Tap a dress** to open a full-screen detail view: description, fabric,
  colorways, and a size-availability grid (in stock / sold out per size).
- **Tap an in-stock size** to prompt the customer to find a team member to
  bring that size to the fitting room. **Ask a stylist** does the same for
  the whole item. Both are simulated, front-end-only prompts — there's no
  backend paging your staff. Wire these into your actual POS/paging system
  if you want a real notification (see "Connecting real data" below).
- **Idle attract screen**: after 45 seconds without a touch, the kiosk shows
  a branded animated screen. Tapping it returns to the home grid with all
  filters cleared, ready for the next customer.

Garment art is drawn procedurally on `<canvas>` (colored silhouette +
pattern), not photography — there are no product photos to source or keep
in sync. Swap in real photos per the section below whenever you're ready.

## Running it

No build tools needed. Options:

- Open `index.html` directly in a browser.
- Or serve the folder with any static file server, e.g. `npx serve kiosk`.

### Deploying to a touch screen

Most retail kiosks run Chrome/Chromium in kiosk mode, which hides the
browser UI and locks the device to this one page:

```
chromium --kiosk --incognito "file:///path/to/kiosk/index.html"
```

On Windows, the equivalent is `chrome.exe --kiosk "file:///C:/path/to/index.html"`.
Pair this with your OS's kiosk/assigned-access mode (Windows Kiosk Mode,
macOS Guided Access, or a Chromebook in kiosk mode) so customers can't back
out to the desktop.

## Customizing

Everything content-related lives near the top of the `<script>` block in
`index.html`:

- `STORE` — store name, currency symbol, and how long (ms) the kiosk waits
  before showing the attract screen (`idleTimeoutMs`).
- `DRESSES` — the product catalog. Each entry has a name, category, price,
  fabric, description, silhouette (`mini`/`midi`/`maxi`/`fitflare`/`wrap`/`slip`),
  pattern (`solid`/`dot`/`stripe`), colorways, and per-size stock (`true`/`false`).
- `CATEGORIES` — the tabs shown in the top nav; must match the `category`
  values used in `DRESSES`.

The color palette and typography are defined as CSS variables at the top of
the `<style>` block (`--ink`, `--accent`, `--gold`, `--font-display`, etc.)
if you want to match your brand.

## Connecting real data

This ships with sample data so you can see the full experience immediately.
To go live with your actual inventory:

1. Replace the `DRESSES` array with your real catalog (or fetch it from your
   POS/inventory system's API at load time instead of hardcoding it).
2. If you want real product photography instead of the generated
   silhouettes, replace the `drawGarment()` canvas calls with an `<img>`
   pointing at your photo, keeping the same card/detail layout.
3. If you want size-request taps to actually notify staff, replace the
   `showToast(...)` calls in the size-button and stylist-button handlers
   with a call to whatever paging/POS system you use in-store.
