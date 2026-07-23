(function () {
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-btn");
  const resultsEl = document.getElementById("results");
  const mapEl = document.getElementById("map");

  const roomById = Object.fromEntries(STORE_LAYOUT.map((r) => [r.id, r]));

  const HINT_HTML =
    '<p class="hint">Start typing to see matching dresses and their exact shelf location, or click a room / shaded shelf on the map to browse what\'s stored there.</p>';

  function stockStatus(qty) {
    if (qty <= 0) return { key: "out-stock", label: "Out of stock" };
    if (qty <= 5) return { key: "low-stock", label: "Low stock" };
    return { key: "in-stock", label: "In stock" };
  }

  function locationLabel(item) {
    const room = roomById[item.room];
    const roomName = room ? room.name : item.room;
    const bin = item.bin ? `, Bin ${item.bin}` : "";
    return `${roomName} — Rack ${item.rack}, Shelf ${item.shelf}${bin}`;
  }

  function hexToRgba(hex, alpha) {
    const m = hex.replace("#", "");
    const r = parseInt(m.substring(0, 2), 16);
    const g = parseInt(m.substring(2, 4), 16);
    const b = parseInt(m.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function itemsInRoom(roomId) {
    return INVENTORY.filter((i) => i.room === roomId).sort((a, b) => a.rack - b.rack || a.shelf - b.shelf);
  }

  function itemsOnShelf(roomId, rack, shelf) {
    return INVENTORY.filter((i) => i.room === roomId && i.rack === rack && i.shelf === shelf);
  }

  function dressPhoto(color) {
    return `
      <span class="dress-photo" style="background:${hexToRgba(color, 0.16)}">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4.2" r="1.6"></circle>
          <path d="M9.5 6.5 L8 10 L9 10.6 L9 20 a1 1 0 0 0 1 1 h4 a1 1 0 0 0 1-1 v-9.4 L16 10 L14.5 6.5 Z"></path>
        </svg>
      </span>`;
  }

  // ---------- Build the store map once ----------
  const cellIndex = new Map(); // "room-rack-shelf" -> cell element

  function buildMap() {
    mapEl.innerHTML = "";
    cellIndex.clear();

    STORE_LAYOUT.forEach((room) => {
      const roomDiv = document.createElement("div");
      roomDiv.className = "room";
      roomDiv.dataset.room = room.id;
      roomDiv.style.setProperty("--room-color", room.color);

      const title = document.createElement("div");
      title.className = "room-name";
      title.innerHTML = `<span class="room-dot" style="background:${room.color}"></span>${escapeHtml(room.name)}`;
      title.title = "Click to browse everything stored in this room";
      title.addEventListener("click", () => browseRoom(room.id));
      roomDiv.appendChild(title);

      const grid = document.createElement("div");
      grid.className = "rack-grid";
      grid.style.gridTemplateColumns = `repeat(${room.racks}, minmax(0, 1fr))`;

      for (let r = 1; r <= room.racks; r++) {
        const col = document.createElement("div");
        col.className = "rack-col";

        const label = document.createElement("div");
        label.className = "rack-label";
        label.textContent = `Rack ${r}`;
        col.appendChild(label);

        for (let s = room.shelvesPerRack; s >= 1; s--) {
          const cell = document.createElement("div");
          cell.className = "shelf-cell";
          cell.dataset.room = room.id;
          cell.dataset.rack = String(r);
          cell.dataset.shelf = String(s);
          cell.textContent = `S${s}`;

          const occupants = itemsOnShelf(room.id, r, s);
          if (occupants.length > 0) {
            cell.classList.add("occupied");
            cell.style.background = hexToRgba(room.color, 0.14);
            cell.style.borderColor = hexToRgba(room.color, 0.4);
            cell.title = `${occupants.map((o) => o.name).join(", ")} — click to view`;
            cell.addEventListener("click", () => browseShelf(room.id, r, s));
          }

          col.appendChild(cell);
          cellIndex.set(`${room.id}-${r}-${s}`, cell);
        }

        grid.appendChild(col);
      }

      roomDiv.appendChild(grid);
      mapEl.appendChild(roomDiv);
    });
  }

  function clearHighlights() {
    mapEl.querySelectorAll(".shelf-cell.highlight").forEach((cell) => {
      cell.classList.remove("highlight");
      const tip = cell.querySelector(".shelf-tooltip");
      if (tip) tip.remove();
    });
    mapEl.querySelectorAll(".room.room-active").forEach((room) => room.classList.remove("room-active"));
  }

  function highlightCell(roomId, rack, shelf, label, { scroll = true } = {}) {
    clearHighlights();

    const cell = cellIndex.get(`${roomId}-${rack}-${shelf}`);
    if (!cell) return;

    cell.classList.add("highlight");
    const tip = document.createElement("div");
    tip.className = "shelf-tooltip";
    tip.textContent = label;
    cell.appendChild(tip);

    const roomDiv = mapEl.querySelector(`.room[data-room="${roomId}"]`);
    if (roomDiv) roomDiv.classList.add("room-active");

    if (scroll) cell.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function highlightItem(item, opts) {
    highlightCell(item.room, item.rack, item.shelf, item.name, opts);
  }

  // ---------- Result card rendering ----------
  function buildResultCard(item) {
    const status = stockStatus(item.qty);
    const room = roomById[item.room];
    const card = document.createElement("div");
    card.className = "result-card";
    card.tabIndex = 0;

    card.innerHTML = `
      <div class="result-top">
        ${dressPhoto(room ? room.color : "#a8395d")}
        <div class="result-top-text">
          <div class="result-name-row">
            <span class="result-name">${escapeHtml(item.name)}</span>
            <span class="result-sku">${item.sku ? escapeHtml(item.sku) : ""}</span>
          </div>
          <div class="result-location">📍 ${escapeHtml(locationLabel(item))}</div>
        </div>
      </div>
      <div class="result-meta">
        <span class="status-badge ${status.key}">${status.label} (${item.qty})</span>
        ${(item.colors || []).map((c) => `<span class="chip">${escapeHtml(c)}</span>`).join("")}
        ${(item.sizes || []).map((s) => `<span class="chip">${escapeHtml(s)}</span>`).join("")}
      </div>
    `;

    card.addEventListener("click", () => selectResult(card, item));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter") selectResult(card, item);
    });

    return card;
  }

  function selectResult(card, item, opts) {
    resultsEl.querySelectorAll(".result-card.active").forEach((c) => c.classList.remove("active"));
    card.classList.add("active");
    highlightItem(item, opts);
  }

  function renderResultsHeading(text) {
    const bar = document.createElement("div");
    bar.className = "results-heading";
    bar.innerHTML = `<span>${escapeHtml(text)}</span><button type="button" class="clear-link">✕ Clear</button>`;
    bar.querySelector(".clear-link").addEventListener("click", resetToHint);
    resultsEl.appendChild(bar);
  }

  function resetToHint() {
    searchInput.value = "";
    clearBtn.style.display = "none";
    resultsEl.innerHTML = HINT_HTML;
    clearHighlights();
  }

  // ---------- Search ----------
  function renderResults(query) {
    const q = query.trim().toLowerCase();
    clearBtn.style.display = q ? "block" : "none";

    if (!q) {
      resultsEl.innerHTML = HINT_HTML;
      clearHighlights();
      return;
    }

    const matches = INVENTORY.filter((item) => item.name.toLowerCase().includes(q));

    if (matches.length === 0) {
      resultsEl.innerHTML = '<p class="hint">No dresses found. Check the spelling or try a shorter name.</p>';
      clearHighlights();
      return;
    }

    resultsEl.innerHTML = "";
    matches.forEach((item, idx) => {
      const card = buildResultCard(item);
      resultsEl.appendChild(card);
      if (idx === 0) selectResult(card, item, { scroll: false });
    });
  }

  // ---------- Browse by room / shelf ----------
  function browseRoom(roomId) {
    searchInput.value = "";
    clearBtn.style.display = "none";

    const room = roomById[roomId];
    const items = itemsInRoom(roomId);

    clearHighlights();
    const roomDiv = mapEl.querySelector(`.room[data-room="${roomId}"]`);
    if (roomDiv) {
      roomDiv.classList.add("room-active");
      roomDiv.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    resultsEl.innerHTML = "";
    renderResultsHeading(`${room.name} — ${items.length} item${items.length === 1 ? "" : "s"}`);

    if (items.length === 0) {
      const p = document.createElement("p");
      p.className = "hint";
      p.textContent = "Nothing stored in this room yet.";
      resultsEl.appendChild(p);
      return;
    }

    items.forEach((item) => resultsEl.appendChild(buildResultCard(item)));
  }

  function browseShelf(roomId, rack, shelf) {
    searchInput.value = "";
    clearBtn.style.display = "none";

    const room = roomById[roomId];
    const items = itemsOnShelf(roomId, rack, shelf);

    resultsEl.innerHTML = "";
    renderResultsHeading(`${room.name} — Rack ${rack}, Shelf ${shelf}`);
    items.forEach((item) => resultsEl.appendChild(buildResultCard(item)));

    highlightCell(roomId, rack, shelf, items.map((i) => i.name).join(", "));
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));
  }

  searchInput.addEventListener("input", (e) => renderResults(e.target.value));
  clearBtn.addEventListener("click", () => {
    resetToHint();
    searchInput.focus();
  });

  buildMap();
})();
