document.addEventListener('DOMContentLoaded', () => {
  // Компактные стили для модального окна входа и восстановления пароля
  const style = document.createElement('style');
  style.textContent = `
    #loginModal {
      overflow-y: auto;
      padding: 16px;
    }
    #loginModal .modal-box {
      max-height: 92vh;
      overflow-y: auto;
      padding: 24px 22px;
      margin: auto;
    }
    #loginModal .modal-sub {
      margin-bottom: 14px;
    }
    #loginModal .stack-form {
      gap: 12px;
    }
    #loginModal .field-group {
      flex: 0 0 auto;
    }
    #loginModal .field-group input {
      padding: 11px 14px;
    }
  `;
  document.head.appendChild(style);

  const loginModal = document.getElementById('loginModal');
  const loginForm = document.getElementById('loginForm');
  const loginEmailInput = document.getElementById('loginEmailInput');
  const loginPassInput = document.getElementById('loginPassInput');
  const loginMessage = document.getElementById('loginMessage');
  const openLoginBtn = document.getElementById('openLoginBtn');
  const modalTitle = document.getElementById('loginModalTitle');
  const modalSub = loginModal ? loginModal.querySelector('.modal-sub') : null;

  if (!loginModal || !loginForm) return;

  let resetEmail = '';

  const forgotTriggerWrap = document.createElement('div');
  forgotTriggerWrap.style.cssText = 'margin-top: 12px; text-align: center;';
  forgotTriggerWrap.innerHTML = `
    <button type="button" id="openForgotPassBtn" class="link-back" style="margin-top: 0;">
      Забыли пароль? Восстановить по почте
    </button>
  `;
  loginForm.insertAdjacentElement('afterend', forgotTriggerWrap);

  const resetContainer = document.createElement('div');
  resetContainer.id = 'passwordResetFlow';
  resetContainer.className = 'hidden';
  resetContainer.innerHTML = `
    <form id="forgotRequestForm" class="stack-form">
      <label class="field-group">
        <span>Электронная почта, указанная при регистрации</span>
        <input type="email" id="forgotEmailInput" required placeholder="name@example.com" />
      </label>
      <button type="submit" class="btn-gold full-width" id="forgotSendBtn">Отправить код на почту</button>
    </form>

    <form id="forgotConfirmForm" class="stack-form hidden">
      <label class="field-group">
        <span>6-значный код из письма</span>
        <input type="text" id="forgotCodeInput" inputmode="numeric" pattern="\\d{6}" maxlength="6" placeholder="123456" required
               style="letter-spacing: 0.25em; text-align: center; font-weight: 700; font-size: 1.15rem;" />
      </label>
      <label class="field-group">
        <span>Новый пароль (минимум 8 символов)</span>
        <input type="password" id="forgotNewPassInput" minlength="8" maxlength="128" placeholder="Придумайте новый пароль" required />
      </label>
      <button type="submit" class="btn-gold full-width" id="forgotSaveBtn">Сохранить новый пароль</button>
    </form>

    <div id="forgotMessage" class="form-message hidden"></div>

    <div style="margin-top: 14px; text-align: center;">
      <button type="button" id="backToLoginFormBtn" class="link-back" style="margin-top: 0;">
        ← Вернуться ко входу
      </button>
    </div>
  `;
  forgotTriggerWrap.insertAdjacentElement('afterend', resetContainer);

  const openForgotPassBtn = document.getElementById('openForgotPassBtn');
  const backToLoginFormBtn = document.getElementById('backToLoginFormBtn');
  const forgotRequestForm = document.getElementById('forgotRequestForm');
  const forgotConfirmForm = document.getElementById('forgotConfirmForm');
  const forgotEmailInput = document.getElementById('forgotEmailInput');
  const forgotCodeInput = document.getElementById('forgotCodeInput');
  const forgotNewPassInput = document.getElementById('forgotNewPassInput');
  const forgotSendBtn = document.getElementById('forgotSendBtn');
  const forgotSaveBtn = document.getElementById('forgotSaveBtn');
  const forgotMessage = document.getElementById('forgotMessage');

  function showForgotMsg(text, type) {
    forgotMessage.className = `form-message ${type}`;
    forgotMessage.textContent = text;
    forgotMessage.classList.remove('hidden');
  }

  function showLoginView() {
    resetContainer.classList.add('hidden');
    loginForm.classList.remove('hidden');
    forgotTriggerWrap.classList.remove('hidden');
    forgotMessage.classList.add('hidden');
    if (modalTitle) modalTitle.textContent = 'Вход в Горницу';
    if (modalSub) modalSub.textContent = 'Введите почту и пароль (временный из 3 цифр или ваш постоянный)';
  }

  function showResetView() {
    loginForm.classList.add('hidden');
    forgotTriggerWrap.classList.add('hidden');
    loginMessage.classList.add('hidden');
    resetContainer.classList.remove('hidden');
    forgotRequestForm.classList.remove('hidden');
    forgotConfirmForm.classList.add('hidden');
    forgotMessage.classList.add('hidden');
    if (modalTitle) modalTitle.textContent = 'Восстановление пароля';
    if (modalSub) modalSub.textContent = 'Мы отправим 6-значный код на вашу почту (действует 10 минут)';
    if (loginEmailInput && loginEmailInput.value.trim()) {
      forgotEmailInput.value = loginEmailInput.value.trim();
    }
    forgotEmailInput.focus();
  }

  openForgotPassBtn.addEventListener('click', showResetView);
  backToLoginFormBtn.addEventListener('click', showLoginView);
  if (openLoginBtn) {
    openLoginBtn.addEventListener('click', showLoginView);
  }

  forgotRequestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = forgotEmailInput.value.trim().toLowerCase();
    if (!email) return;

    forgotSendBtn.disabled = true;
    forgotSendBtn.textContent = 'Отправляем код...';
    forgotMessage.classList.add('hidden');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        resetEmail = email;
        forgotRequestForm.classList.add('hidden');
        forgotConfirmForm.classList.remove('hidden');
        forgotCodeInput.value = '';
        forgotNewPassInput.value = '';
        if (modalSub) {
          modalSub.textContent = `Код отправлен на ${email}. Проверьте почту (и папку «Спам»).`;
        }
        forgotCodeInput.focus();
      } else {
        showForgotMsg(data.error || 'Не удалось отправить код. Попробуйте позже.', 'error');
      }
    } catch {
      showForgotMsg('Ошибка соединения с сервером.', 'error');
    } finally {
      forgotSendBtn.disabled = false;
      forgotSendBtn.textContent = 'Отправить код на почту';
    }
  });

  forgotConfirmForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = forgotCodeInput.value.trim();
    const password = forgotNewPassInput.value;

    if (!/^\d{6}$/.test(code)) {
      showForgotMsg('Введите ровно 6 цифр из письма.', 'error');
      return;
    }
    if (password.length < 8) {
      showForgotMsg('Новый пароль должен содержать минимум 8 символов.', 'error');
      return;
    }

    forgotSaveBtn.disabled = true;
    forgotSaveBtn.textContent = 'Сохраняем пароль...';
    forgotMessage.classList.add('hidden');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, code, password })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        showLoginView();
        if (loginEmailInput) loginEmailInput.value = resetEmail;
        if (loginPassInput) {
          loginPassInput.value = password;
          loginPassInput.focus();
        }
        loginMessage.className = 'form-message success';
        loginMessage.textContent = 'Пароль успешно изменён! Нажмите «Войти в Горницу».';
        loginMessage.classList.remove('hidden');
      } else {
        showForgotMsg(data.error || 'Неверный или просроченный код.', 'error');
      }
    } catch {
      showForgotMsg('Ошибка соединения с сервером.', 'error');
    } finally {
      forgotSaveBtn.disabled = false;
      forgotSaveBtn.textContent = 'Сохранить новый пароль';
    }
  });
});