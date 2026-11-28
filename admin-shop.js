(function () {
  window.addEventListener("load", () => {
    const tabsRow = document.querySelector(".tabs-row");
    const lastPanel = document.getElementById("panelImages");
    if (!tabsRow || !lastPanel) return;

    const tabBtn = document.createElement("button");
    tabBtn.className = "tab-btn";
    tabBtn.id = "admTabShop";
    tabBtn.textContent = "🛒 Магазин";
    tabsRow.appendChild(tabBtn);

    const panel = document.createElement("div");
    panel.className = "admin-panel";
    panel.id = "panelShop";
    panel.innerHTML = `
      <h2 style="margin-top:0;color:#5a1807;">🛒 Управление Магазином и Подарками</h2>
      <div class="item-card" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <b>Новая категория:</b>
        <input class="content-field" id="shopNewCatName" placeholder="Название категории" style="max-width:260px;">
        <button class="action-btn gold" id="shopAddCatBtn">+ Создать категорию</button>
      </div>
      <div class="item-card" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <b>Новый товар:</b>
        <select class="content-field" id="shopItemCatSel" style="max-width:190px;"></select>
        <input class="content-field" id="shopItemName" placeholder="Название товара" style="max-width:200px;">
        <input class="content-field" id="shopItemPrice" type="number" min="1" value="20" style="max-width:90px;">
        <input type="file" id="shopItemFile" accept="image/*">
        <button class="action-btn" id="shopAddItemBtn">+ Добавить товар</button>
      </div>
      <div id="adminShopList"></div>
    `;
    lastPanel.insertAdjacentElement("afterend", panel);

    tabBtn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
      tabBtn.classList.add("active");
      panel.classList.add("active");
      loadAdminShop();
    };

    function compressImage(file) {
      return new Promise((resolve) => {
        if (!file) return resolve("");
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement("canvas");
            const max = 240;
            const scale = Math.min(1, max / Math.max(img.width, img.height));
            c.width = img.width * scale;
            c.height = img.height * scale;
            c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL("image/webp", 0.8));
          };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    }

    async function loadAdminShop() {
      const r = await fetch("/api/shop?action=catalog", { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      const sel = document.getElementById("shopItemCatSel");
      sel.innerHTML = (data.categories || []).map(c => `<option value="${c.id}">${c.name}</option>`).join("");

      const box = document.getElementById("adminShopList");
      box.innerHTML = (data.categories || []).map(cat => {
        const items = (data.items || []).filter(i => i.category_id === cat.id);
        return `<div class="item-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <b style="font-size:18px;color:#5a1807;">${cat.name} (${items.length})</b>
            <button class="action-btn danger" data-del-cat="${cat.id}">🗑 Удалить категорию</button>
          </div>
          <div class="image-gallery">${items.map(it => `
            <div class="image-card">
              <img class="image-preview" src="${it.image_data}" alt="${it.name}">
              <input class="content-field" data-edit-name="${it.id}" value="${it.name}" style="margin-top:6px;">
              <input class="content-field" data-edit-price="${it.id}" type="number" value="${it.price}" style="margin-top:4px;">
              <input type="file" data-edit-file="${it.id}" accept="image/*" style="margin-top:4px;font-size:11px;width:100%;">
              <div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap;">
                <button class="action-btn" data-save-item="${it.id}" data-cat="${cat.id}">💾</button>
                <a class="action-btn gold" href="${it.image_data}" download="${it.name}.png" style="text-decoration:none;">⬇</a>
                <button class="action-btn danger" data-del-item="${it.id}">🗑</button>
              </div>
            </div>`).join("")}
          </div>
        </div>`;
      }).join("");

      box.querySelectorAll("[data-del-cat]").forEach(btn => {
        btn.onclick = async () => {
          if (!confirm("Удалить категорию и все её товары?")) return;
          await fetch(`/api/admin/shop?type=category&id=${encodeURIComponent(btn.dataset.delCat)}`, { method: "DELETE", credentials: "same-origin" });
          loadAdminShop();
        };
      });
      box.querySelectorAll("[data-del-item]").forEach(btn => {
        btn.onclick = async () => {
          if (!confirm("Удалить товар?")) return;
          await fetch(`/api/admin/shop?type=item&id=${encodeURIComponent(btn.dataset.delItem)}`, { method: "DELETE", credentials: "same-origin" });
          loadAdminShop();
        };
      });
      box.querySelectorAll("[data-save-item]").forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.saveItem;
          const name = box.querySelector(`[data-edit-name="${id}"]`).value.trim();
          const price = Number(box.querySelector(`[data-edit-price="${id}"]`).value) || 10;
          const fileInp = box.querySelector(`[data-edit-file="${id}"]`);
          const image_data = fileInp.files[0] ? await compressImage(fileInp.files[0]) : "";
          await fetch("/api/admin/shop", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({ type: "item", id, category_id: btn.dataset.cat, name, price, image_data })
          });
          loadAdminShop();
        };
      });
    }

    document.getElementById("shopAddCatBtn").onclick = async () => {
      const name = document.getElementById("shopNewCatName").value.trim();
      if (!name) return;
      await fetch("/api/admin/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ type: "category", name })
      });
      document.getElementById("shopNewCatName").value = "";
      loadAdminShop();
    };

    document.getElementById("shopAddItemBtn").onclick = async () => {
      const category_id = document.getElementById("shopItemCatSel").value;
      const name = document.getElementById("shopItemName").value.trim();
      const price = Number(document.getElementById("shopItemPrice").value) || 10;
      const file = document.getElementById("shopItemFile").files[0];
      if (!category_id || !name) return alert("Заполните категорию и название.");
      const image_data = await compressImage(file);
      await fetch("/api/admin/shop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ type: "item", category_id, name, price, image_data })
      });
      document.getElementById("shopItemName").value = "";
      document.getElementById("shopItemFile").value = "";
      loadAdminShop();
    };
  });
})();