# Modern Abayati — In-Store Dress Kiosk

A self-contained, touch-first kiosk for browsing your in-store dress
collection. It's a single HTML file with no build step and no server, so
it's safe to run on kiosk hardware with spotty or no internet.

It's wired to your Shopify catalog: `kiosk/index.html` ships with a real
snapshot of every active `Dress`-type product from Modern Abayati (80
dresses at time of writing) — real names, prices, photos, sizes, and
inventory. Run `sync-shopify.js` whenever you want to refresh it.

## What it does

- **Browse** the full collection in a large-tile touch grid, filterable by
  category. Tabs are generated from your Shopify collections (currently:
  New Arrivals, Maxi, Floral, Printed, Plain, Satin, Bodycon, Essentials,
  Royalty, Clearance) — a tab only appears if it has at least one dress in
  it, so this adapts automatically as your merchandising changes.
- **Filter** by color, size, and price from a slide-out panel. Colors and
  sizes are pulled from what's actually in the catalog (including your
  numeric alt sizes like S‑52/M‑54).
- **Tap a dress** to open a full-screen detail view: real product photos
  (swipeable thumbnail gallery when a product has more than one), fabric,
  color, description, and a size-availability grid showing which sizes are
  actually in stock.
- **Other colorways**: dresses whose titles share a style name (e.g. "Amira
  Linen Maxi Dress - Black" / "- Ash Grey" / "- Dark Coffee") cross-link to
  each other, since each color is its own Shopify product rather than a
  variant.
- **Tap an in-stock size** to prompt the customer to find a team member to
  bring that size to the fitting room. **Ask a stylist** does the same for
  the whole item. Both are simulated, on-screen prompts — there's no backend
  paging your staff. See "Notifying staff" below if you want that to be
  real.
- **Idle attract screen**: after 45 seconds without a touch, the kiosk shows
  a branded animated screen. Tapping it returns to the home grid with all
  filters cleared, ready for the next customer.
- **Photo fallback**: if a product has no photo, or a photo fails to load
  (no network, or you're just previewing this in a sandboxed environment
  that blocks external images), the kiosk falls back to a procedurally
  drawn garment silhouette in that product's color — never a broken image.

## A note on stock

Right now, only 17 of the 80 dresses show any in-stock size — the rest read
0 or negative on-hand inventory in Shopify. That's pulled directly from
`inventoryQuantity`, so if that doesn't match what's actually on your floor
(e.g. you oversell online, or don't track in-store inventory in Shopify),
you'll want to true that up before customers rely on this kiosk, or adjust
`sync-shopify.js` to treat stock differently for your setup.

## Running it

No build tools needed:

- Open `index.html` directly in a browser, or
- serve the folder with any static file server, e.g. `npx serve kiosk`.

### Deploying to a touch screen

Most retail kiosks run Chrome/Chromium in kiosk mode, which hides the
browser UI and locks the device to this one page:

```
chromium --kiosk --incognito "file:///path/to/kiosk/index.html"
```

On Windows: `chrome.exe --kiosk "file:///C:/path/to/index.html"`. Pair this
with your OS's kiosk/assigned-access mode (Windows Kiosk Mode, macOS Guided
Access, or a Chromebook in kiosk mode) so customers can't back out to the
desktop.

## Keeping it in sync with Shopify

`kiosk/sync-shopify.js` is a small Node script that re-pulls your live
catalog and rewrites the data embedded in `index.html`, leaving everything
else (styling, interactions) untouched.

```
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com \
SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx \
node kiosk/sync-shopify.js
```

You'll need a custom app (Shopify admin → Settings → Apps and sales
channels → Develop apps) with the **read_products** Admin API scope. The
script only reads data — it never writes anything back to your store.

**Why a sync script instead of the kiosk fetching live data itself:** the
kiosk is a single static HTML file on purpose, so it keeps working even if
the in-store connection drops mid-shift. A live fetch would also mean
putting a Shopify API token in a public, unattended browser tab — not
something you want on a touchscreen anyone can walk up to. Re-running the
sync script (by hand, or on a schedule — see below) keeps the data fresh
without either tradeoff.

**Running it on a schedule.** On a machine you trust (not the kiosk itself),
add a nightly cron job, then redeploy the refreshed `index.html` to the
kiosk however you normally push updates to it:

```
# crontab -e
0 3 * * * SHOPIFY_STORE_DOMAIN=your-store.myshopify.com SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_xxx node /path/to/kiosk/sync-shopify.js
```

### Customizing what counts as a dress, or a category

Both are configured near the top of `sync-shopify.js`:

- `PRODUCT_TYPE` (env var `SHOPIFY_PRODUCT_TYPE`, default `Dress`) — which
  Shopify product type gets pulled in.
- `CATEGORY_MAP` — which collection handles become category tabs, and what
  label each shows. Add or remove entries to match your own collections.

The color/fabric detection (`COLOR_MAP`, `FABRIC_KEYWORDS`) is a best-effort
read of each product's title and tags, since Shopify doesn't have a
dedicated "color" field for products styled the way yours are (each color
is a separate product, e.g. "... - Lavender"). Extend those lists as new
colors/fabrics show up in your catalog.

## Notifying staff for real

Today, tapping a size or "Ask a stylist" just shows an on-screen toast. To
make that a real page to your team, replace the `showToast(...)` calls in
the size-button and stylist-button handlers (inside the `renderDetail`
function in `index.html`) with a call to whatever paging/POS system you use
in-store.

## Customizing the look

The color palette and typography are CSS variables at the top of the
`<style>` block (`--ink`, `--accent`, `--gold`, `--font-display`, etc.) if
you want to adjust the brand styling. `STORE.idleTimeoutMs` (in the
`<script>` block) controls how long the kiosk waits before showing the
attract screen.
