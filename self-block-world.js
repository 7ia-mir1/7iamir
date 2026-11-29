(function () {
  let isSelfBlocked = false;

  async function refreshSelfBlockState() {
    try {
      const r = await fetch("/api/self-block", { credentials: "same-origin", cache: "no-store" });
      if (r.ok) {
        const data = await r.json();
        isSelfBlocked = Boolean(data.blocked);
      }
    } catch (e) {}
  }

  function showBlockedNoticeModal(intendedTarget) {
    let ov = document.getElementById("selfBlockedNoticeOverlay");
    if (ov) ov.remove();

    ov = document.createElement("div");
    ov.id = "selfBlockedNoticeOverlay";
    ov.style.cssText =
      "position:fixed; inset:0; z-index:10050; background:rgba(10,6,2,0.84); display:flex; align-items:center; justify-content:center; padding:16px; font-family:Georgia,serif;";

    ov.innerHTML = `
      <div style="width:min(520px,94vw); background:linear-gradient(135deg,#fff8e7 0%,#e5c997 100%); border:4px solid #5c3512; outline:2px solid #ffd700; border-radius:14px; padding:24px; color:#2b1708; box-shadow:0 18px 55px rgba(0,0,0,0.92);">
        <h3 style="margin:0 0 14px 0; color:#8b1e0b; font-size:20px; text-align:center; border-bottom:2px dashed #8b5a2b; padding-bottom:8px;">
          🔒 Доступ заблокирован
        </h3>
        <p style="font-size:16px; line-height:1.6; margin:0 0 22px 0; font-weight:bold; text-align:center;">
          Вы заблокировали доступ к Чату и Магазину подарков. Вам не приходят уведомления на емаил, вам никто не пишет, потому что вас никто не видит.
        </p>
        <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <button type="button" id="btnRemembered" style="flex:1; padding:10px 16px; background:linear-gradient(180deg,#7a5230 0%,#4a301a 100%); color:#ffd700; border:2px solid #d4af37; border-radius:8px; font:bold 15px Georgia,serif; cursor:pointer;">
            Вспомнил
          </button>
          <button type="button" id="btnGoToPeople" style="flex:1; padding:10px 16px; background:linear-gradient(180deg,#2e7d32 0%,#1b5e20 100%); color:#ffffff; border:2px solid #ffd700; border-radius:8px; font:bold 15px Georgia,serif; cursor:pointer;">
            Выйти в люди
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    document.getElementById("btnRemembered").onclick = () => ov.remove();

    document.getElementById("btnGoToPeople").onclick = async () => {
      const btn = document.getElementById("btnGoToPeople");
      btn.disabled = true;
      btn.textContent = "Разблокировка...";
      try {
        const res = await fetch("/api/self-block", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ blocked: false }),
        });
        if (!res.ok) throw new Error("Ошибка сервера");
        isSelfBlocked = false;
        ov.remove();

        // Сразу открываем то, куда человек нажимал
        if (intendedTarget === "chat" && typeof openOnlineChatModal === "function") {
          openOnlineChatModal();
        } else if (intendedTarget === "magazin" && typeof switchLocation === "function") {
          switchLocation("magazin");
        }
      } catch (e) {
        alert("Не удалось разблокировать доступ. Попробуйте ещё раз.");
        btn.disabled = false;
        btn.textContent = "Выйти в люди";
      }
    };
  }

  function hookWorldZones() {
    if (typeof defaultZoneCoords !== "undefined" && defaultZoneCoords.dvor) {
      const chatZone = defaultZoneCoords.dvor.find(z => z.id === "dvor_gosti");
      if (chatZone) {
        const origChatAction = chatZone.action;
        chatZone.action = () => {
          if (isSelfBlocked) return showBlockedNoticeModal("chat");
          origChatAction();
        };
      }
      const shopZone = defaultZoneCoords.dvor.find(z => z.id === "dvor_magazin");
      if (shopZone) {
        const origShopAction = shopZone.action;
        shopZone.action = () => {
          if (isSelfBlocked) return showBlockedNoticeModal("magazin");
          origShopAction();
        };
      }
    }

    // Также перехватываем верхнюю кнопку «3. Магазин» в служебной панели
    const topMagBtn = document.getElementById("btn-magazin");
    if (topMagBtn) {
      topMagBtn.addEventListener("click", (e) => {
        if (isSelfBlocked) {
          e.preventDefault();
          e.stopImmediatePropagation();
          showBlockedNoticeModal("magazin");
        }
      }, true);
    }
  }

  // Слушаем сигнал из iframe чата, когда нажата кнопка «Да будет так !»
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    if (event.data && event.data.type === "GORNITSA_SELF_BLOCKED") {
      isSelfBlocked = true;
      if (typeof switchLocation === "function") {
        switchLocation("dvor");
      }
      // Скрываем плавающую корзинку, если она была на экране (она уже в горнице на столе)
      const basket = document.getElementById("floatingBasketWidget");
      if (basket) basket.style.display = "none";
    }
  });

  window.addEventListener("load", () => {
    refreshSelfBlockState();
    hookWorldZones();
  });
})();