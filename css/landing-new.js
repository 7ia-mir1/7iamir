document.addEventListener('DOMContentLoaded', () => {
  const SITE_URL = 'https://mirasvet.com/';
  const SHARE_TITLE = 'Мирасвет — Узнайте код вашей второй половинки';
  const SHARE_TEXT = 'Авторская система Ковалёва: расчёт совместимости по дате рождения и анонимное общение по ID.';

  let selectedBirthDate = '';

  // Элементы 2-шаговой воронки
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const step1Form = document.getElementById('step1Form');
  const step2Form = document.getElementById('step2Form');
  const birthDateInput = document.getElementById('birthDateInput');
  const regEmailInput = document.getElementById('regEmailInput');
  const regSubmitBtn = document.getElementById('regSubmitBtn');
  const regMessage = document.getElementById('regMessage');
  const teaserBox = document.getElementById('teaserBox');
  const backToStep1 = document.getElementById('backToStep1');

  // Элементы модалок
  const loginModal = document.getElementById('loginModal');
  const shareModal = document.getElementById('shareModal');
  const openLoginBtn = document.getElementById('openLoginBtn');
  const openShareBtn = document.getElementById('openShareBtn');
  const loginForm = document.getElementById('loginForm');
  const loginEmailInput = document.getElementById('loginEmailInput');
  const loginPassInput = document.getElementById('loginPassInput');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');
  const loginMessage = document.getElementById('loginMessage');

  // Вспомогательная функция: показать сообщение
  function showMessage(el, text, type, extraHtml = '') {
    el.className = `form-message ${type}`;
    el.innerHTML = text + extraHtml;
    el.classList.remove('hidden');
  }

  // Открытие / закрытие модальных окон
  function openModal(modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modal) {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [loginModal, shareModal].forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal(modal);
    });
  });

  openLoginBtn.addEventListener('click', () => openModal(loginModal));

  // ШАГ 1 -> ШАГ 2 (формируем мгновенный тизер без перезагрузки)
  step1Form.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawDate = birthDateInput.value;
    if (!rawDate) return;

    selectedBirthDate = rawDate;
    const [year, month, day] = rawDate.split('-');
    const formatted = `${day}.${month}.${year}`;

    teaserBox.innerHTML = `
      <strong>Дата принята: ${formatted}</strong><br />
      Базовый профиль совместимости сформирован. Внутри Избы вас ждут два подарка:
      точный расчёт координат второй половинки и сверка совместимости с интересующим человеком.
    `;

    step1.classList.add('hidden');
    step2.classList.remove('hidden');
    regEmailInput.focus();
  });

  backToStep1.addEventListener('click', () => {
    step2.classList.add('hidden');
    step1.classList.remove('hidden');
    regMessage.classList.add('hidden');
  });

  // ШАГ 2: Отправка регистрации в ваш воркер
  step2Form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = regEmailInput.value.trim();
    if (!email) return;

    regSubmitBtn.disabled = true;
    regSubmitBtn.textContent = 'Отправляем код...';
    regMessage.classList.add('hidden');

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          birthDate: selectedBirthDate
        })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        showMessage(
          regMessage,
          'Письмо с паролем из 3 цифр отправлено на вашу почту (проверьте также папку «Спам»).',
          'success'
        );
      } else if (res.status === 409) {
        // Пользователь уже зарегистрирован — сразу даём удобную кнопку входа
        showMessage(
          regMessage,
          'Эта почта уже зарегистрирована в Мирасвете.',
          'error',
          `<br /><button type="button" class="inline-switch-btn" id="switchToLoginBtn">Войти с этой почтой</button>`
        );
        document.getElementById('switchToLoginBtn').addEventListener('click', () => {
          loginEmailInput.value = email;
          openModal(loginModal);
          loginPassInput.focus();
        });
      } else {
        showMessage(regMessage, data.error || 'Не удалось отправить письмо. Попробуйте ещё раз.', 'error');
      }
    } catch {
      showMessage(regMessage, 'Ошибка соединения с сервером.', 'error');
    } finally {
      regSubmitBtn.disabled = false;
      regSubmitBtn.textContent = 'Получить код входа';
    }
  });

  // ВХОД ПО ПОЧТЕ И ПАРОЛЮ
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginEmailInput.value.trim();
    const password = loginPassInput.value.trim();

    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = 'Входим...';
    loginMessage.classList.add('hidden');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        window.location.href = '/';
      } else {
        showMessage(loginMessage, data.error || 'Неверная почта или пароль.', 'error');
      }
    } catch {
      showMessage(loginMessage, 'Ошибка соединения с сервером.', 'error');
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Войти в Избу';
    }
  });

  // КНОПКА «ПОДЕЛИТЬСЯ» (нативное меню на телефоне + список на компьютере)
  const encodedUrl = encodeURIComponent(SITE_URL);
  const encodedText = encodeURIComponent(`${SHARE_TITLE} — ${SHARE_TEXT}`);

  document.getElementById('shareFacebook').href = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
  document.getElementById('shareWhatsApp').href = `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`;
  document.getElementById('shareTelegram').href = `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
  document.getElementById('shareViber').href = `viber://forward?text=${encodedText}%20${encodedUrl}`;
  document.getElementById('shareVK').href = `https://vk.com/share.php?url=${encodedUrl}&title=${encodeURIComponent(SHARE_TITLE)}`;
  document.getElementById('shareOK').href = `https://connect.ok.ru/offer?url=${encodedUrl}&title=${encodeURIComponent(SHARE_TITLE)}`;

  openShareBtn.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SITE_URL });
        return;
      } catch {
        // Пользователь закрыл системное меню — ничего не делаем
        return;
      }
    }
    openModal(shareModal);
  });

  const copyLinkBtn = document.getElementById('copyLinkBtn');
  const copyStatus = document.getElementById('copyStatus');

  copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      copyStatus.classList.remove('hidden');
      setTimeout(() => copyStatus.classList.add('hidden'), 2500);
    } catch {
      copyStatus.textContent = `Скопируйте вручную: ${SITE_URL}`;
      copyStatus.classList.remove('hidden');
    }
  });
});