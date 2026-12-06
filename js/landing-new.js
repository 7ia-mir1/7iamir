document.addEventListener('DOMContentLoaded', () => {
  const SITE_URL = 'https://mirasvet.com/';
  const SHARE_TITLE = 'Мирасвет — Узнайте код вашей второй половинки';
  const SHARE_TEXT = 'Авторская система Ковалёва: точный расчёт второй половинки по дате рождения и анонимное общение по ID.';

  let selectedBirthDate = '';
  let pendingEmail = '';
  let selectedGender = 'man';

  // Элементы пошаговой воронки
  const step1 = document.getElementById('step1');
  const step2 = document.getElementById('step2');
  const step3 = document.getElementById('step3');
  const step1Form = document.getElementById('step1Form');
  const step2Form = document.getElementById('step2Form');
  const step3Form = document.getElementById('step3Form');
  const genderSelect = document.getElementById('genderSelect');
  const birthDateInput = document.getElementById('birthDateInput');
  const regEmailInput = document.getElementById('regEmailInput');
  const regCodeInput = document.getElementById('regCodeInput');
  const regSubmitBtn = document.getElementById('regSubmitBtn');
  const verifySubmitBtn = document.getElementById('verifySubmitBtn');
  const regMessage = document.getElementById('regMessage');
  const verifyMessage = document.getElementById('verifyMessage');
  const verifyHint = document.getElementById('verifyHint');
  const teaserBox = document.getElementById('teaserBox');
  const backToStep1 = document.getElementById('backToStep1');
  const backToStep2 = document.getElementById('backToStep2');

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

  function showMessage(el, text, type, extraHtml = '') {
    el.className = `form-message ${type}`;
    el.innerHTML = text + extraHtml;
    el.classList.remove('hidden');
  }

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

  // ШАГ 1 -> ШАГ 2 (пол + дата рождения -> тизер + запрос почты)
  step1Form.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawDate = birthDateInput.value;
    if (!rawDate) return;

    selectedGender = genderSelect && genderSelect.value === 'woman' ? 'woman' : 'man';
    selectedBirthDate = rawDate;
    const [year, month, day] = rawDate.split('-');
    const formatted = `${day}.${month}.${year}`;
    const genderText = selectedGender === 'woman' ? 'Женщина' : 'Мужчина';

    teaserBox.innerHTML = `
      <strong>Данные приняты: ${genderText}, ${formatted}</strong><br />
      Основа расчёта готова. Внутри Горницы вас уже ждут два подарка:
      код вашей второй половинки и неожиданный сюрприз.
    `;

    step1.classList.add('hidden');
    step3.classList.add('hidden');
    step2.classList.remove('hidden');
    regEmailInput.focus();
  });

  backToStep1.addEventListener('click', () => {
    step2.classList.add('hidden');
    step3.classList.add('hidden');
    step1.classList.remove('hidden');
    regMessage.classList.add('hidden');
  });

  backToStep2.addEventListener('click', () => {
    step3.classList.add('hidden');
    step2.classList.remove('hidden');
    verifyMessage.classList.add('hidden');
  });

  // ШАГ 2: Отправка почты в worker.js -> получение 6-значного кода на email
  step2Form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = regEmailInput.value.trim().toLowerCase();
    if (!email) return;

    regSubmitBtn.disabled = true;
    regSubmitBtn.textContent = 'Отправляем код...';
    regMessage.classList.add('hidden');

    const bonusDraft = {
      gender: selectedGender,
      birthDate: selectedBirthDate,
      self_birth_date: selectedBirthDate,
      giftsReadyInIzba: true
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          bonus_draft: bonusDraft
        })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && (data.step === 'verify' || res.status === 202)) {
        pendingEmail = email;
        verifyHint.textContent = `Мы отправили 6-значный код на ${email} (проверьте также папку «Спам»). Введите его ниже, чтобы сразу войти в Горницу.`;
        step2.classList.add('hidden');
        step3.classList.remove('hidden');
        regCodeInput.value = '';
        regCodeInput.focus();
      } else if (res.status === 409) {
        showMessage(
          regMessage,
          'Эта почта уже зарегистрирована в Мирасвете.',
          'error',
          `<br /><button type="button" class="inline-switch-btn" id="switchToLoginBtn">Войти с этой почтой</button>`
        );
        document.getElementById('switchToLoginBtn').addEventListener('click', () => {
          // Сбрасываем окно входа из режима восстановления пароля в обычный вход
          const resetFlow = document.getElementById('passwordResetFlow');
          const forgotWrap = document.getElementById('openForgotPassBtn')?.parentElement;
          const modalTitle = document.getElementById('loginModalTitle');
          const modalSub = loginModal.querySelector('.modal-sub');
          if (resetFlow) resetFlow.classList.add('hidden');
          if (forgotWrap) forgotWrap.classList.remove('hidden');
          loginForm.classList.remove('hidden');
          if (modalTitle) modalTitle.textContent = 'Вход в Горницу';
          if (modalSub) modalSub.textContent = 'Введите пароль для этой почты (временный из 3 цифр из письма или ваш постоянный)';

          loginEmailInput.value = email;
          loginPassInput.value = '';
          loginMessage.classList.add('hidden');
          openModal(loginModal);
          setTimeout(() => loginPassInput.focus(), 50);
        });
      } else {
        showMessage(regMessage, data.error || 'Не удалось отправить письмо. Попробуйте ещё раз.', 'error');
      }
    } catch {
      showMessage(regMessage, 'Ошибка соединения с сервером.', 'error');
    } finally {
      regSubmitBtn.disabled = false;
      regSubmitBtn.textContent = 'Отправить';
    }
  });

  // ШАГ 3: Подтверждение 6-значного кода -> автоматический вход в Горницу
  step3Form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = regCodeInput.value.trim();
    if (!/^\d{6}$/.test(code)) {
      showMessage(verifyMessage, 'Введите ровно 6 цифр из письма.', 'error');
      return;
    }

    verifySubmitBtn.disabled = true;
    verifySubmitBtn.textContent = 'Открываем Горницу...';
    verifyMessage.classList.add('hidden');

    const bonusDraft = {
      gender: selectedGender,
      birthDate: selectedBirthDate,
      self_birth_date: selectedBirthDate,
      giftsReadyInIzba: true
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: pendingEmail,
          code,
          bonus_draft: bonusDraft
        })
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        try {
          const payload = {
            gender: selectedGender,
            birthDate: selectedBirthDate,
            self_birth_date: selectedBirthDate,
            giftsReadyInIzba: true
          };
          if (selectedBirthDate) {
            localStorage.setItem('mirasvet_birth_date', selectedBirthDate);
          }
          localStorage.setItem('mirasvet_gender', selectedGender);
          localStorage.setItem('GORNITSA_FIRST_VISIT_BONUS', JSON.stringify(payload));
          sessionStorage.setItem('GORNITSA_FIRST_VISIT_BONUS', JSON.stringify(payload));
        } catch {}

        const passNote = data.generated_password
          ? ` Ваш временный пароль: <strong>${data.generated_password}</strong> (также отправлен на почту).`
          : '';
        showMessage(
          verifyMessage,
          `Почта подтверждена!${passNote} Переходим в вашу Горницу...`,
          'success'
        );
        setTimeout(() => {
          window.location.href = data.redirect_url || '/index.html?loc=izba&bonus_gifts=1';
        }, 1200);
      } else {
        showMessage(verifyMessage, data.error || 'Неверный код подтверждения.', 'error');
      }
    } catch {
      showMessage(verifyMessage, 'Ошибка соединения с сервером.', 'error');
    } finally {
      verifySubmitBtn.disabled = false;
      verifySubmitBtn.textContent = 'Войти в Горницу';
    }
  });

  // ВХОД ПО ПОЧТЕ И ПАРОЛЮ
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginEmailInput.value.trim().toLowerCase();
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
        const params = new URLSearchParams(window.location.search);
        const nextUrl = params.get('next');
        window.location.href = (nextUrl && nextUrl.startsWith('/')) ? nextUrl : '/';
      } else {
        const errText = data.error || 'Неверная почта или пароль.';
        showMessage(
          loginMessage,
          errText,
          'error',
          `<br /><button type="button" class="inline-switch-btn" id="loginQuickForgotBtn">Получить код на почту и сменить пароль</button>`
        );
        document.getElementById('loginQuickForgotBtn').addEventListener('click', () => {
          const forgotBtn = document.getElementById('openForgotPassBtn');
          if (forgotBtn) forgotBtn.click();
        });
      }
    } catch {
      showMessage(loginMessage, 'Ошибка соединения с сервером.', 'error');
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Войти в Горницу';
    }
  });

  // КНОПКА «ПОДЕЛИТЬСЯ»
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
