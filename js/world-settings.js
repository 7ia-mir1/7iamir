/* === МОДУЛЬ: ВЫХОД ИЗ САЙТА, НАСТРОЙКИ (ПОЧТА, ПАРОЛЬ, НЕВИДИМКА) И СДВИГ КРУГЛОЙ ПОДСКАЗКИ === */
(function () {
  let isInvisibleMode = false;
  let currentEmail = "";

  function fetchWithTimeout(url, options = {}, timeoutMs = 3000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal })
      .finally(() => clearTimeout(timer));
  }

  function injectStyles() {
    if (document.getElementById("gwsWorldSettingsCss")) return;
    const style = document.createElement("style");
    style.id = "gwsWorldSettingsCss";
    style.textContent = `
      #featherBtn,
      #topGearBtn,
      #floatingHelpBtn,
      .floating-help-btn,
      #tourHelpBtn,
      #gornitsaHelpCircle,
      button[title*="Подсказ"],
      button[title*="Помощ"],
      div[title*="Подсказ"] {
        right: 74px !important;
      }

      .gws-overlay {
        position: fixed;
        inset: 0;
        z-index: 10080;
        background: rgba(12, 7, 3, 0.82);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: Georgia, serif;
      }
      .gws-modal {
        width: min(460px, 94vw);
        max-height: 92vh;
        overflow-y: auto;
        background: linear-gradient(135deg, #fff8e7 0%, #e7cda0 100%);
        border: 3px solid #5c3512;
        outline: 2px solid #d4af37;
        border-radius: 14px;
        padding: 22px 20px;
        color: #2b1708;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.9);
      }
      .gws-title {
        margin: 0 0 14px 0;
        font-size: 20px;
        color: #5c2409;
        text-align: center;
        border-bottom: 2px dashed #8b5a2b;
        padding-bottom: 10px;
      }
      .gws-text {
        font-size: 16px;
        line-height: 1.55;
        text-align: center;
        margin: 0 0 18px 0;
      }
      .gws-btn-row {
        display: flex;
        gap: 12px;
        justify-content: center;
        margin-top: 12px;
      }
      .gws-btn {
        flex: 1;
        padding: 10px 14px;
        border-radius: 8px;
        font: bold 15px Georgia, serif;
        cursor: pointer;
        border: 2px solid #8b5a2b;
        transition: transform 0.12s ease, filter 0.12s ease;
      }
      .gws-btn:hover {
        filter: brightness(1.06);
        transform: translateY(-1px);
      }
      .gws-btn-yes {
        background: linear-gradient(180deg, #2e7d32 0%, #1b5e20 100%);
        color: #ffffff;
        border-color: #d4af37;
      }
      .gws-btn-no {
        background: linear-gradient(180deg, #8b261d 0%, #5c1610 100%);
        color: #fff8e7;
        border-color: #d4af37;
      }
      .gws-btn-neutral {
        background: linear-gradient(180deg, #7a5230 0%, #4a301a 100%);
        color: #ffd700;
        border-color: #d4af37;
      }
      .gws-section {
        background: rgba(255, 253, 247, 0.78);
        border: 1.5px solid #b5894c;
        border-radius: 10px;
        padding: 12px 14px;
        margin-bottom: 12px;
      }
      .gws-section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-weight: bold;
        font-size: 15px;
      }
      .gws-subform {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gws-input {
        width: 100%;
        box-sizing: border-box;
        padding: 9px 11px;
        border-radius: 7px;
        border: 1.5px solid #8b5a2b;
        background: #ffffff;
        color: #1f1206;
        font: 14px Georgia, serif;
      }
      .gws-status-msg {
        margin-top: 8px;
        padding: 8px 10px;
        border-radius: 7px;
        font-size: 13px;
        font-weight: bold;
        text-align: center;
      }
      .gws-status-ok {
        background: #dcfce7;
        color: #14532d;
        border: 1px solid #22c55e;
      }
      .gws-status-err {
        background: #fee2e2;
        color: #7f1d1d;
        border: 1px solid #ef4444;
      }
      .gws-toggle-group {
        display: inline-flex;
        border-radius: 8px;
        overflow: hidden;
        border: 2px solid #5c3512;
      }
      .gws-toggle-btn {
        padding: 6px 14px;
        border: none;
        font: bold 14px Georgia, serif;
        cursor: pointer;
        background: #f3e5c8;
        color: #4a301a;
      }
      .gws-toggle-btn.active-yes {
        background: #2e7d32;
        color: #ffffff;
      }
      .gws-toggle-btn.active-no {
        background: #8b261d;
        color: #ffffff;
      }
    `;
    document.head.appendChild(style);
  }

  function shiftBottomRightCircleHelp() {
    const candidates = document.querySelectorAll("button, div, a");
    for (const el of candidates) {
      if (el.closest("#gornitsaRightStrip") || el.closest(".gws-overlay")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width >= 36 && rect.width <= 72 && Math.abs(rect.width - rect.height) <= 8) {
        const distRight = window.innerWidth - rect.right;
        const distBottom = window.innerHeight - rect.bottom;
        if (distRight >= 0 && distRight <= 55 && distBottom >= 0 && distBottom <= 80) {
          el.style.setProperty("right", "74px", "important");
        }
      }
    }
  }

  async function syncInvisibleState() {
    try {
      const res = await fetchWithTimeout("/api/self-block", { credentials: "same-origin", cache: "no-store" }, 3000);
      if (res.ok) {
        const data = await res.json();
        isInvisibleMode = Boolean(data.blocked);
      }
    } catch (e) {}
  }

  async function syncUserEmail() {
    try {
      const res = await fetchWithTimeout("/api/auth/me", { credentials: "same-origin", cache: "no-store" }, 3000);
      if (res.ok) {
        const data = await res.json();
        if (data && data.user && data.user.email) {
          currentEmail = data.user.email;
        }
      }
    } catch (e) {}
  }

  function closeOverlay(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function showInvisibleChatWarning() {
    closeOverlay("gwsInvisibleWarningOverlay");
    const ov = document.createElement("div");
    ov.id = "gwsInvisibleWarningOverlay";
    ov.className = "gws-overlay";
    ov.innerHTML = `
      <div class="gws-modal">
        <h3 class="gws-title">🕵️ Режим Невидимки активен</h3>
        <p class="gws-text" style="font-weight:bold;">
          Вход в чат закрыт: вы в режиме Невидимки.<br>
          Обратитесь к настройкам справа в меню.
        </p>
        <div class="gws-btn-row">
          <button type="button" class="gws-btn gws-btn-neutral" id="gwsWarnOpenSettings">Открыть настройки</button>
          <button type="button" class="gws-btn gws-btn-no" id="gwsWarnClose">Понятно</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    document.getElementById("gwsWarnClose").onclick = () => closeOverlay("gwsInvisibleWarningOverlay");
    document.getElementById("gwsWarnOpenSettings").onclick = () => {
      closeOverlay("gwsInvisibleWarningOverlay");
      openSettingsModal();
    };
  }

  function openExitModal() {
    closeOverlay("gwsExitOverlay");
    const ov = document.createElement("div");
    ov.id = "gwsExitOverlay";
    ov.className = "gws-overlay";
    ov.innerHTML = `
      <div class="gws-modal">
        <h3 class="gws-title">🚪 Выход из мира сказки</h3>
        <p class="gws-text" style="font-size:17px; font-weight:bold;">
          Вы действительно хотите покинуть мир сказки?
        </p>
        <div class="gws-btn-row">
          <button type="button" class="gws-btn gws-btn-yes" id="gwsExitYesBtn">Да</button>
          <button type="button" class="gws-btn gws-btn-no" id="gwsExitNoBtn">Нет</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    document.getElementById("gwsExitNoBtn").onclick = () => closeOverlay("gwsExitOverlay");
    document.getElementById("gwsExitYesBtn").onclick = async () => {
      const btn = document.getElementById("gwsExitYesBtn");
      btn.disabled = true;
      btn.textContent = "Выходим...";
      try {
        localStorage.removeItem("GORNITSA_USER_ID");
        sessionStorage.clear();
        document.cookie = "gornitsa_session=; Path=/; Max-Age=0";
      } catch (e) {}
      try {
        await fetchWithTimeout("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: "{}"
        }, 2500);
      } catch (e) {}
      window.location.replace("/landing-new.html");
    };
  }

  function openSettingsModal() {
    closeOverlay("gwsSettingsOverlay");

    const ov = document.createElement("div");
    ov.id = "gwsSettingsOverlay";
    ov.className = "gws-overlay";
    ov.innerHTML = `
      <div class="gws-modal">
        <h3 class="gws-title">⚙️ Настройки</h3>

        <div class="gws-section">
          <div class="gws-section-head">
            <span>📧 Почта: <small id="gwsEmailDisplay" style="font-weight:normal;">${currentEmail || "загрузка..."}</small></span>
            <button type="button" class="gws-btn gws-btn-neutral" id="gwsToggleEmailForm" style="flex:0 0 auto; padding:6px 10px; font-size:13px;">Поменять емаил</button>
          </div>
          <form id="gwsEmailForm" class="gws-subform" style="display:none;">
            <input type="email" id="gwsNewEmailInput" class="gws-input" placeholder="Новый адрес электронной почты" required />
            <input type="password" id="gwsEmailCurrPassInput" class="gws-input" placeholder="Текущий пароль для подтверждения" required />
            <button type="submit" class="gws-btn gws-btn-yes" id="gwsSaveEmailBtn">Сохранить новый емаил</button>
          </form>
        </div>

        <div class="gws-section">
          <div class="gws-section-head">
            <span>🔑 Пароль входа</span>
            <button type="button" class="gws-btn gws-btn-neutral" id="gwsTogglePassForm" style="flex:0 0 auto; padding:6px 10px; font-size:13px;">Поменять пароль</button>
          </div>
          <form id="gwsPassForm" class="gws-subform" style="display:none;">
            <input type="password" id="gwsCurrPassInput" class="gws-input" placeholder="Текущий пароль" required />
            <input type="password" id="gwsNewPassInput" class="gws-input" minlength="3" maxlength="128" placeholder="Новый пароль (от 3 символов)" required />
            <button type="submit" class="gws-btn gws-btn-yes" id="gwsSavePassBtn">Сохранить новый пароль</button>
          </form>
        </div>

        <div class="gws-section">
          <div class="gws-section-head">
            <span>🕵️ Режим невидимки</span>
            <div class="gws-toggle-group">
              <button type="button" id="gwsInvisYesBtn" class="gws-toggle-btn ${isInvisibleMode ? "active-yes" : ""}">Да</button>
              <button type="button" id="gwsInvisNoBtn" class="gws-toggle-btn ${!isInvisibleMode ? "active-no" : ""}">Нет</button>
            </div>
          </div>
          <div style="font-size:12px; color:#5c3512; margin-top:6px;">
            При выборе «Да» ваш ID скрыт во всех чатах, а вход в чат со двора и в читальне закрыт.
          </div>
        </div>

        <div id="gwsSettingsStatus" class="gws-status-msg" style="display:none;"></div>

        <div class="gws-btn-row">
          <button type="button" class="gws-btn gws-btn-no" id="gwsCloseSettingsBtn">Закрыть окно</button>
        </div>
      </div>
    `;
    document.body.appendChild(ov);

    syncUserEmail().then(() => {
      const disp = document.getElementById("gwsEmailDisplay");
      if (disp) disp.textContent = currentEmail || "не указана";
    });
    syncInvisibleState().then(() => {
      const yesBtn = document.getElementById("gwsInvisYesBtn");
      const noBtn = document.getElementById("gwsInvisNoBtn");
      if (yesBtn) yesBtn.className = "gws-toggle-btn " + (isInvisibleMode ? "active-yes" : "");
      if (noBtn) noBtn.className = "gws-toggle-btn " + (!isInvisibleMode ? "active-no" : "");
    });

    const statusEl = document.getElementById("gwsSettingsStatus");
    function showStatus(text, isOk) {
      statusEl.textContent = text;
      statusEl.className = "gws-status-msg " + (isOk ? "gws-status-ok" : "gws-status-err");
      statusEl.style.display = "block";
    }

    document.getElementById("gwsCloseSettingsBtn").onclick = () => closeOverlay("gwsSettingsOverlay");

    document.getElementById("gwsToggleEmailForm").onclick = () => {
      const f = document.getElementById("gwsEmailForm");
      f.style.display = f.style.display === "none" ? "flex" : "none";
    };

    document.getElementById("gwsTogglePassForm").onclick = () => {
      const f = document.getElementById("gwsPassForm");
      f.style.display = f.style.display === "none" ? "flex" : "none";
    };

    document.getElementById("gwsEmailForm").onsubmit = async (e) => {
      e.preventDefault();
      const newEmail = document.getElementById("gwsNewEmailInput").value.trim().toLowerCase();
      const password = document.getElementById("gwsEmailCurrPassInput").value;
      const btn = document.getElementById("gwsSaveEmailBtn");
      btn.disabled = true;
      try {
        const res = await fetchWithTimeout("/api/auth/change-email", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ new_email: newEmail, password })
        }, 6000);
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          currentEmail = data.email || newEmail;
          const disp = document.getElementById("gwsEmailDisplay");
          if (disp) disp.textContent = currentEmail;
          showStatus("Емаил успешно обновлён!", true);
          document.getElementById("gwsEmailForm").style.display = "none";
        } else {
          showStatus(data.error || "Не удалось изменить емаил.", false);
        }
      } catch {
        showStatus("Ошибка связи с сервером.", false);
      } finally {
        btn.disabled = false;
      }
    };

    document.getElementById("gwsPassForm").onsubmit = async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById("gwsCurrPassInput").value;
      const newPassword = document.getElementById("gwsNewPassInput").value;
      const btn = document.getElementById("gwsSavePassBtn");
      btn.disabled = true;
      try {
        const res = await fetchWithTimeout("/api/auth/change-password", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
        }, 6000);
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          showStatus("Пароль успешно изменён!", true);
          document.getElementById("gwsPassForm").reset();
          document.getElementById("gwsPassForm").style.display = "none";
        } else {
          showStatus(data.error || "Не удалось изменить пароль.", false);
        }
      } catch {
        showStatus("Ошибка связи с сервером.", false);
      } finally {
        btn.disabled = false;
      }
    };

    async function setInvisible(val) {
      const yesBtn = document.getElementById("gwsInvisYesBtn");
      const noBtn = document.getElementById("gwsInvisNoBtn");
      yesBtn.disabled = true;
      noBtn.disabled = true;
      try {
        const res = await fetchWithTimeout("/api/self-block", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ blocked: val })
        }, 5000);
        if (!res.ok) throw new Error();
        isInvisibleMode = val;
        yesBtn.className = "gws-toggle-btn " + (val ? "active-yes" : "");
        noBtn.className = "gws-toggle-btn " + (!val ? "active-no" : "");
        showStatus(
          val
            ? "Режим невидимки включён (Да). Ваш ID скрыт, вход в чаты закрыт."
            : "Режим невидимки выключен (Нет). Чаты снова доступны.",
          true
        );
      } catch {
        showStatus("Не удалось переключить режим невидимки.", false);
      } finally {
        yesBtn.disabled = false;
        noBtn.disabled = false;
      }
    }

    document.getElementById("gwsInvisYesBtn").onclick = () => setInvisible(true);
    document.getElementById("gwsInvisNoBtn").onclick = () => setInvisible(false);
  }

  function hookChatEntries() {
    if (typeof window.openOnlineChatModal === "function" && !window.openOnlineChatModal._gwsHooked) {
      const origOnline = window.openOnlineChatModal;
      window.openOnlineChatModal = function (...args) {
        if (isInvisibleMode) {
          showInvisibleChatWarning();
          return;
        }
        return origOnline.apply(this, args);
      };
      window.openOnlineChatModal._gwsHooked = true;
    }

    if (typeof window.openBooksChatModal === "function" && !window.openBooksChatModal._gwsHooked) {
      const origBooks = window.openBooksChatModal;
      window.openBooksChatModal = function (...args) {
        if (isInvisibleMode) {
          showInvisibleChatWarning();
          return;
        }
        return origBooks.apply(this, args);
      };
      window.openBooksChatModal._gwsHooked = true;
    }

    document.addEventListener("click", (e) => {
      if (!isInvisibleMode) return;
      const btn = e.target.closest("button, a, [data-zone]");
      if (!btn) return;
      const id = (btn.id || "").toLowerCase();
      const text = (btn.textContent || "").toLowerCase();
      if (
        id.includes("chat") ||
        text.includes("чат читальни") ||
        text.includes("общий чат") ||
        text.includes("войти в чат")
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showInvisibleChatWarning();
      }
    }, true);
  }

  window.GornitsaWorldSettings = {
    isInvisible: () => isInvisibleMode,
    openExitModal,
    openSettingsModal,
    showInvisibleChatWarning
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (window.self !== window.top) return;
    injectStyles();
    shiftBottomRightCircleHelp();
    setTimeout(shiftBottomRightCircleHelp, 600);
    setTimeout(shiftBottomRightCircleHelp, 1800);
    syncInvisibleState();
    hookChatEntries();
  });

  window.addEventListener("load", () => {
    shiftBottomRightCircleHelp();
    hookChatEntries();
  });
})();