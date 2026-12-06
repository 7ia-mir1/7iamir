/* === ОСНОВНОЙ МОДУЛЬ ЛОГИКИ АДМИН-ПАНЕЛИ (admin-core.js) === */
const PROFILE_KEY = 'GORNITSA_DETECTIVE_PROFILE_V1';
const MATCHES_KEY = 'GORNITSA_ADMIN_MATCHES_V1';
const SITE_STATIC_ASSET_BYTES = 85167823;
const SITE_STATIC_ASSET_COUNT = 188;

const DEFAULT_GYPSY_TEXTS = {
    pageTitle: '🔮 Цыганка Рада',
    pageSubtitle: 'Позолоти ручку 1 монеткой — узнай о жизни со своей второй половинкой!',
    heading: '«Позолоти ручку одной монеткой, милый человек!»',
    introSpeech: '«Позолоти ручкой, 1 монетку, — скажу тебе, как ты будешь жить со своей второй половинкой и подскажу, среди кого искать тебе её, и кто поможет тебе в нашей волшебной стране!»',
    payBtnText: '🪙 Позолотить ручку (1 монета)',
    bloodPrompt: '«Но скажу тебе много больше, если узнаешь себя из четырёх моих вопросов, кто ты из них:»',
    bloodSkippedSpeech: '«Не охоч ты размышлять, мил человек, а потому не всё тебе скажу... но, запомни, что вы одной группы крови, и, слушай:»',
    bloodPickedSpeech: '«У обоих вас одна группа крови ({blood}-я) — слушай же, как сложится ваша жизнь:»',
    detectiveBanner: '🕵️‍♂️ Вторую половинку ищет наш местный детектив',
    detectiveBtnText: '🕵️‍♂️ Перейти к анкете Детектива на Площади'
};

const expandedMediaCats = { gramophone: true, bayun: false, mirror: false, cinema: false };

function switchAdminTab(tab) {
    document.querySelectorAll('.tabs-row .tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.admin-panel').forEach(panel => {
        panel.classList.remove('active');
        panel.style.display = '';
    });

    const cap = tab.charAt(0).toUpperCase() + tab.slice(1);
    const btn = document.getElementById(`admTab${cap}`);
    const panel = document.getElementById(`panel${cap}`);
    if (btn) btn.classList.add('active');
    if (panel) panel.classList.add('active');
    sessionStorage.setItem('GORNITSA_ADMIN_TAB', tab);
}

/* === СИНХРОНИЗАЦИЯ TEXTAREA С ВИЗУАЛЬНЫМ РЕДАКТОРОМ === */
function setFieldValueWithRichSync(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    const strVal = val == null ? '' : String(val);
    el.value = strVal;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));

    // Если admin-rich-editor.js уже обернул textarea в визуальный редактор — обновляем его содержимое напрямую
    const syncEditable = () => {
        const parent = el.parentElement;
        if (!parent) return;
        const editable = parent.querySelector('[contenteditable="true"]');
        if (editable && editable.innerHTML !== strVal) {
            editable.innerHTML = strVal;
        }
    };
    syncEditable();
    setTimeout(syncEditable, 120);
    setTimeout(syncEditable, 400);
}

/* === ПРЕОБРАЗОВАНИЕ ПОЛОСОК-АККОРДЕОНОВ В ЕДИНЫЕ КНОПКИ-ВКЛАДКИ === */
(function initAccordionToTabsNormalizer() {
    let extCounter = 0;

    function isProtectedContainer(el) {
        if (!el || el.nodeType !== 1) return true;
        return (
            el.classList.contains('admin-panel') ||
            el.classList.contains('top-row') ||
            el.classList.contains('stats-bar') ||
            el.classList.contains('organizer-nav-box') ||
            el.dataset.tabified === '1'
        );
    }

    function convertAccordionModule(wrap, toggleBtn, innerPanel) {
        const tabsRow = document.querySelector('.tabs-row');
        const adminScroll = document.querySelector('main.admin-scroll') || document.body;
        if (!tabsRow || !wrap || !toggleBtn || !innerPanel) return;
        if (wrap.dataset.tabified === '1') return;

        wrap.dataset.tabified = '1';
        extCounter += 1;

        const rawKey = (wrap.id || toggleBtn.id || ('mod' + extCounter)).replace(/[^a-zA-Z0-9_]/g, '');
        const tabKey = 'ext_' + rawKey;
        const capKey = tabKey.charAt(0).toUpperCase() + tabKey.slice(1);

        // Создаём аккуратную кнопку-вкладку в верхнем ряду
        const newBtn = document.createElement('button');
        newBtn.type = 'button';
        newBtn.className = 'tab-btn';
        newBtn.id = 'admTab' + capKey;
        newBtn.innerHTML = toggleBtn.innerHTML.trim();
        tabsRow.appendChild(newBtn);

        // Создаём стандартную панель под вкладками и переносим туда модуль без потери обработчиков
        const panelBox = document.createElement('div');
        panelBox.className = 'admin-panel ext-module-panel';
        panelBox.id = 'panel' + capKey;

        toggleBtn.style.display = 'none';
        wrap.style.margin = '0';
        innerPanel.style.marginTop = '0';

        panelBox.appendChild(wrap);
        adminScroll.appendChild(panelBox);

        newBtn.onclick = () => {
            switchAdminTab(tabKey);
            if (getComputedStyle(innerPanel).display === 'none') {
                toggleBtn.click();
            }
        };

        // Если этот раздел был открыт до перезагрузки — восстанавливаем его
        if (sessionStorage.getItem('GORNITSA_ADMIN_TAB') === tabKey) {
            newBtn.click();
        }
    }

    function scanAndConvertModules() {
        const tabsRow = document.querySelector('.tabs-row');
        const adminScroll = document.querySelector('main.admin-scroll');
        const roots = [tabsRow, adminScroll].filter(Boolean);

        roots.forEach(root => {
            const children = Array.from(root.children);
            children.forEach(child => {
                if (isProtectedContainer(child)) return;

                // Вариант 1: обёртка <div> с кнопкой и скрытой панелью внутри (как admin-beggar.js и др.)
                if (child.tagName === 'DIV') {
                    const directBtn = Array.from(child.children).find(c => c.tagName === 'BUTTON');
                    const directPanel = Array.from(child.children).find(c => c.tagName === 'DIV');
                    if (directBtn && directPanel) {
                        convertAccordionModule(child, directBtn, directPanel);
                    }
                    return;
                }

                // Вариант 2: отдельная кнопка (не .tab-btn) + соседний <div>
                if (child.tagName === 'BUTTON' && !child.classList.contains('tab-btn')) {
                    const nextEl = child.nextElementSibling;
                    if (nextEl && nextEl.tagName === 'DIV' && !isProtectedContainer(nextEl)) {
                        const syntheticWrap = document.createElement('div');
                        syntheticWrap.id = nextEl.id ? (nextEl.id + '_wrap') : ('modWrap_' + (extCounter + 1));
                        syntheticWrap.appendChild(child);
                        syntheticWrap.appendChild(nextEl);
                        convertAccordionModule(syntheticWrap, child, nextEl);
                    }
                }
            });
        });
    }

    function startWatcher() {
        scanAndConvertModules();
        const tabsRow = document.querySelector('.tabs-row');
        const adminScroll = document.querySelector('main.admin-scroll');
        const observer = new MutationObserver(() => scanAndConvertModules());
        if (tabsRow) observer.observe(tabsRow, { childList: true });
        if (adminScroll) observer.observe(adminScroll, { childList: true });

        [100, 300, 700, 1500].forEach(ms => setTimeout(scanAndConvertModules, ms));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startWatcher);
    } else {
        startWatcher();
    }
})();

/* === ЦЫГАНКА И СТАРТОВЫЙ БОНУС === */
async function loadGypsyAndCoinsSettings() {
    let texts = { ...DEFAULT_GYPSY_TEXTS };
    let welcomeCoins = 1000;
    try {
        const res = await fetch('/api/content', { cache: 'no-store' });
        if (res.ok) {
            const data = await res.json();
            if (data.texts && data.texts.gypsy_texts_json) {
                texts = { ...DEFAULT_GYPSY_TEXTS, ...JSON.parse(data.texts.gypsy_texts_json) };
            }
            if (data.texts && data.texts.soulmate_config_json) {
                const cfg = JSON.parse(data.texts.soulmate_config_json);
                if (Number.isFinite(Number(cfg.welcomeCoins))) welcomeCoins = Number(cfg.welcomeCoins);
            }
        }
    } catch (e) {}

    setFieldValueWithRichSync('admWelcomeCoins', welcomeCoins);
    setFieldValueWithRichSync('gypAdmPageTitle', texts.pageTitle);
    setFieldValueWithRichSync('gypAdmPageSubtitle', texts.pageSubtitle);
    setFieldValueWithRichSync('gypAdmHeading', texts.heading);
    setFieldValueWithRichSync('gypAdmPayBtn', texts.payBtnText);
    setFieldValueWithRichSync('gypAdmIntroSpeech', texts.introSpeech);
    setFieldValueWithRichSync('gypAdmBloodPrompt', texts.bloodPrompt);
    setFieldValueWithRichSync('gypAdmBloodPicked', texts.bloodPickedSpeech);
    setFieldValueWithRichSync('gypAdmBloodSkipped', texts.bloodSkippedSpeech);
    setFieldValueWithRichSync('gypAdmDetBanner', texts.detectiveBanner);
    setFieldValueWithRichSync('gypAdmDetBtn', texts.detectiveBtnText);
}

async function saveWelcomeCoinsSetting() {
    const st = document.getElementById('welcomeCoinsStatus');
    const val = Math.max(0, Math.round(Number(document.getElementById('admWelcomeCoins').value) || 0));
    st.textContent = 'Сохранение…';
    try {
        let existing = {};
        const rGet = await fetch('/api/content', { cache: 'no-store' });
        if (rGet.ok) {
            const d = await rGet.json();
            if (d.texts && d.texts.soulmate_config_json) existing = JSON.parse(d.texts.soulmate_config_json);
        }
        existing.welcomeCoins = val;
        const res = await fetch('/api/admin/content', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: 'texts', key: 'soulmate_config_json', value: JSON.stringify(existing) })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        st.textContent = `✔ Сохранено: новым пользователям будет начисляться ${val} монет.`;
    } catch (e) {
        st.textContent = 'Ошибка сохранения: ' + e.message;
    }
}

async function saveGypsyTextsFromAdmin() {
    const st = document.getElementById('gypsyTextsStatus');
    st.textContent = 'Сохранение…';
    const payload = {
        pageTitle: document.getElementById('gypAdmPageTitle').value.trim(),
        pageSubtitle: document.getElementById('gypAdmPageSubtitle').value.trim(),
        heading: document.getElementById('gypAdmHeading').value.trim(),
        payBtnText: document.getElementById('gypAdmPayBtn').value.trim(),
        introSpeech: document.getElementById('gypAdmIntroSpeech').value.trim(),
        bloodPrompt: document.getElementById('gypAdmBloodPrompt').value.trim(),
        bloodPickedSpeech: document.getElementById('gypAdmBloodPicked').value.trim(),
        bloodSkippedSpeech: document.getElementById('gypAdmBloodSkipped').value.trim(),
        detectiveBanner: document.getElementById('gypAdmDetBanner').value.trim(),
        detectiveBtnText: document.getElementById('gypAdmDetBtn').value.trim()
    };
    try {
        const res = await fetch('/api/admin/content', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: 'texts', key: 'gypsy_texts_json', value: JSON.stringify(payload) })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        st.textContent = '✔ Тексты Цыганки сохранены в базе и уже работают на сайте.';
    } catch (e) {
        st.textContent = 'Ошибка сохранения: ' + e.message;
    }
}

function resetGypsyTextsToDefault() {
    if (!confirm('Сбросить тексты Цыганки к стандартным?')) return;
    setFieldValueWithRichSync('gypAdmPageTitle', DEFAULT_GYPSY_TEXTS.pageTitle);
    setFieldValueWithRichSync('gypAdmPageSubtitle', DEFAULT_GYPSY_TEXTS.pageSubtitle);
    setFieldValueWithRichSync('gypAdmHeading', DEFAULT_GYPSY_TEXTS.heading);
    setFieldValueWithRichSync('gypAdmPayBtn', DEFAULT_GYPSY_TEXTS.payBtnText);
    setFieldValueWithRichSync('gypAdmIntroSpeech', DEFAULT_GYPSY_TEXTS.introSpeech);
    setFieldValueWithRichSync('gypAdmBloodPrompt', DEFAULT_GYPSY_TEXTS.bloodPrompt);
    setFieldValueWithRichSync('gypAdmBloodPicked', DEFAULT_GYPSY_TEXTS.bloodPickedSpeech);
    setFieldValueWithRichSync('gypAdmBloodSkipped', DEFAULT_GYPSY_TEXTS.bloodSkippedSpeech);
    setFieldValueWithRichSync('gypAdmDetBanner', DEFAULT_GYPSY_TEXTS.detectiveBanner);
    setFieldValueWithRichSync('gypAdmDetBtn', DEFAULT_GYPSY_TEXTS.detectiveBtnText);
    saveGypsyTextsFromAdmin();
}

/* === МЕДИАТЕКА === */
function toggleAdminMediaAccordion(cat) {
    expandedMediaCats[cat] = !expandedMediaCats[cat];
    renderAdminMediaSection();
}

function renderAdminMediaSection() {
    const container = document.getElementById('adminMediaCategoriesContainer');
    if (!container || !window.GornitsaMedia || !window.GornitsaMedia.library) return;
    const categories = [
        { key: 'gramophone', icon: '📻', name: 'Граммофон — Музыка' },
        { key: 'bayun', icon: '🐈', name: 'Кот Баюн — Песни' },
        { key: 'mirror', icon: '🪞', name: 'Волшебное зеркало — Клипы' },
        { key: 'cinema', icon: '🎬', name: 'Кинотеатр «Иллюзионъ»' }
    ];
    container.innerHTML = '';
    categories.forEach(cat => {
        const list = GornitsaMedia.library[cat.key] || [];
        const activeCount = list.filter(x => !x.disabled).length;
        const vol = GornitsaMedia.getVolume(cat.key);
        const isOpen = Boolean(expandedMediaCats[cat.key]);

        const card = document.createElement('div');
        card.className = 'item-card';
        const itemsHTML = list.length === 0
            ? '<div style="padding:10px; color:#6a4928;">Список пуст.</div>'
            : list.map((item, idx) => `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border-radius:8px; background:${item.disabled ? 'rgba(139,30,11,0.08)' : 'rgba(139,90,43,0.09)'}; border:1px solid #8b5a2b; margin-bottom:6px; flex-wrap:wrap;">
                    <div style="flex:1; min-width:180px;">
                        <b style="text-decoration:${item.disabled ? 'line-through' : 'none'};">${idx + 1}. ${item.title}</b>
                    </div>
                    <div style="display:flex; gap:5px; flex-wrap:wrap;">
                        <button class="action-btn gold" ${idx === 0 ? 'disabled' : ''} onclick="adminMoveMedia('${cat.key}', ${idx}, -1)">⬆</button>
                        <button class="action-btn gold" ${idx === list.length - 1 ? 'disabled' : ''} onclick="adminMoveMedia('${cat.key}', ${idx}, 1)">⬇</button>
                        <button class="action-btn ${item.disabled ? 'danger' : ''}" onclick="adminToggleDisableMedia('${cat.key}', ${idx})">${item.disabled ? 'Включить' : 'Скрыть'}</button>
                        <button class="action-btn" onclick="GornitsaMedia.openPlayerModal('${cat.key}', ${idx})">▶</button>
                        <button class="action-btn danger" onclick="adminDeleteMedia('${cat.key}', ${idx})">🗑</button>
                    </div>
                </div>`).join('');

        card.innerHTML = `
            <div onclick="toggleAdminMediaAccordion('${cat.key}')" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; gap:10px;">
                <div>
                    <b style="font-size:17px; color:#5a1807;">${cat.icon} ${cat.name}</b>
                    <div style="font-size:13px; color:#5a3818;">Активных: ${activeCount}/${list.length} • Громкость: ${vol}%</div>
                </div>
                <button class="action-btn gold" type="button" style="pointer-events:none;">${isOpen ? 'Свернуть ▲' : 'Открыть ▼'}</button>
            </div>
            <div style="display:${isOpen ? 'block' : 'none'}; margin-top:12px; padding-top:12px; border-top:1px dashed #8b5a2b;">
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
                    <b>🔊 Звук:</b>
                    <input type="range" min="0" max="100" value="${vol}" oninput="adminChangeVolume('${cat.key}', this.value, 'admVolLbl_${cat.key}')">
                    <b id="admVolLbl_${cat.key}">${vol}%</b>
                </div>
                <div class="form-grid-2" style="margin-bottom:12px;">
                    <div style="background:#f9f1e1; border:1px solid #8b5a2b; border-radius:8px; padding:10px;">
                        <b>📂 С компьютера</b>
                        <input type="text" id="fileTitle_${cat.key}" class="content-field" placeholder="Название" style="margin:6px 0;">
                        <input type="file" id="fileInput_${cat.key}" accept="audio/*,video/*" style="margin-bottom:6px; width:100%;">
                        <button class="action-btn" onclick="adminUploadLocalFile('${cat.key}')">📥 Загрузить</button>
                    </div>
                    <div style="background:#f9f1e1; border:1px solid #8b5a2b; border-radius:8px; padding:10px;">
                        <b>🔗 По ссылке</b>
                        <input type="text" id="urlTitle_${cat.key}" class="content-field" placeholder="Название" style="margin:6px 0;">
                        <input type="text" id="urlInput_${cat.key}" class="content-field" placeholder="https://..." style="margin-bottom:6px;">
                        <button class="action-btn" onclick="adminAddMediaUrl('${cat.key}')">+ Добавить</button>
                    </div>
                </div>
                ${itemsHTML}
            </div>`;
        container.appendChild(card);
    });
}

function adminChangeVolume(cat, val, labelId) {
    GornitsaMedia.setVolume(cat, val);
    const el = document.getElementById(labelId);
    if (el) el.textContent = Math.round(val) + '%';
}
async function adminUploadLocalFile(cat) {
    const fileInp = document.getElementById('fileInput_' + cat);
    const titleInp = document.getElementById('fileTitle_' + cat);
    const file = fileInp && fileInp.files && fileInp.files[0];
    if (!file) { alert('Выберите файл!'); return; }
    await GornitsaMedia.addUploadedFile(cat, file, titleInp ? titleInp.value.trim() : '');
    fileInp.value = '';
    if (titleInp) titleInp.value = '';
    renderAdminMediaSection();
}
function adminAddMediaUrl(cat) {
    const titleInp = document.getElementById('urlTitle_' + cat);
    const urlInp = document.getElementById('urlInput_' + cat);
    const url = urlInp ? urlInp.value.trim() : '';
    if (!url) { alert('Укажите ссылку!'); return; }
    GornitsaMedia.addItem(cat, (titleInp && titleInp.value.trim()) || 'Запись', url);
    if (titleInp) titleInp.value = '';
    urlInp.value = '';
    renderAdminMediaSection();
}
function adminMoveMedia(cat, idx, dir) { GornitsaMedia.moveItem(cat, idx, dir); renderAdminMediaSection(); }
function adminToggleDisableMedia(cat, idx) { GornitsaMedia.toggleItemDisabled(cat, idx); renderAdminMediaSection(); }
function adminDeleteMedia(cat, idx) {
    if (!confirm('Удалить этот медиафайл?')) return;
    GornitsaMedia.removeItem(cat, idx);
    renderAdminMediaSection();
}

/* === ПРЕДЛОЖЕНИЯ, ПАРЫ И КАЗНА === */
function getSavedMatches() {
    try { return JSON.parse(localStorage.getItem(MATCHES_KEY) || '[]'); } catch (e) { return []; }
}
function saveMatches(arr) { localStorage.setItem(MATCHES_KEY, JSON.stringify(arr)); }

function renderAdminUI() {
    if (!window.GornitsaWallet || !GornitsaWallet.state) return;
    const st = GornitsaWallet.state;
    const ideas = st.adminSuggestions || [];
    const rawProf = localStorage.getItem(PROFILE_KEY);
    const userProf = rawProf ? JSON.parse(rawProf) : null;
    const matches = getSavedMatches();

    document.getElementById('statIdeasCount').textContent = ideas.length;
    document.getElementById('statProfilesCount').textContent = (userProf ? 1 : 0) + matches.length;
    document.getElementById('statMatchesCount').textContent = matches.length;
    document.getElementById('statUserBank').textContent = `${st.bankBalance} мон.`;

    const ideasBox = document.getElementById('ideasContainer');
    if (ideasBox) {
        ideasBox.innerHTML = !ideas.length
            ? '<div class="item-card">Предложений пока нет.</div>'
            : ideas.map((idea, idx) => `
                <div class="item-card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div>
                        <div style="font-size:12.5px; color:#6a4928;">${idea.date || ''} • Оценка: <b>${idea.aiGrade || '—'}</b> • Награда: <b>${idea.reward || 0} мон.</b></div>
                        <div style="margin-top:4px; font-size:15px;">${idea.text || ''}</div>
                    </div>
                    <button class="action-btn danger" onclick="deleteSuggestion(${idx})">🗑 Удалить</button>
                </div>`).join('');
    }

    const matchesBox = document.getElementById('matchesContainer');
    if (matchesBox) {
        matchesBox.innerHTML = !matches.length
            ? '<div class="item-card">Совпавших пар пока нет. Нажмите «Создать тестовую пару» для проверки.</div>'
            : matches.map((m, idx) => `
                <div class="item-card" style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div>
                        <b>💚 ${m.person1} ↔ ${m.person2}</b>
                        <div style="font-size:13px; color:#5a3818; margin-top:3px;">Статус контактов: <b>${m.freeOpen ? 'Открыты бесплатно' : 'Ожидает оплаты'}</b> • ${m.date}</div>
                    </div>
                    <div style="display:flex; gap:6px;">
                        <button class="action-btn" onclick="toggleMatchFree(${idx})">${m.freeOpen ? 'Закрыть' : 'Открыть бесплатно'}</button>
                        <button class="action-btn danger" onclick="deleteMatch(${idx})">🗑</button>
                    </div>
                </div>`).join('');
    }
}

function addDemoSuggestion() {
    GornitsaWallet.state.adminSuggestions.unshift({
        id: Date.now(), date: new Date().toLocaleString('ru-RU'),
        text: 'Тестовое предложение по улучшению Горницы.', aiGrade: 'Отлично', reward: 50
    });
    GornitsaWallet.save();
    renderAdminUI();
}
function deleteSuggestion(idx) { GornitsaWallet.state.adminSuggestions.splice(idx, 1); GornitsaWallet.save(); renderAdminUI(); }
function generateMatchingCandidate() {
    const arr = getSavedMatches();
    arr.unshift({ id: Date.now(), date: new Date().toLocaleString('ru-RU'), person1: 'Мужчина (06.04.1961)', person2: 'Женщина (21.03.1961)', freeOpen: true });
    saveMatches(arr);
    renderAdminUI();
}
function toggleMatchFree(idx) { const arr = getSavedMatches(); if (arr[idx]) { arr[idx].freeOpen = !arr[idx].freeOpen; saveMatches(arr); renderAdminUI(); } }
function deleteMatch(idx) { const arr = getSavedMatches(); arr.splice(idx, 1); saveMatches(arr); renderAdminUI(); }
function adminAddBank(amount) { GornitsaWallet.earnToBank(amount, 'Начисление от Админа'); renderAdminUI(); alert(`Добавлено +${amount} монет в Банк.`); }
function adminTogglePurse() { GornitsaWallet.setWalletTaken(!GornitsaWallet.state.walletTaken); renderAdminUI(); alert('Статус мешочка переключён.'); }
function adminResetAll() {
    if (!confirm('Сбросить тестовые данные в этом браузере?')) return;
    localStorage.removeItem('GORNITSA_ECONOMY_V1');
    localStorage.removeItem(`GORNITSA_ECONOMY_V1_${localStorage.getItem('GORNITSA_USER_ID') || 'guest'}`);
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(MATCHES_KEY);
    GornitsaWallet.init();
    renderAdminUI();
    alert('Сброшено.');
}
function closeAdmin() { if (window.opener) window.close(); else window.location.href = 'index.html'; }
function enterSiteAsAdmin() { window.location.href = 'index.html'; }

/* === СИСТЕМА, БЕЗОПАСНОСТЬ И БЭКАПЫ === */
function formatAdminNumber(v) { return new Intl.NumberFormat('ru-RU').format(v); }

async function downloadSiteArchive() {
    const btn = document.getElementById('downloadSiteArchiveBtn');
    const st = document.getElementById('siteArchiveStatus');
    btn.disabled = true;
    st.textContent = 'Подготавливается архив…';
    try {
        const res = await fetch('/api/admin/export-files', { credentials: 'include', cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = '7iamir-site-files.zip';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        st.textContent = 'Архив скачивается.';
    } catch (e) { st.textContent = 'Ошибка: ' + e.message; }
    finally { btn.disabled = false; }
}

async function loadAdminSystemHealth() {
    try {
        const res = await fetch('/api/admin/system-health', { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const health = await res.json();
        const counts = health.rowCounts || {};
        document.getElementById('healthTableCount').textContent = formatAdminNumber(health.tableCount || 0);
        document.getElementById('healthUsersCount').textContent = formatAdminNumber(counts.users || 0);
        document.getElementById('healthSessionsCount').textContent = formatAdminNumber(counts.auth_sessions || 0);
        document.getElementById('healthMessagesCount').textContent = formatAdminNumber(counts.chat_messages || 0);
        document.getElementById('healthMediaCount').textContent = formatAdminNumber(counts.media_items || 0);

        const storage = health.storage || {};
        if (storage.sizeBytes !== null && Number.isFinite(Number(storage.sizeBytes))) {
            const bytes = Number(storage.sizeBytes);
            const pct = Math.max(0, Math.min(100, Number(storage.usagePercent) || 0));
            document.getElementById('d1StorageValue').textContent = `${(bytes / 1000000).toLocaleString('ru-RU', { maximumFractionDigits: 2 })} МБ`;
            document.getElementById('d1UsageFill').style.width = `${pct}%`;
            document.getElementById('d1StorageStatus').textContent = `Использовано ${pct.toFixed(1)}% от 500 МБ.`;
        }
        const indexes = (health.security && health.security.indexes) || {};
        const okIdx = indexes.chatCreatedAt && indexes.chatSenderTarget && indexes.authSessionsExpires;
        document.getElementById('securityIndexes').classList.toggle('warning', !okIdx);
        document.getElementById('securityIndexesState').textContent = okIdx ? 'ЗАЩИЩЕНО' : 'ТРЕБУЕТСЯ МИГРАЦИЯ';
        const rl = health.security && health.security.cacheRateLimits && health.security.cacheRateLimits.enabled;
        document.getElementById('securityRateLimits').classList.toggle('warning', !rl);
        document.getElementById('securityRateLimitsState').textContent = rl ? 'ЗАЩИЩЕНО' : 'НЕТ CACHE API';
    } catch (e) {
        document.getElementById('d1StorageStatus').textContent = 'Не удалось загрузить данные: ' + e.message;
    }
}

/* === ЗАПУСК === */
(function initAdminCore() {
    const savedTab = sessionStorage.getItem('GORNITSA_ADMIN_TAB');
    if (['gypsy', 'media', 'ideas', 'pairs', 'treasury', 'texts', 'labels', 'images', 'system'].includes(savedTab)) {
        switchAdminTab(savedTab);
    }
    const sw = document.getElementById('staticFilesWeight');
    if (sw) sw.textContent = `${SITE_STATIC_ASSET_COUNT} файлов • ${(SITE_STATIC_ASSET_BYTES / 1000000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} MB`;

    renderAdminUI();
    renderAdminMediaSection();
    loadGypsyAndCoinsSettings();
    window.addEventListener('gornitsaMediaUpdated', renderAdminMediaSection);

    if (window.GornitsaAuth && window.GornitsaAuth.ready) {
        window.GornitsaAuth.ready.then(u => { if (u && u.role === 'admin') loadAdminSystemHealth(); });
    }
})();
