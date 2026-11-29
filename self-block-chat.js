(function () {
  window.addEventListener("load", () => {
    const blocksBtn = document.getElementById("blocksBtn");
    if (!blocksBtn) return;

    // 1. Переименовываем «Блокировки» в «Блокировка ИД»
    blocksBtn.textContent = "Блокировка ИД";

    // 2. Создаём красную кнопку «Чат блокировать» под ней
    const selfBlockBtn = document.createElement("button");
    selfBlockBtn.type = "button";
    selfBlockBtn.id = "selfBlockChatBtn";
    selfBlockBtn.className = "sidebar-service-btn";
    selfBlockBtn.textContent = "Чат блокировать";
    selfBlockBtn.style.cssText =
      "background: linear-gradient(180deg, #c62828 0%, #8b0000 100%) !important; color: #ffffff !important; border: 2px solid #4a0000 !important; font-weight: 700;";
    blocksBtn.insertAdjacentElement("afterend", selfBlockBtn);

    selfBlockBtn.addEventListener("click", openSelfBlockConfirmModal);
  });

  function openSelfBlockConfirmModal() {
    let ov = document.getElementById("selfBlockConfirmOverlay");
    if (ov) ov.remove();

    ov = document.createElement("div");
    ov.id = "selfBlockConfirmOverlay";
    ov.style.cssText =
      "position:fixed; inset:0; z-index:10060; background:rgba(0,0,0,0.78); display:flex; align-items:center; justify-content:center; padding:16px; font-family:'PT Serif',Georgia,serif;";

    ov.innerHTML = `
      <div style="width:min(480px,94vw); background:linear-gradient(135deg,#fff8e7 0%,#e5c997 100%); border:4px solid #8b0000; outline:2px solid #ffd700; border-radius:14px; padding:24px; color:#2b1708; box-shadow:0 16px 50px rgba(0,0,0,0.9);">
        <h3 style="margin:0 0 14px 0; color:#8b0000; font-size:20px; text-align:center; border-bottom:2px dashed #8b5a2b; padding-bottom:8px;">
          ⚠️ Блокировка чата
        </h3>
        <div style="font-size:16px; line-height:1.6; margin-bottom:20px; font-weight:bold;">
          1. Вы будете невидимы для всех и ваше ИД никто не увидит.<br>
          2. Вам не будет доступен Чат и Магазин подарков.
        </div>
        <div style="display:flex; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <button type="button" id="btnConfirmSelfBlock" style="flex:1; padding:10px 14px; background:linear-gradient(180deg,#c62828 0%,#7f0000 100%); color:#ffffff; border:2px solid #ffd700; border-radius:8px; font:bold 15px Georgia,serif; cursor:pointer;">
            Да будет так !
          </button>
          <button type="button" id="btnStayInChat" style="flex:1; padding:10px 14px; background:linear-gradient(180deg,#2e7d32 0%,#1b5e20 100%); color:#ffffff; border:2px solid #ffd700; border-radius:8px; font:bold 15px Georgia,serif; cursor:pointer;">
            Остаться в Чате
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    document.getElementById("btnStayInChat").onclick = () => ov.remove();

    document.getElementById("btnConfirmSelfBlock").onclick = async () => {
      const btn = document.getElementById("btnConfirmSelfBlock");
      btn.disabled = true;
      btn.textContent = "Сохранение...";
      try {
        const res = await fetch("/api/self-block", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ blocked: true }),
        });
        if (!res.ok) throw new Error("Ошибка сервера");

        ov.remove();
        // Закрываем чат и возвращаем игрока во Двор
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "GORNITSA_SELF_BLOCKED" }, window.location.origin);
          if (typeof window.parent.closeOnlineChatModal === "function") {
            window.parent.closeOnlineChatModal();
          }
        } else {
          sessionStorage.setItem("GORNITSA_LAST_LOC", "dvor");
          window.location.href = "index.html?loc=dvor";
        }
      } catch (e) {
        alert("Не удалось заблокировать чат. Попробуйте ещё раз.");
        btn.disabled = false;
        btn.textContent = "Да будет так !";
      }
    };
  }
  // Принудительно скрываем всех пользователей в режиме невидимки
  let hiddenUserIds = new Set();

  function hideInvisibleUsersInUI() {
    if (hiddenUserIds.size === 0) return;

    // 1. Скрываем строку контакта в списке слева
    document.querySelectorAll("button, li, div").forEach((el) => {
      if (el.children.length > 4) return;
      const txt = (el.textContent || "").trim();
      if (!txt || txt.length > 45 || txt.includes("Стереть") || txt.includes("Блокировать")) return;
      for (const hid of hiddenUserIds) {
        if (txt === `ID ${hid}` || txt.startsWith(`ID ${hid} `) || txt.startsWith(`ID ${hid}\n`)) {
          el.style.display = "none";
          break;
        }
      }
    });

    // 2. Если открыт личный чат с невидимкой — переключаем на Общий чат
    const bodyText = document.body.textContent || "";
    for (const hid of hiddenUserIds) {
      if (bodyText.includes(`Личный чат с ID ${hid}`)) {
        const generalBtn = Array.from(document.querySelectorAll("button")).find(
          (b) => b.textContent && b.textContent.trim() === "Общий чат"
        );
        if (generalBtn) generalBtn.click();
        break;
      }
    }
  }

  async function pollHiddenUsers() {
    try {
      const res = await fetch("/api/self-block", { credentials: "same-origin", cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      hiddenUserIds = new Set((data.blocked_ids || []).map(String));
      hideInvisibleUsersInUI();
    } catch (e) {}
  }

  window.addEventListener("load", () => {
    pollHiddenUsers();
    setInterval(pollHiddenUsers, 3000);
    const obs = new MutationObserver(hideInvisibleUsersInUI);
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();