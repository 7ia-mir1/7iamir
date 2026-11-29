(function () {
  const style = document.createElement("style");
  style.textContent = `
    @keyframes giftBasketSway { 0%,100%{transform:rotate(-6deg);} 50%{transform:rotate(6deg);} }
    @keyframes giftBtnBlink {
      0%,100% { box-shadow: 0 0 6px #00b4ff; background: linear-gradient(180deg,#1e6bb8,#0f3d6e); }
      50% { box-shadow: 0 0 18px #ffd700; background: linear-gradient(180deg,#2d8cf0,#1e6bb8); }
    }
    .chat-blue-basket {
      position: fixed; left: 16px; bottom: 16px; z-index: 9500;
      display: none; flex-direction: column; align-items: center; cursor: pointer;
      animation: giftBasketSway 2.2s ease-in-out infinite;
      filter: drop-shadow(0 4px 10px rgba(0, 120, 255, 0.7));
    }
    .chat-blue-basket-lbl {
      background: #0d47a1; color: #fff; border: 1.5px solid #90caf9;
      border-radius: 8px; padding: 2px 8px; font: bold 12px Georgia, serif; margin-top: -4px;
    }
    .gift-btn-active { animation: giftBtnBlink 1s infinite !important; cursor: pointer !important; opacity: 1 !important; }
    .chat-gifts-modal {
      position: fixed; inset: 0; z-index: 10050; background: rgba(0,0,0,0.75);
      display: flex; align-items: center; justify-content: center; font-family: Georgia, serif;
    }
    .chat-gifts-box {
      width: min(560px, 92vw); max-height: 75vh; overflow-y: auto;
      background: #fff8e7; border: 3px solid #0d47a1; border-radius: 14px; padding: 16px; color: #2b1708;
    }
    .chat-gifts-grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; margin-top: 12px;
    }
    .chat-gift-card {
      border: 2px solid #8b5a2b; border-radius: 8px; padding: 8px; text-align: center; cursor: pointer; background: #fff;
    }
    .chat-gift-card:hover { border-color: #0d47a1; transform: scale(1.05); }
    .chat-gift-card img { width: 100%; height: 80px; object-fit: contain; }
  `;
  document.head.appendChild(style);

  const blueBasket = document.createElement("div");
  blueBasket.className = "chat-blue-basket";
  blueBasket.innerHTML = `
    <svg width="62" height="62" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 36 C22 14, 58 14, 58 36" fill="none" stroke="#1565c0" stroke-width="6" stroke-linecap="round"/>
      <path d="M12 36 L68 36 L60 68 C59 71, 56 73, 52 73 L28 73 C24 73, 21 71, 20 68 Z" fill="#1e88e5" stroke="#0d47a1" stroke-width="3"/>
      <circle cx="40" cy="32" r="8" fill="#ffd700"/>
    </svg>
    <span class="chat-blue-basket-lbl">Подарки</span>`;
  const modePanel = document.querySelector(".privacy-panel.mode-settings");
  if (modePanel) {
    blueBasket.style.position = "absolute";
    blueBasket.style.top = "4px";
    blueBasket.style.left = "6px";
    blueBasket.style.bottom = "auto";
    blueBasket.style.right = "auto";
    blueBasket.style.transform = "scale(0.82)";
    blueBasket.style.transformOrigin = "top left";
    blueBasket.style.zIndex = "5";
    modePanel.appendChild(blueBasket);
  } else {
    document.body.appendChild(blueBasket);
  }

  let activeItems = [];
  const giftBtn = Array.from(document.querySelectorAll("button")).find(b => b.textContent.includes("Подарки"));

  async function refreshChatBasket() {
    try {
      const r = await fetch("/api/shop?action=state", { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) return;
      const data = await r.json();
      const st = data.state || {};
      if (st.shop_status === "in_hand") {
        activeItems = (data.items || []).filter(i => i.bucket === "shop");
      } else if (st.home_status === "in_hand") {
        activeItems = (data.items || []).filter(i => i.bucket === "home");
      } else {
        activeItems = [];
      }

      const hasGifts = activeItems.length > 0;
      blueBasket.style.display = hasGifts ? "flex" : "none";
      if (giftBtn) {
        giftBtn.disabled = !hasGifts;
        giftBtn.classList.toggle("gift-btn-active", hasGifts);
        giftBtn.title = hasGifts ? "Подарить подарок из корзинки" : "Возьмите корзинку с покупками с собой";
      }
    } catch (e) {}
  }

  function openGiftPicker() {
    if (!activeItems.length) return;
    // Определяем ID собеседника из заголовка активного диалога
    const titleEl = document.getElementById("currentRoomTitle");
    const match = titleEl && titleEl.textContent.match(/ID\s+(\d+)/);
    if (!match) {
      alert("Выберите конкретного собеседника (ID) в левой колонке, чтобы подарить подарок.");
      return;
    }
    const targetId = match[1];

    const ov = document.createElement("div");
    ov.className = "chat-gifts-modal";
    ov.innerHTML = `<div class="chat-gifts-box">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <h3 style="margin:0;color:#0d47a1;">🎁 Выберите подарок для ID ${targetId}</h3>
        <button type="button" id="closeGiftPick" style="padding:4px 10px;cursor:pointer;">✖</button>
      </div>
      <div class="chat-gifts-grid">${activeItems.map(it =>
        `<div class="chat-gift-card" data-id="${it.id}"><img src="${it.image_data}" alt="${it.name}"></div>`
      ).join("")}</div>
    </div>`;
    document.body.appendChild(ov);
    document.getElementById("closeGiftPick").onclick = () => ov.remove();

    ov.querySelectorAll(".chat-gift-card").forEach(card => {
      card.onclick = async () => {
        const res = await fetch("/api/shop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ action: "send_gift", cart_item_id: card.dataset.id, target_id: targetId })
        });
        if (res.ok) {
          ov.remove();
          await refreshChatBasket();
        } else {
          const err = await res.json().catch(() => ({}));
          alert(err.error || "Не удалось отправить подарок.");
        }
      };
    });
  }

  blueBasket.onclick = openGiftPicker;
  if (giftBtn) giftBtn.addEventListener("click", openGiftPicker);

  refreshChatBasket();
  setInterval(refreshChatBasket, 3000);
})();