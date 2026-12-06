/* === АВТОНОМНЫЙ МОДУЛЬ: УПРАВЛЕНИЕ ТЕКСТАМИ ДЕТЕКТИВА (admin-detektiv-texts.js) === */
(function () {
    const SERVER_CONTENT_KEY = 'detektiv_texts_json';

    const DEFAULT_DETEKTIV_TEXTS = {
        mainTitle: '🕵️‍♂️ Сыскное Бюро Детектива',
        mainSubtitle: 'Розыск вашей единственной родной половинки по всем уровням биополей и цвету крови',
        bonusTitle: '🎁 Премия +1000 монет на ваш счёт в Банке!',
        bonusText: 'Заполните личное досье для розыска вашей второй половинки (загрузите фото, укажите национальность, цвет крови и контакты) — и Детектив сразу переведёт 1000 монет на ваш банковский счёт!',
        photoEmptyText: '📸 Загрузите ваше фото для картотеки розыска',
        photoBtnText: '📂 Выбрать фотографию',
        photoHint: 'Фото автоматически уменьшается и адаптируется (до 10 шт., любые расширения и с телефона).',
        labelNationality: 'Национальность / Корни *',
        placeholderNationality: 'Укажите вашу национальность',
        labelBloodColor: 'Цвет крови (по п.11 Диагностики) *',
        bloodOptionsText: [
            'Красный (основной вид)',
            'Розовый (редкий вид)',
            'Голубой (ещё реже)',
            'Зелёный (очень редкий)',
            'Фиолетовый (очень редкий)'
        ].join('\n'),
        labelLocation: 'Город и Страна проживания *',
        placeholderLocation: 'Например: Льеж, Бельгия',
        labelVideo: '🎬 Ссылка на видео (YouTube, Rutube, VK, соцсети или облако)',
        placeholderVideo: 'Вставьте ссылку на видео (https://...)',
        videoPreviewText: '▶ Открыть и проверить загруженную видеоссылку',
        labelContact: 'Как с вами связаться, когда половинка найдётся (Телефон / Telegram / Email) *',
        placeholderContact: 'Ваш контакт (скрыт до момента взаимного согласия)',
        labelBio: 'О себе и кого вы ищете (увлечения, характер, пожелания)',
        placeholderBio: 'Напишите несколько тёплых слов для своей будущей половинки...',
        submitBtnText: '✒ Сохранить досье и получить 1000 монет',
        secondVisitTitle: '🕵️‍♂️ Послание от Главного Сыщика',
        secondVisitText: 'Ваша анкета уже принята в работу! Не тревожьте Детектива пустыми посещениями и вопросами — когда он отыщет вашу родную половинку, он сам пришлёт вам особое послание. Ступайте с миром!',
        successAlert: 'Поздравляем! Ваша анкета передана Детективу на розыск второй половинки.\n\nНа ваш счёт в Банке зачислена премия 1000 монет!'
    };

    let currentTexts = { ...DEFAULT_DETEKTIV_TEXTS };

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    async function loadTextsFromServer() {
        try {
            const res = await fetch('/api/content', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                const raw = data && data.texts && data.texts[SERVER_CONTENT_KEY];
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        currentTexts = { ...DEFAULT_DETEKTIV_TEXTS, ...parsed };
                    }
                }
            }
        } catch (e) {
            console.error('Ошибка загрузки текстов детектива:', e);
        }
    }

    async function saveTextsToServer(statusEl) {
        if (statusEl) {
            statusEl.style.color = '#5a3818';
            statusEl.textContent = 'Сохранение в базу данных…';
        }
        try {
            const res = await fetch('/api/admin/content', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({
                    category: 'texts',
                    key: SERVER_CONTENT_KEY,
                    value: JSON.stringify(currentTexts)
                })
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (statusEl) {
                statusEl.style.color = '#1b5e20';
                statusEl.textContent = '✔ Все тексты Детектива сохранены! Обновите страницу Детектива (Ctrl + F5).';
            }
        } catch (e) {
            if (statusEl) {
                statusEl.style.color = '#8b1e0b';
                statusEl.textContent = 'Ошибка сохранения: ' + e.message;
            }
        }
    }

    function fieldInput(id, label, value, isTextarea, rows) {
        if (isTextarea) {
            return `
                <div style="margin-bottom:12px;">
                    <label class="field-label" for="${id}">${label}</label>
                    <textarea id="${id}" class="content-field content-textarea" rows="${rows || 3}" style="min-height:${(rows || 3) * 26}px;">${escapeHtml(value)}</textarea>
                </div>
            `;
        }
        return `
            <div style="margin-bottom:12px;">
                <label class="field-label" for="${id}">${label}</label>
                <input type="text" id="${id}" class="content-field" value="${escapeHtml(value)}">
            </div>
        `;
    }

    function renderPanel(panel) {
        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                <div>
                    <h2 style="margin:0; color:#5a1807;">🕵️‍♂️ Тексты анкеты Детектива</h2>
                    <div style="font-size:13.5px; color:#5a3818; margin-top:2px;">
                        Заголовки, баннер благодарности, подписи полей, подсказки и пункты выпадающего списка
                    </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="action-btn" id="admDetTextsSaveTopBtn">💾 Сохранить все тексты</button>
                    <button type="button" class="action-btn danger" id="admDetTextsResetBtn">↺ Сбросить к стандартным</button>
                </div>
            </div>

            <div class="item-card">
                <h3 style="margin-top:0; color:#5a1807;">1. Шапка страницы и зелёный баннер</h3>
                ${fieldInput('dt_mainTitle', 'Главный заголовок страницы', currentTexts.mainTitle)}
                ${fieldInput('dt_mainSubtitle', 'Подзаголовок под главным заголовком', currentTexts.mainSubtitle)}
                ${fieldInput('dt_bonusTitle', 'Заголовок зелёного баннера', currentTexts.bonusTitle)}
                ${fieldInput('dt_bonusText', 'Текст зелёного баннера', currentTexts.bonusText, true, 3)}
            </div>

            <div class="item-card">
                <h3 style="margin-top:0; color:#5a1807;">2. Выпадающий список и поля анкеты</h3>
                ${fieldInput('dt_labelNationality', 'Заголовок поля «Национальность»', currentTexts.labelNationality)}
                ${fieldInput('dt_placeholderNationality', 'Подсказка внутри поля «Национальность»', currentTexts.placeholderNationality)}
                ${fieldInput('dt_labelBloodColor', 'Заголовок выпадающего списка «Цвет крови»', currentTexts.labelBloodColor)}
                ${fieldInput('dt_bloodOptionsText', 'Пункты выпадающего списка (каждый пункт с новой строки)', currentTexts.bloodOptionsText, true, 6)}
                ${fieldInput('dt_labelLocation', 'Заголовок поля «Город и Страна»', currentTexts.labelLocation)}
                ${fieldInput('dt_placeholderLocation', 'Подсказка внутри поля «Город и Страна»', currentTexts.placeholderLocation)}
                ${fieldInput('dt_labelVideo', 'Заголовок поля «Ссылка на видео»', currentTexts.labelVideo)}
                ${fieldInput('dt_placeholderVideo', 'Подсказка внутри поля «Ссылка на видео»', currentTexts.placeholderVideo)}
                ${fieldInput('dt_videoPreviewText', 'Текст ссылки предпросмотра видео', currentTexts.videoPreviewText)}
                ${fieldInput('dt_labelContact', 'Заголовок поля «Контакты»', currentTexts.labelContact)}
                ${fieldInput('dt_placeholderContact', 'Подсказка внутри поля «Контакты»', currentTexts.placeholderContact)}
                ${fieldInput('dt_labelBio', 'Заголовок поля «О себе»', currentTexts.labelBio)}
                ${fieldInput('dt_placeholderBio', 'Подсказка внутри поля «О себе»', currentTexts.placeholderBio)}
            </div>

            <div class="item-card">
                <h3 style="margin-top:0; color:#5a1807;">3. Блок фото, кнопка отправки и повторный визит</h3>
                ${fieldInput('dt_photoEmptyText', 'Надпись в пустой рамке фото', currentTexts.photoEmptyText)}
                ${fieldInput('dt_photoBtnText', 'Надпись на кнопке выбора фото', currentTexts.photoBtnText)}
                ${fieldInput('dt_photoHint', 'Подсказка под счётчиком фото', currentTexts.photoHint, true, 2)}
                ${fieldInput('dt_submitBtnText', 'Надпись на зелёной кнопке сохранения анкеты', currentTexts.submitBtnText)}
                ${fieldInput('dt_successAlert', 'Всплывающее сообщение после сохранения анкеты', currentTexts.successAlert, true, 3)}
                ${fieldInput('dt_secondVisitTitle', 'Заголовок при повторном входе к Детективу', currentTexts.secondVisitTitle)}
                ${fieldInput('dt_secondVisitText', 'Текст при повторном входе к Детективу', currentTexts.secondVisitText, true, 3)}

                <div style="margin-top:14px; display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <button type="button" class="action-btn" id="admDetTextsSaveBottomBtn">💾 Сохранить все тексты</button>
                    <div class="content-status" id="admDetTextsStatus" style="margin:0;"></div>
                </div>
            </div>
        `;

        const statusEl = document.getElementById('admDetTextsStatus');

        function collectAndSave() {
            Object.keys(DEFAULT_DETEKTIV_TEXTS).forEach((key) => {
                const el = document.getElementById('dt_' + key);
                if (el) currentTexts[key] = el.value;
            });
            saveTextsToServer(statusEl);
        }

        document.getElementById('admDetTextsSaveTopBtn').onclick = collectAndSave;
        document.getElementById('admDetTextsSaveBottomBtn').onclick = collectAndSave;

        document.getElementById('admDetTextsResetBtn').onclick = () => {
            if (!confirm('Сбросить все тексты страницы Детектива к стандартным значениям?')) return;
            currentTexts = { ...DEFAULT_DETEKTIV_TEXTS };
            renderPanel(panel);
            saveTextsToServer(document.getElementById('admDetTextsStatus'));
        };
    }

    function mountAdminDetektivTextsTab() {
        const tabsRow = document.querySelector('.tabs-row');
        const adminScroll = document.querySelector('main.admin-scroll') || document.querySelector('.admin-scroll');
        if (!tabsRow || !adminScroll || document.getElementById('admTabDetektivTexts')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tab-btn';
        btn.id = 'admTabDetektivTexts';
        btn.innerHTML = '🕵️‍♂️ Тексты Детектива';

        const firstDiv = tabsRow.querySelector(':scope > div');
        if (firstDiv) {
            tabsRow.insertBefore(btn, firstDiv);
        } else {
            tabsRow.appendChild(btn);
        }

        const panel = document.createElement('div');
        panel.className = 'admin-panel';
        panel.id = 'panelDetektivTexts';
        adminScroll.appendChild(panel);

        let loaded = false;
        async function openTab() {
            if (typeof window.switchAdminTab === 'function') {
                window.switchAdminTab('detektivTexts');
            } else {
                document.querySelectorAll('.tabs-row .tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                panel.classList.add('active');
            }
            if (!loaded) {
                panel.innerHTML = '<div style="padding:14px;">Загрузка текстов Детектива…</div>';
                await loadTextsFromServer();
                loaded = true;
            }
            renderPanel(panel);
        }

        btn.onclick = openTab;

        if (sessionStorage.getItem('GORNITSA_ADMIN_TAB') === 'detektivTexts') {
            openTab();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountAdminDetektivTextsTab);
    } else {
        mountAdminDetektivTextsTab();
    }
})();
