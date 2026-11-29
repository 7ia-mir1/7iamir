(function (window) {
  // Генератор стартовых красивых SVG-картинок (работают сразу, легко меняются в админке)
  function makeSvg(emoji, bg1, bg2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
      <defs><radialGradient id="g" cx="50%" cy="45%" r="55%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></radialGradient></defs>
      <rect width="180" height="180" rx="22" fill="url(#g)" stroke="#b8860b" stroke-width="4"/>
      <text x="90" y="112" font-size="86" text-anchor="middle">${emoji}</text>
    </svg>`;
    return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
  }

  const DEFAULT_CATEGORIES = [
    { id: "flowers", name: "🌸 Цветы" },
    { id: "drinks", name: "🥂 Напитки" },
    { id: "snacks", name: "🥖 Закуска" },
    { id: "gifts", name: "💍 Подарки" },
    { id: "clothes", name: "👗 Одежда" },
    { id: "transport", name: "🚗 Транспорт" },
    { id: "smoke", name: "🚬 Курево" }
  ];

  const DEFAULT_ITEMS = [
    // Цветы
    { id: "fl_1", category_id: "flowers", name: "Красная роза", price: 15, image_data: makeSvg("🌹", "#fff0f3", "#ffd6e0") },
    { id: "fl_2", category_id: "flowers", name: "Белая роза", price: 18, image_data: makeSvg("🤍", "#ffffff", "#e9ecef") },
    { id: "fl_3", category_id: "flowers", name: "Ромашки", price: 12, image_data: makeSvg("🌼", "#fffbe6", "#ffe58f") },
    { id: "fl_4", category_id: "flowers", name: "Букет васильков", price: 20, image_data: makeSvg("💐", "#e6f4ff", "#bae0ff") },
    { id: "fl_5", category_id: "flowers", name: "Ландыши", price: 22, image_data: makeSvg("🪷", "#f6ffed", "#d9f7be") },
    // Напитки
    { id: "dr_1", category_id: "drinks", name: "Советское шампанское", price: 45, image_data: makeSvg("🍾", "#fffbe6", "#f4d35e") },
    { id: "dr_2", category_id: "drinks", name: "Банка пива", price: 15, image_data: makeSvg("🥫", "#fff7e6", "#ffd591") },
    { id: "dr_3", category_id: "drinks", name: "Лимонад Буратино", price: 10, image_data: makeSvg("🧃", "#fcffe6", "#eaff8f") },
    { id: "dr_4", category_id: "drinks", name: "Пепси", price: 12, image_data: makeSvg("🥤", "#e6f4ff", "#91caff") },
    { id: "dr_5", category_id: "drinks", name: "Бутылка минеральной воды", price: 8, image_data: makeSvg("💧", "#e6fffb", "#87e8de") },
    { id: "dr_6", category_id: "drinks", name: "Бокал вина", price: 30, image_data: makeSvg("🍷", "#fff0f6", "#ffadd2") },
    { id: "dr_7", category_id: "drinks", name: "Кружка пива", price: 18, image_data: makeSvg("🍺", "#fffbe6", "#ffe58f") },
    // Закуска
    { id: "sn_1", category_id: "snacks", name: "Килька в томате", price: 14, image_data: makeSvg("🐟", "#fff1f0", "#ffa39e") },
    { id: "sn_2", category_id: "snacks", name: "Колбаса охотничья", price: 28, image_data: makeSvg("🌭", "#fff2e8", "#ffbb96") },
    { id: "sn_3", category_id: "snacks", name: "Шмоток сала", price: 25, image_data: makeSvg("🥓", "#fff7e6", "#ffd591") },
    { id: "sn_4", category_id: "snacks", name: "Хлеб", price: 8, image_data: makeSvg("🍞", "#fffbe6", "#ffe58f") },
    { id: "sn_5", category_id: "snacks", name: "Зелёный лук", price: 6, image_data: makeSvg("🧅", "#f6ffed", "#b7eb8f") },
    { id: "sn_6", category_id: "snacks", name: "Спички", price: 5, image_data: makeSvg("🔥", "#fff2e8", "#ff9c6e") },
    // Подарки
    { id: "gf_1", category_id: "gifts", name: "Часы мужские", price: 120, image_data: makeSvg("⌚", "#f0f5ff", "#adc6ff") },
    { id: "gf_2", category_id: "gifts", name: "Часы женские", price: 120, image_data: makeSvg("⏱️", "#fff0f6", "#ffadd2") },
    { id: "gf_3", category_id: "gifts", name: "Кольцо золотое", price: 250, image_data: makeSvg("💍", "#fffbe6", "#ffd666") },
    { id: "gf_4", category_id: "gifts", name: "Шляпка женская", price: 65, image_data: makeSvg("👒", "#fff0f6", "#ffd6e7") },
    { id: "gf_5", category_id: "gifts", name: "Шляпа мужская", price: 65, image_data: makeSvg("🎩", "#f5f5f5", "#d9d9d9") },
    { id: "gf_6", category_id: "gifts", name: "Бритва электрическая", price: 80, image_data: makeSvg("🪒", "#e6f4ff", "#91caff") },
    // Одежда
    { id: "cl_1", category_id: "clothes", name: "Платье женское", price: 95, image_data: makeSvg("👗", "#fff0f6", "#ffadd2") },
    { id: "cl_2", category_id: "clothes", name: "Туфли на каблуке", price: 85, image_data: makeSvg("👠", "#fff1f0", "#ffa39e") },
    { id: "cl_3", category_id: "clothes", name: "Пальто модное", price: 140, image_data: makeSvg("🧥", "#fff7e6", "#ffd591") },
    { id: "cl_4", category_id: "clothes", name: "Джинсы", price: 70, image_data: makeSvg("👖", "#e6f4ff", "#91caff") },
    { id: "cl_5", category_id: "clothes", name: "Костюм мужской", price: 150, image_data: makeSvg("🤵", "#f0f5ff", "#d6e4ff") },
    // Транспорт
    { id: "tr_1", category_id: "transport", name: "Запорожец", price: 300, image_data: makeSvg("🚗", "#fff1f0", "#ffccc7") },
    { id: "tr_2", category_id: "transport", name: "Лада", price: 400, image_data: makeSvg("🚙", "#e6f4ff", "#bae0ff") },
    { id: "tr_3", category_id: "transport", name: "Новая Волга", price: 550, image_data: makeSvg("🚘", "#f5f5f5", "#d9d9d9") },
    { id: "tr_4", category_id: "transport", name: "Тойота", price: 700, image_data: makeSvg("🚖", "#fffbe6", "#ffe58f") },
    { id: "tr_5", category_id: "transport", name: "Мерседес-Бенц", price: 950, image_data: makeSvg("🏎️", "#f9f0ff", "#efdbff") },
    { id: "tr_6", category_id: "transport", name: "Вертолёт", price: 1500, image_data: makeSvg("🚁", "#e6fffb", "#b5f5ec") },
    { id: "tr_7", category_id: "transport", name: "Ступа с метлой", price: 600, image_data: makeSvg("🧹", "#f6ffed", "#d9f7be") },
    { id: "tr_8", category_id: "transport", name: "Лошадь с телегой", price: 350, image_data: makeSvg("🐎", "#fff7e6", "#ffd591") },
    { id: "tr_9", category_id: "transport", name: "Повозка с ослом", price: 250, image_data: makeSvg("🫏", "#fcffe6", "#eaff8f") },
    // Курево
    { id: "sm_1", category_id: "smoke", name: "Сигара кубинская", price: 50, image_data: makeSvg("🚬", "#fff7e6", "#d4b106") },
    { id: "sm_2", category_id: "smoke", name: "Пачка сигарет Мальборо", price: 25, image_data: makeSvg("🟥", "#fff1f0", "#ffa39e") },
    { id: "sm_3", category_id: "smoke", name: "Зажигалка", price: 15, image_data: makeSvg("🔥", "#fffbe6", "#ffd666") },
    { id: "sm_4", category_id: "smoke", name: "Махорка", price: 10, image_data: makeSvg("🌿", "#f6ffed", "#b7eb8f") }
  ];

  const BASKET_SVG = `<svg width="78" height="78" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <path d="M22 36 C22 14, 58 14, 58 36" fill="none" stroke="#8b5a2b" stroke-width="6" stroke-linecap="round"/>
    <path d="M12 36 L68 36 L60 68 C59 71, 56 73, 52 73 L28 73 C24 73, 21 71, 20 68 Z" fill="#c68642" stroke="#4a280b" stroke-width="3"/>
    <line x1="16" y1="48" x2="64" y2="48" stroke="#6e4119" stroke-width="2.5"/>
    <line x1="19" y1="60" x2="61" y2="60" stroke="#6e4119" stroke-width="2.5"/>
    <circle cx="30" cy="33" r="6" fill="#e63946"/>
    <circle cx="42" cy="31" r="7" fill="#ffd700"/>
    <circle cx="52" cy="34" r="6" fill="#2a9d8f"/>
  </svg>`;

  let catalog = { categories: [], items: [] };
  let cartData = { state: { shop_status: "none", home_status: "none" }, items: [], gifts: [] };
  let activeCatId = null;
  let selectedItem = null;
  let lastLocChecked = null;

  async function apiGet(action) {
    const r = await fetch(`/api/shop?action=${action}`, { credentials: "same-origin", cache: "no-store" });
    return r.ok ? r.json() : null;
  }
  async function apiPost(payload) {
    const r = await fetch("/api/shop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(payload)
    });
    return r.json();
  }

  async function initCatalog() {
    let data = await apiGet("catalog");
    if (data && (!data.categories || data.categories.length === 0)) {
      await apiPost({ action: "seed", categories: DEFAULT_CATEGORIES, items: DEFAULT_ITEMS });
      data = await apiGet("catalog");
    }
    if (data) catalog = data;
  }

  async function syncCartState() {
    const data = await apiGet("state");
    if (data) {
      cartData = data;
      // Проверяем, есть ли незачисленные монеты за полученные подарки
      const unclaimed = (data.gifts || []).filter(g => !g.claimed);
      if (unclaimed.length > 0 && window.GornitsaWallet) {
        const res = await apiPost({ action: "claim_gifts" });
        if (res && res.claimed_amount > 0) {
          GornitsaWallet.state.cashBalance += res.claimed_amount;
          GornitsaWallet.addTransaction("bank_in", res.claimed_amount, "Получены монеты за подарки в чате");
          GornitsaWallet.save();
        }
      }
      renderFloatingBasket();
    }
  }

  function getLoc() {
    return sessionStorage.getItem("GORNITSA_LAST_LOC") || "izba";
  }

  // --- ВИДЖЕТ ПОКАЧИВАЮЩЕЙСЯ КОРЗИНКИ ---
  function ensureBasketEl() {
    let el = document.getElementById("floatingBasketWidget");
    if (!el) {
      el = document.createElement("div");
      el.id = "floatingBasketWidget";
      el.className = "floating-basket-widget";
      el.innerHTML = `${BASKET_SVG}<span class="floating-basket-badge" id="basketCountBadge">Корзинка</span>`;
      el.onclick = openBasketModal;
      document.body.appendChild(el);
    }
    return el;
  }

  function renderFloatingBasket() {
    const el = ensureBasketEl();
    const loc = getLoc();
    const st = cartData.state || {};
    const shopItems = cartData.items.filter(i => i.bucket === "shop");
    const homeItems = cartData.items.filter(i => i.bucket === "home");

    let show = false;
    let count = 0;
    let posClass = "pos-world";

    if (loc === "magazin") {
      if (st.shop_status === "in_shop" || st.shop_status === "in_hand") {
        show = shopItems.length > 0; count = shopItems.length; posClass = "pos-shop";
      } else if (st.home_status === "in_hand") {
        show = homeItems.length > 0; count = homeItems.length; posClass = "pos-shop";
      }
    } else if (loc === "izba") {
      if (st.home_status === "at_home" || st.home_status === "in_hand") {
        show = homeItems.length > 0; count = homeItems.length; posClass = "pos-izba";
      }
    } else {
      if (st.shop_status === "in_hand" && shopItems.length > 0) {
        show = true; count = shopItems.length; posClass = "pos-world";
      } else if (st.home_status === "in_hand" && homeItems.length > 0) {
        show = true; count = homeItems.length; posClass = "pos-world";
      }
    }

    el.className = `floating-basket-widget ${posClass}`;
    el.style.display = show ? "flex" : "none";
    const badge = document.getElementById("basketCountBadge");
    if (badge) badge.textContent = `Корзинка (${count})`;
  }

  // --- ОКНО ГАЛЕРЕИ МАГАЗИНА ---
  function ensureShopOverlay() {
    let ov = document.getElementById("shopGalleryOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "shopGalleryOverlay";
      ov.className = "shop-overlay";
      ov.innerHTML = `<div class="shop-window">
        <div class="shop-header">
          <h2 id="shopTitle" style="margin:0;font-size:22px;">🛒 Лавка купчихи — Галерея товаров</h2>
          <span id="shopWalletInfo" style="font-size:15px;"></span>
        </div>
        <div class="shop-body" id="shopBody"></div>
        <div class="shop-selected-bar" id="shopSelectedBar" style="display:none;"></div>
        <div class="shop-footer" id="shopFooter"></div>
      </div>`;
      document.body.appendChild(ov);
    }
    return ov;
  }

  async function openShopGallery() {
    await initCatalog();
    activeCatId = null;
    selectedItem = null;
    ensureShopOverlay().classList.add("open");
    renderShopView();
  }

  function renderShopView() {
    const body = document.getElementById("shopBody");
    const selBar = document.getElementById("shopSelectedBar");
    const footer = document.getElementById("shopFooter");
    const title = document.getElementById("shopTitle");
    const wInfo = document.getElementById("shopWalletInfo");

    if (window.GornitsaWallet && GornitsaWallet.state) {
      wInfo.textContent = GornitsaWallet.state.walletTaken
        ? `👛 В кошельке: ${GornitsaWallet.state.cashBalance} мон.`
        : `⚠️ Мешок с деньгами забыт в избе!`;
    }

    if (!activeCatId) {
      title.textContent = "🛒 Галерея категорий товаров";
      selBar.style.display = "none";
      body.innerHTML = `<div class="shop-cat-grid">${catalog.categories.map(c =>
        `<div class="shop-cat-card" data-cat="${c.id}">${c.name}</div>`
      ).join("")}</div>`;
      body.querySelectorAll(".shop-cat-card").forEach(el => {
        el.onclick = () => { activeCatId = el.dataset.cat; selectedItem = null; renderShopView(); };
      });
      footer.innerHTML = `<button class="shop-btn danger" id="btnLeaveCounter">Отойти от прилавка</button>`;
      document.getElementById("btnLeaveCounter").onclick = () => {
        document.getElementById("shopGalleryOverlay").classList.remove("open");
      };
    } else {
      const cat = catalog.categories.find(c => c.id === activeCatId);
      title.textContent = `🛒 ${cat ? cat.name : "Товары"}`;
      const list = catalog.items.filter(i => i.category_id === activeCatId);
      body.innerHTML = `<div class="shop-items-grid">${list.map(it =>
        `<div class="shop-item-card ${selectedItem && selectedItem.id === it.id ? "selected" : ""}" data-id="${it.id}">
          <img src="${it.image_data}" alt="${it.name}">
          <div style="margin-top:6px;font-weight:bold;font-size:14px;">${it.name}</div>
          <div style="color:#8b1e0b;font-weight:bold;font-size:13px;">${it.price} мон.</div>
        </div>`
      ).join("")}</div>`;
      body.querySelectorAll(".shop-item-card").forEach(el => {
        el.onclick = () => {
          selectedItem = list.find(i => i.id === el.dataset.id);
          renderShopView();
        };
      });

      // Убираем лишнюю тёмную полоску
    selBar.style.display = "none";

    // Выстраиваем нижнюю панель: Вернуться слева, название по центру, Купить справа
    footer.style.display = "flex";
    footer.style.alignItems = "center";
    footer.style.justifyContent = "space-between";
    footer.style.gap = "12px";

    const centerInfo = selectedItem
      ? `<div style="flex:1; text-align:center; font-size:19px; font-weight:bold; color:#000000;">${selectedItem.name} — ${selectedItem.price} мон.</div>`
      : `<div style="flex:1;"></div>`;

    const buyBtnHtml = selectedItem
      ? `<button class="shop-btn buy" id="btnBuyItem">Купить</button>`
      : `<div style="min-width:100px;"></div>`;

    footer.innerHTML = `
      <button class="shop-btn" id="btnOtherGoods">Вернуться</button>
      ${centerInfo}
      ${buyBtnHtml}
    `;

    document.getElementById("btnOtherGoods").onclick = () => {
      activeCatId = null;
      selectedItem = null;
      renderShopView();
    };

    if (selectedItem) {
      document.getElementById("btnBuyItem").onclick = () => {
        const oldModal = document.getElementById("shopBuyConfirmModal");
        if (oldModal) oldModal.remove();

        const modal = document.createElement("div");
        modal.id = "shopBuyConfirmModal";
        modal.style.cssText =
          "position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:99999; display:flex; align-items:center; justify-content:center; padding:16px;";

        modal.innerHTML = `
          <div style="background:#fff9d6; color:#000000; border:3px solid #5c3a21; border-radius:14px; max-width:420px; width:100%; padding:24px; text-align:center; box-shadow:0 10px 30px rgba(0,0,0,0.5);">
            <div style="font-size:21px; font-weight:bold; margin-bottom:20px; line-height:1.4;">
              Вы заплатите ${selectedItem.price} мон. за «${selectedItem.name}»
            </div>
            <div style="display:flex; justify-content:center; gap:14px;">
              <button id="btnConfirmBuyYes" class="shop-btn buy" style="font-size:17px; padding:10px 20px;">Подтверждаю</button>
              <button id="btnConfirmBuyNo" class="shop-btn" style="font-size:17px; padding:10px 20px;">Ошибся</button>
            </div>
          </div>
        `;

        document.body.appendChild(modal);

        document.getElementById("btnConfirmBuyNo").onclick = () => modal.remove();
        document.getElementById("btnConfirmBuyYes").onclick = async () => {
          modal.remove();
          await buySelectedItem(selectedItem);
        };
      };
    }
    }
  }

  async function buySelectedItem(item) {
    if (!window.GornitsaWallet || !GornitsaWallet.state) return;
    if (!GornitsaWallet.state.walletTaken) {
      alert("Вы забыли свой мешок с деньгами в избе.");
      return;
    }
    if (GornitsaWallet.state.cashBalance < item.price) {
      alert("У вас недостаточно денег в кошельке.");
      return;
    }
    const pay = GornitsaWallet.payCash(item.price, "shop", `Покупка: ${item.name}`);
    if (!pay.ok) { alert(pay.msg); return; }

    await apiPost({ action: "buy", item_id: item.id });
    await syncCartState();
    renderShopView();
  }

  // --- ОКНО КОРЗИНКИ + ЧЕК ---
  function openBasketModal() {
    const loc = getLoc();
    const st = cartData.state || {};
    const isShopBucket = (loc === "magazin" && (st.shop_status === "in_shop" || st.shop_status === "in_hand")) || (st.shop_status === "in_hand");
    const items = cartData.items.filter(i => i.bucket === (isShopBucket ? "shop" : "home"));

    let ov = document.getElementById("basketContentOverlay");
    if (ov) ov.remove();
    ov = document.createElement("div");
    ov.id = "basketContentOverlay";
    ov.className = "shop-overlay open";

    let actionBtns = "";
    if (loc === "magazin" && st.shop_status === "in_shop") {
      actionBtns = `
        <button class="shop-btn buy" id="btnTakeShop">Взять с собой</button>
        <button class="shop-btn danger" id="btnRefundShop">Передумал (вернуть деньги)</button>`;
    } else if (loc === "izba") {
      actionBtns = `
        <button class="shop-btn buy" id="btnTakeHome">Взять с собой</button>
        <button class="shop-btn" id="btnLeaveHome">Оставить дома</button>`;
    }

    ov.innerHTML = `<div class="shop-window" style="height:min(76vh,620px);width:min(700px,94vw);">
      <div class="shop-header">
        <h2 style="margin:0;font-size:20px;">🧺 Ваша корзинка (${items.length})</h2>
        <div style="display:flex;gap:8px;">
          <button class="shop-btn" id="btnShowReceipt" style="padding:5px 14px;font-size:13px;">🧾 Чек</button>
          <button class="shop-btn danger" id="btnCloseBasket" style="padding:5px 14px;font-size:13px;">✖</button>
        </div>
      </div>
      <div class="shop-body" id="basketModalBody">
        <div class="shop-items-grid">${items.map(it =>
          `<div class="shop-item-card" style="cursor:default;"><img src="${it.image_data}"><div style="margin-top:6px;font-weight:bold;font-size:13px;">${it.name}</div></div>`
        ).join("")}</div>
      </div>
      <div class="shop-footer">${actionBtns || `<span style="font-size:13px;color:#5a3818;">Подарки можно дарить в чате (во Дворе).</span>`}</div>
    </div>`;
    document.body.appendChild(ov);

    document.getElementById("btnCloseBasket").onclick = () => ov.remove();
    document.getElementById("btnShowReceipt").onclick = () => {
      const total = items.reduce((s, x) => s + Number(x.price), 0);
      document.getElementById("basketModalBody").innerHTML = `
        <h3 style="margin-top:0;color:#5a1807;">🧾 Товарный чек</h3>
        <table class="gifts-table">
          <tr><th>№</th><th>Товар</th><th>Цена</th></tr>
          ${items.map((x, idx) => `<tr><td>${idx + 1}</td><td>${x.name}</td><td>${x.price} мон.</td></tr>`).join("")}
          <tr><th colspan="2">ИТОГО</th><th>${total} мон.</th></tr>
        </table>`;
    };

    const btnTakeShop = document.getElementById("btnTakeShop");
    if (btnTakeShop) btnTakeShop.onclick = async () => {
      await apiPost({ action: "cart_action", op: "take_shop" });
      await syncCartState();
      ov.remove();
    };
    const btnRefundShop = document.getElementById("btnRefundShop");
    if (btnRefundShop) btnRefundShop.onclick = async () => {
      const res = await apiPost({ action: "cart_action", op: "refund_shop" });
      if (res && res.refund > 0 && window.GornitsaWallet) {
        GornitsaWallet.state.cashBalance += res.refund;
        GornitsaWallet.addTransaction("bank_in", res.refund, "Возврат денег за покупки в магазине");
        GornitsaWallet.save();
      }
      await syncCartState();
      ov.remove();
    };
    const btnTakeHome = document.getElementById("btnTakeHome");
    if (btnTakeHome) btnTakeHome.onclick = async () => {
      await apiPost({ action: "cart_action", op: "take_home" });
      await syncCartState();
      ov.remove();
    };
    const btnLeaveHome = document.getElementById("btnLeaveHome");
    if (btnLeaveHome) btnLeaveHome.onclick = async () => {
      await apiPost({ action: "cart_action", op: "leave_home" });
      await syncCartState();
      ov.remove();
    };
  }

  // --- КОЛОКОЛЬЧИК В ИЗБЕ: «МНЕ ПОДАРИЛИ» ---
  async function openReceivedGiftsModal() {
    await syncCartState();
    const gifts = cartData.gifts || [];
    let ov = document.getElementById("receivedGiftsOverlay");
    if (ov) ov.remove();
    ov = document.createElement("div");
    ov.id = "receivedGiftsOverlay";
    ov.className = "shop-overlay open";
    ov.innerHTML = `<div class="shop-window" style="height:min(80vh,660px);width:min(820px,95vw);">
      <div class="shop-header">
        <h2 style="margin:0;font-size:20px;">🔔 Мне подарили</h2>
        <button class="shop-btn danger" id="btnCloseGifts" style="padding:5px 14px;">✖ Закрыть</button>
      </div>
      <div class="shop-body">
        ${gifts.length === 0 ? `<p style="text-align:center;font-size:16px;">Вам пока не дарили подарков.</p>` : `
          <table class="gifts-table">
            <tr><th>№</th><th>Дата</th><th>Время</th><th>От ID</th><th>Стоимость</th><th>Подарок</th></tr>
            ${gifts.map((g, i) => {
              const d = new Date(Number(g.created_at) * 1000);
              return `<tr>
                <td>${i + 1}</td>
                <td>${d.toLocaleDateString("ru-RU")}</td>
                <td>${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</td>
                <td><b>ID ${g.sender_id}</b></td>
                <td>${g.price} мон.</td>
                <td><img class="gift-thumb" src="${g.image_data}" title="Нажмите для увеличения"></td>
              </tr>`;
            }).join("")}
          </table>`}
      </div>
    </div>`;
    document.body.appendChild(ov);
    document.getElementById("btnCloseGifts").onclick = () => ov.remove();
    ov.querySelectorAll(".gift-thumb").forEach(img => {
      img.onclick = () => {
        const zoom = document.createElement("div");
        zoom.className = "shop-overlay open";
        zoom.style.zIndex = "10050";
        zoom.innerHTML = `<img src="${img.src}" style="max-width:85vw;max-height:85vh;border:4px solid #ffd700;border-radius:14px;background:#fff;">`;
        zoom.onclick = () => zoom.remove();
        document.body.appendChild(zoom);
      };
    });
  }

  // --- БЕЗОПАСНАЯ ПРИВЯЗКА К ЗОНАМ index.html БЕЗ ИЗМЕНЕНИЯ КОДА СЦЕН ---
  function attachToIndexZones() {
    if (typeof defaultZoneCoords !== "undefined") {
      const kup = (defaultZoneCoords.magazin || []).find(z => z.id === "mag_kup");
      if (kup) kup.action = openShopGallery;
      const kol = (defaultZoneCoords.izba || []).find(z => z.id === "izba_kolokol");
      if (kol) {
        kol.label = "Мне подарили";
        kol.action = openReceivedGiftsModal;
      }
    }
  }

  // Следим за переходом в Избу (объединение корзин) и сменой локаций
  setInterval(async () => {
    const loc = getLoc();
    if (loc !== lastLocChecked) {
      lastLocChecked = loc;
      if (loc === "izba") {
        await apiPost({ action: "cart_action", op: "enter_izba" });
      }
      await syncCartState();
    }
  }, 600);

  window.addEventListener("load", () => {
    attachToIndexZones();
    syncCartState();
  });
})(window);