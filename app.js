(function () {
  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("clear-btn");
  const resultsEl = document.getElementById("results");
  const mapEl = document.getElementById("map");

  const roomById = Object.fromEntries(STORE_LAYOUT.map((r) => [r.id, r]));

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

  // ---------- Build the store map once ----------
  function buildMap() {
    mapEl.innerHTML = "";
    STORE_LAYOUT.forEach((room) => {
      const roomDiv = document.createElement("div");
      roomDiv.className = "room";
      roomDiv.dataset.room = room.id;

      const title = document.createElement("div");
      title.className = "room-name";
      title.textContent = room.name;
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
          col.appendChild(cell);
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

  function highlightItem(item, { scroll = true } = {}) {
    clearHighlights();

    const cell = mapEl.querySelector(
      `.shelf-cell[data-room="${item.room}"][data-rack="${item.rack}"][data-shelf="${item.shelf}"]`
    );
    if (!cell) return;

    cell.classList.add("highlight");
    const tip = document.createElement("div");
    tip.className = "shelf-tooltip";
    tip.textContent = item.name;
    cell.appendChild(tip);

    const roomDiv = mapEl.querySelector(`.room[data-room="${item.room}"]`);
    if (roomDiv) roomDiv.classList.add("room-active");

    if (scroll) {
      cell.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  // ---------- Search & results ----------
  function renderResults(query) {
    const q = query.trim().toLowerCase();
    clearBtn.style.display = q ? "block" : "none";

    if (!q) {
      resultsEl.innerHTML = '<p class="hint">Start typing to see matching dresses and their exact shelf location.</p>';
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
      const status = stockStatus(item.qty);
      const card = document.createElement("div");
      card.className = "result-card";
      card.tabIndex = 0;

      card.innerHTML = `
        <div class="result-top">
          <span class="result-name">${escapeHtml(item.name)}</span>
          <span class="result-sku">${item.sku ? escapeHtml(item.sku) : ""}</span>
        </div>
        <div class="result-location">📍 ${escapeHtml(locationLabel(item))}</div>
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

      resultsEl.appendChild(card);

      if (idx === 0) selectResult(card, item, { scroll: false });
    });
  }

  function selectResult(card, item, opts) {
    resultsEl.querySelectorAll(".result-card.active").forEach((c) => c.classList.remove("active"));
    card.classList.add("active");
    highlightItem(item, opts);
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
    searchInput.value = "";
    renderResults("");
    searchInput.focus();
  });

  buildMap();
})();
