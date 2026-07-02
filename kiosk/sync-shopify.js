#!/usr/bin/env node
/*
 * Refreshes the dress catalog embedded in kiosk/index.html from live Shopify
 * inventory (Admin API, read-only). Run this on a schedule (e.g. a nightly
 * cron job) on a machine you trust with your Admin API token — never on the
 * kiosk itself, since the kiosk is an unattended public touchscreen and
 * should not hold store credentials.
 *
 * Usage:
 *   SHOPIFY_STORE_DOMAIN=your-store.myshopify.com \
 *   SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_xxxxx \
 *   node kiosk/sync-shopify.js
 *
 * Requires a custom app (Settings > Apps > Develop apps) with the
 * `read_products` Admin API scope. Only reads data — makes no changes to
 * the store.
 */

const fs = require("fs");
const path = require("path");

const STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN;
const ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN;
const API_VERSION = process.env.SHOPIFY_API_VERSION || "2024-10";
const PRODUCT_TYPE = process.env.SHOPIFY_PRODUCT_TYPE || "Dress";
const INDEX_HTML = path.join(__dirname, "index.html");

if (!STORE_DOMAIN || !ACCESS_TOKEN) {
  console.error(
    "Set SHOPIFY_STORE_DOMAIN and SHOPIFY_ADMIN_ACCESS_TOKEN environment variables before running this script."
  );
  process.exit(1);
}

// Which Shopify collections (by handle) become kiosk category tabs, and the
// label shown for each. Adjust this to match your store's own collections.
const CATEGORY_MAP = {
  "new-arrivals": "New Arrivals",
  "maxi-dress": "Maxi",
  "floral": "Floral",
  "printed-dresses": "Printed",
  "plain-dresses": "Plain",
  "satin-dresses": "Satin",
  "slip-dress": "Bodycon",
  "everyday": "Essentials",
  "royalty": "Royalty",
  "clearance": "Clearance",
};
const CATEGORY_ORDER = Object.values(CATEGORY_MAP).filter(
  (v, i, arr) => arr.indexOf(v) === i
);

const FABRIC_KEYWORDS = [
  "Linen", "Satin", "Chiffon", "Jersey", "Modal", "Crinkle",
  "Cotton", "Velvet", "Silk", "Georgette", "Textured",
];

const COLOR_MAP = [
  ["Ash Grey", "#9b9691"], ["Sapphire Grey", "#5c6b7a"], ["Carbon Grey", "#4a4a4a"],
  ["Dove Grey", "#a8a29b"], ["Steel Blue", "#5b7c99"], ["Blue Mist", "#a9c2d3"],
  ["Dark Coffee", "#4a352a"], ["Dark Brown", "#4a3527"], ["Dark Olive", "#4f5a3a"],
  ["Deep Teal", "#1f4f4a"], ["Mint Green", "#a8d5ba"], ["Grey", "#6d6a66"],
  ["Gray", "#6d6a66"], ["Navy", "#26344c"], ["Coffee", "#5c4433"], ["Olive", "#5f6b3f"],
  ["Teal", "#2a6b63"], ["Rosewood", "#7a3b42"], ["Lavender", "#b9a3cf"], ["Lilac", "#c3aed6"],
  ["Hazlewood", "#8a7256"], ["Mauve", "#9c6b7a"], ["Berry", "#7d2f4d"], ["Maroon", "#5c1f2c"],
  ["Peach", "#e6b199"], ["Beige", "#d8c3a3"], ["Taupe", "#a68f7c"], ["Cream", "#e8dfc9"],
  ["Ivory", "#ede6da"], ["Azure", "#3f7bb0"], ["Oatt", "#c9bda3"], ["Oat", "#c9bda3"],
  ["Black", "#221f1d"], ["White", "#e9e4dc"], ["Sand", "#c9b28a"],
];

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "S-52", "M-54", "L-56", "XL-58", "XXL-60"];
function sizeSortIndex(s) {
  const i = SIZE_ORDER.indexOf(s);
  return i === -1 ? 99 : i;
}

function findColor(title) {
  for (const [name, hex] of COLOR_MAP) {
    if (new RegExp("\\b" + name + "\\b", "i").test(title)) return { name, hex };
  }
  return { name: null, hex: "#6b5b52" };
}

function findFabric(title, tags) {
  const hay = title + " " + tags.join(" ");
  for (const kw of FABRIC_KEYWORDS) {
    if (new RegExp("\\b" + kw + "\\b", "i").test(hay)) return kw;
  }
  return null;
}

function guessSilhouette(title, tags) {
  const hay = (title + " " + tags.join(" ")).toLowerCase();
  if (hay.includes("bodycon") || hay.includes("mini")) return "mini";
  if (hay.includes("gown") || hay.includes("maxi")) return "maxi";
  return "midi";
}

function guessPattern(title, tags) {
  const hay = (title + " " + tags.join(" ")).toLowerCase();
  if (hay.includes("floral") || hay.includes("printed")) return "dot";
  if (hay.includes("stripe")) return "stripe";
  return "solid";
}

async function shopifyGraphQL(query, variables) {
  const res = await fetch(`https://${STORE_DOMAIN}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": ACCESS_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`Shopify API error ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error("Shopify GraphQL error: " + JSON.stringify(json.errors));
  }
  return json.data;
}

const CATALOG_QUERY = `
  query DressCatalog($cursor: String, $query: String!) {
    products(first: 50, after: $cursor, query: $query, sortKey: TITLE) {
      edges {
        node {
          id
          title
          description
          priceRangeV2 {
            minVariantPrice { amount }
            maxVariantPrice { amount }
          }
          images(first: 6) { edges { node { url } } }
          tags
          collections(first: 10) { edges { node { title handle } } }
          variants(first: 25) {
            edges {
              node {
                title
                inventoryQuantity
                selectedOptions { name value }
              }
            }
          }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

async function fetchAllDressProducts() {
  const nodes = [];
  let cursor = null;
  const query = `product_type:${PRODUCT_TYPE} AND status:active`;
  for (;;) {
    const data = await shopifyGraphQL(CATALOG_QUERY, { cursor, query });
    for (const edge of data.products.edges) nodes.push(edge.node);
    if (!data.products.pageInfo.hasNextPage) break;
    cursor = data.products.pageInfo.endCursor;
  }
  return nodes;
}

function transform(nodes) {
  const products = nodes.map((n) => {
    const numericId = n.id.split("/").pop();
    const description = (n.description || "").replace(/\s+/g, " ").trim();
    const images = n.images.edges.map((e) => e.node.url);
    const priceMin = parseFloat(n.priceRangeV2.minVariantPrice.amount);
    const priceMax = parseFloat(n.priceRangeV2.maxVariantPrice.amount);
    const tags = n.tags;
    const collHandles = n.collections.edges.map((e) => e.node.handle);
    const categories = [...new Set(collHandles.filter((h) => CATEGORY_MAP[h]).map((h) => CATEGORY_MAP[h]))]
      .sort((a, b) => CATEGORY_ORDER.indexOf(a) - CATEGORY_ORDER.indexOf(b));

    const seenSizes = new Set();
    const sizes = [];
    for (const e of n.variants.edges) {
      const v = e.node;
      const sizeOpt = v.selectedOptions.find((o) => o.name === "Size");
      const size = sizeOpt ? sizeOpt.value : v.title;
      if (seenSizes.has(size)) continue;
      seenSizes.add(size);
      sizes.push({ size, inStock: typeof v.inventoryQuantity === "number" && v.inventoryQuantity > 0 });
    }
    sizes.sort((a, b) => sizeSortIndex(a.size) - sizeSortIndex(b.size));

    const { name: colorName, hex: colorHex } = findColor(n.title);
    const fabric = findFabric(n.title, tags);
    const prefix = n.title.includes(" - ") ? n.title.split(" - ")[0].trim() : null;

    return {
      id: numericId,
      title: n.title,
      _prefix: prefix,
      price: priceMin,
      priceMax: priceMax !== priceMin ? priceMax : null,
      description,
      images,
      categories,
      sizes,
      colorName,
      colorHex,
      fabric,
      silhouette: guessSilhouette(n.title, tags),
      pattern: guessPattern(n.title, tags),
    };
  });

  const groups = {};
  for (const p of products) {
    if (p._prefix) (groups[p._prefix] = groups[p._prefix] || []).push(p.id);
  }
  for (const p of products) {
    p.siblingIds = p._prefix && groups[p._prefix].length > 1
      ? groups[p._prefix].filter((id) => id !== p.id)
      : [];
    delete p._prefix;
  }

  const present = new Set();
  products.forEach((p) => p.categories.forEach((c) => present.add(c)));
  const categoryTabs = CATEGORY_ORDER.filter((c) => present.has(c));

  return { products, categoryTabs };
}

function spliceIntoHtml(catalog) {
  const html = fs.readFileSync(INDEX_HTML, "utf8");
  const startMarker = "/* KIOSK_DATA_START — regenerated by sync-shopify.js from live Shopify inventory. Do not hand-edit between these markers; run the sync script instead. */";
  const endMarker = "/* KIOSK_DATA_END */";
  const startIdx = html.indexOf(startMarker);
  const endIdx = html.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1) {
    throw new Error("Could not find KIOSK_DATA markers in " + INDEX_HTML);
  }
  const before = html.slice(0, startIdx + startMarker.length);
  const after = html.slice(endIdx);
  const newHtml = before + "\nvar CATALOG = " + JSON.stringify(catalog) + ";\n" + after;
  fs.writeFileSync(INDEX_HTML, newHtml, "utf8");
}

async function main() {
  console.log(`Fetching ${PRODUCT_TYPE} products from ${STORE_DOMAIN}...`);
  const nodes = await fetchAllDressProducts();
  console.log(`Fetched ${nodes.length} products.`);
  const catalog = transform(nodes);
  spliceIntoHtml(catalog);
  console.log(`Updated ${INDEX_HTML} with ${catalog.products.length} dresses across ${catalog.categoryTabs.length} categories.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
