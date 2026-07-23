// ---------------------------------------------------------------------------
// STORE LAYOUT & INVENTORY DATA
//
// This is the only file staff need to edit to keep the locator up to date.
//
// STORE_LAYOUT describes the physical rooms: how many racks (columns) and
// shelves per rack (rows) each room has, so the visual map can draw itself.
// "color" is just used to tint that room's shelves and photo swatches.
//
// INVENTORY is the list of dresses. Each item needs:
//   name   - what customers call it (searchable)
//   room   - must match an id in STORE_LAYOUT
//   rack   - rack number within that room
//   shelf  - shelf number within that rack
//   bin    - optional bin/basket letter on the shelf (leave '' if none)
//   colors, sizes - shown as chips in the result card
//   qty    - current stock count, drives the In Stock / Low / Out badge
//   sku    - optional internal code
// ---------------------------------------------------------------------------

const STORE_LAYOUT = [
  { id: "A", name: "Room A — Abayas & Kaftans", racks: 4, shelvesPerRack: 3, color: "#a8395d" },
  { id: "B", name: "Room B — Occasion & Bridal", racks: 3, shelvesPerRack: 4, color: "#b8905a" },
  { id: "C", name: "Storage Room C — Overstock", racks: 5, shelvesPerRack: 2, color: "#4c7a8a" },
];

const INVENTORY = [
  { name: "Yasmin Abaya", room: "A", rack: 2, shelf: 1, bin: "A", colors: ["Black", "Navy"], sizes: ["S", "M", "L", "XL"], qty: 12, sku: "AB-1042" },
  { name: "Layla Abaya", room: "A", rack: 1, shelf: 2, bin: "B", colors: ["Black"], sizes: ["S", "M", "L"], qty: 6, sku: "AB-1018" },
  { name: "Noor Embroidered Abaya", room: "A", rack: 3, shelf: 1, bin: "", colors: ["Black", "Charcoal"], sizes: ["M", "L", "XL"], qty: 0, sku: "AB-1077" },
  { name: "Zahra Open Abaya", room: "A", rack: 4, shelf: 3, bin: "C", colors: ["Black", "Beige"], sizes: ["S", "M", "L", "XL"], qty: 9, sku: "AB-1051" },
  { name: "Hala Butterfly Abaya", room: "A", rack: 2, shelf: 3, bin: "", colors: ["Black"], sizes: ["M", "L"], qty: 4, sku: "AB-1063" },
  { name: "Sara Everyday Abaya", room: "A", rack: 1, shelf: 1, bin: "A", colors: ["Black", "Grey", "Navy"], sizes: ["S", "M", "L", "XL", "XXL"], qty: 20, sku: "AB-1005" },
  { name: "Noor Kaftan", room: "A", rack: 3, shelf: 2, bin: "", colors: ["Emerald", "Gold"], sizes: ["M", "L"], qty: 3, sku: "KF-2011" },
  { name: "Reem Printed Kaftan", room: "A", rack: 4, shelf: 1, bin: "D", colors: ["Rose", "Teal"], sizes: ["S", "M", "L"], qty: 7, sku: "KF-2033" },

  { name: "Amira Occasion Gown", room: "B", rack: 1, shelf: 1, bin: "", colors: ["Burgundy", "Emerald"], sizes: ["S", "M", "L"], qty: 5, sku: "OC-3021" },
  { name: "Sahar Bridal Gown", room: "B", rack: 2, shelf: 3, bin: "", colors: ["Ivory"], sizes: ["M", "L"], qty: 2, sku: "BR-4002" },
  { name: "Rania Evening Dress", room: "B", rack: 3, shelf: 2, bin: "A", colors: ["Black", "Wine"], sizes: ["S", "M"], qty: 8, sku: "OC-3044" },
  { name: "Dalia Sequin Gown", room: "B", rack: 1, shelf: 4, bin: "", colors: ["Gold", "Silver"], sizes: ["S", "M", "L"], qty: 0, sku: "OC-3059" },
  { name: "Farida Bridal Cape Gown", room: "B", rack: 2, shelf: 1, bin: "", colors: ["Ivory", "Blush"], sizes: ["M", "L"], qty: 1, sku: "BR-4015" },
  { name: "Lamar Cocktail Dress", room: "B", rack: 3, shelf: 4, bin: "B", colors: ["Black", "Red"], sizes: ["S", "M", "L", "XL"], qty: 11, sku: "OC-3066" },

  { name: "Farah Abaya (Overstock)", room: "C", rack: 2, shelf: 1, bin: "", colors: ["Black"], sizes: ["S", "M", "L", "XL"], qty: 30, sku: "AB-1005-OS" },
  { name: "Yasmin Abaya (Overstock)", room: "C", rack: 1, shelf: 2, bin: "", colors: ["Black", "Navy"], sizes: ["M", "L"], qty: 15, sku: "AB-1042-OS" },
  { name: "Seasonal Kaftan Bundle", room: "C", rack: 4, shelf: 1, bin: "", colors: ["Assorted"], sizes: ["Assorted"], qty: 40, sku: "KF-BULK-01" },
];
