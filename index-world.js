/* === ЛОГИКА СЦЕН, ДОРОГ И ИНТЕРАКТИВНЫХ ЗОН МИРА (index-world.js) === */
window.GornitsaContent.ready.then(() => window.GornitsaContent.applyLabels(document));

const canvas = document.getElementById('worldCanvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function toggleTopNavBar() {
    const nb = document.getElementById('topNavBar');
    if (!nb) return;
    nb.style.display = (nb.style.display === 'flex') ? 'none' : 'flex';
}

const featherCursorUrl = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' style='font-size:26px'><text y='26'>🪶</text></svg>") 4 24, pointer`;

let currentLoc = 'izba';
let magicViewActive = false;
let userGender = 'man';
let editMode = false;
let draggingZone = null;
let hoveredZone = null;
let animTime = 0;
let travelTimer = null;
let sceneClicksBlockedUntil = 0;

let apparitionAlpha = 0;
let heartHovered = false;

let yagaCartReady = false;
let yagaRemainingSec = 600;
let yagaInterval = null;

const images = {};
const imageBaseNames = [
    'izba_man', 'izba_woman', 'dvor', 'magazin', 'ploshad',
    'bank', 'kino', 'chitalnya', 'detektiv', 'trud', 'ozero',
    'yaga', 'yaga_telega',
    'doroga_zveri_man', 'doroga_zveri_obra_man', 'doroga_les_man', 'doroga_les_obra_man',
    'doroga_zveri_woman', 'doroga_zveri_obra_woman', 'doroga_les_woman', 'doroga_les_obra_woman'
];

const EMBEDDED_OZERO_WITH_STAND = 'embedded-index-000.jpeg';

function loadSmartImage(key) {
    if (!key) return null;
    if (images[key] && images[key].src) return images[key];

    const imageName = key === 'ozero' ? EMBEDDED_OZERO_WITH_STAND : `${key}.jpeg`;
    const img = new Image();
    images[key] = img;

    // Если при загрузке произошла ошибка, пробуем альтернативные имена/расширения без чёрного экрана
    img.onerror = () => {
        if (img.dataset.fallbackTried) return;
        img.dataset.fallbackTried = '1';
        if (key === 'ozero') {
            img.src = 'images/ozero.jpeg';
        } else if (imageName.endsWith('.jpeg')) {
            img.src = `images/${key}.jpg`;
        }
    };

    img.src = `images/${imageName}`;

    if (window.GornitsaContent && typeof window.GornitsaContent.resolveImage === 'function') {
        window.GornitsaContent.resolveImage(imageName, `images/${imageName}`)
            .then(source => {
                if (source && typeof source === 'string' && source.trim()) {
                    img.dataset.fallbackTried = '';
                    img.src = source;
                }
            })
            .catch(() => {});
    }
    return img;
}

// Предзагружаем картинки дорог и ключевые сцены, чтобы при переезде на телеге кадр появлялся мгновенно
function preloadTravelAndCoreImages() {
    imageBaseNames.forEach(k => loadSmartImage(k));
}

const initialLoc = new URLSearchParams(window.location.search).get('loc') ||
    sessionStorage.getItem('GORNITSA_LAST_LOC') || 'izba';
if (initialLoc === 'izba') {
    loadSmartImage('izba_man');
    loadSmartImage('izba_woman');
} else {
    loadSmartImage(initialLoc);
}

setTimeout(preloadTravelAndCoreImages, 300);

function updateHeartHover(isHovered) {
    heartHovered = isHovered;
}

function openGypsyCheck() {
    window.location.href = 'cyganka.html';
}

async function openDetectiveOrGypsy() {
    await window.GornitsaContent.ready;
    if (localStorage.getItem('GORNITSA_DETECTIVE_PROFILE_V1')) {
        showModal("Сыскное Агентство Детектива", window.GornitsaContent.text('secondVisitDetective'));
        return;
    }
    if (!localStorage.getItem('GORNITSA_GYPSY_VISITED_V1')) {
        window.location.href = 'cyganka.html';
        return;
    }
    switchLocation('detektiv');
}

async function openDetectiveFormCheck() {
    await window.GornitsaContent.ready;
    if (localStorage.getItem('GORNITSA_DETECTIVE_PROFILE_V1')) {
        showModal("Сыскное Агентство Детектива", window.GornitsaContent.text('secondVisitDetective'));
        return;
    }
    window.location.href = 'detektiv.html';
}

function triggerAudioBar(section) {
    if (window.GornitsaMedia && typeof window.GornitsaMedia.startBackgroundMusic === 'function') {
        window.GornitsaMedia.startBackgroundMusic(section);
        return;
    }
    console.error('Модуль медиаплеера не загружен.');
    showModal(section === 'gramophone' ? "Старинный граммофон" : "Кот Баюн", "Мини-плеер временно недоступен. Обновите страницу и попробуйте снова.");
}

function triggerVideoModal(section) {
    if (window.GornitsaMedia && typeof window.GornitsaMedia.openPlayerModal === 'function') {
        window.GornitsaMedia.openPlayerModal(section);
        return;
    }
    console.error('Модуль медиаплеера не загружен.');
    showModal("Зеркало", "Медиаплеер временно недоступен. Обновите страницу и попробуйте снова.");
}

function openLeshiyDiagnostics() {
    if (typeof window.openDiagnostikaLesovichok === 'function') {
        window.openDiagnostikaLesovichok();
    } else {
        showModal("Озеро", "Модуль диагностики ещё загружается, попробуйте через секунду.");
    }
}

function openSundukArchiveWithFee() {
    if (typeof window.openDiagnostikaSunduk === 'function') {
        window.openDiagnostikaSunduk();
    } else {
        showModal("Сундук", "Модуль архива ещё загружается, попробуйте через секунду.");
    }
}

const defaultZoneCoords = {
    izba: [
        { id: 'izba_dvor', fx: 0.05, fy: 0.58, r: 44, label: "Во Двор", type: 'nav', action: () => switchLocation('dvor') },
        { id: 'izba_gram', fx: 0.19, fy: 0.52, r: 40, label: "Граммофон", type: 'info', action: () => triggerAudioBar('gramophone') },
        { id: 'izba_domovoi', fx: 0.13, fy: 0.74, r: 36, label: "Домовой", type: 'info', action: () => showModal("modal.title.03", "modal.text.03") },
        { id: 'izba_soroka', fx: 0.19, fy: 0.28, r: 36, label: "Сорока (Новости)", type: 'info', action: () => showModal("modal.title.04", "modal.text.04") },
        { id: 'izba_kot', fx: 0.26, fy: 0.65, r: 42, label: "Кот Баюн", type: 'info', action: () => triggerAudioBar('bayun') },
        { id: 'izba_heart', fx: 0.50, fy: 0.53, r: 38, label: "Зов сердца", type: 'heart', cursor: 'feather', action: () => showModal("modal.title.05", "modal.text.05") },
        { id: 'izba_pes', fx: 0.44, fy: 0.88, r: 50, label: "Верный пёс", type: 'dog', action: () => showModal("modal.title.06", "modal.text.06") },
        { id: 'izba_zerkalo_v3', fx: 0.67, fy: 0.34, r: 56, label: "Зеркало / Клипы", type: 'mirror_glow', action: () => triggerVideoModal('mirror') },
        { id: 'izba_koshelek_v3', fx: 0.84, fy: 0.79, r: 40, label: "Мешочек с монетами", type: 'purse', action: () => GornitsaWallet.openTablePurseModal() },
        { id: 'izba_kniga', fx: 0.74, fy: 0.73, r: 46, label: "Волшебная книга", type: 'info', action: () => openMagicBook() },
        { id: 'izba_chess', fx: 0.86, fy: 0.65, r: 38, label: "Шашки / Шахматы", type: 'nav', action: () => showChoiceModal("choice.title.07", "choice.text.07", [
            { text: "⚪ Русские шашки", onClick: () => window.open('shashki.html', '_blank') },
            { text: "♟ Шахматы", onClick: () => window.open('chess.html', '_blank') }
        ]) },
        { id: 'izba_kolokol', fx: 0.91, fy: 0.80, r: 35, label: "Колокольчик", type: 'info', action: () => showModal("modal.title.08", "modal.text.08") },
        { id: 'izba_pech', fx: 0.90, fy: 0.48, r: 46, label: "Печь", type: 'info', action: () => showModal("modal.title.09", "modal.text.09") }
    ],
    dvor: [
        { id: 'dvor_izba', fx: 0.15, fy: 0.56, r: 48, label: "В Горницу", type: 'nav', action: () => switchLocation('izba') },
        { id: 'dvor_gosti', fx: 0.49, fy: 0.56, r: 54, label: "Чат Семья-Мир (Онлайн)", type: 'nav', action: () => openOnlineChatModal() },
        { id: 'dvor_telega', fx: 0.58, fy: 0.72, r: 54, label: "Ехать в Райцентр", type: 'nav', action: () => startRoadTravel(getRoadKey('doroga_zveri'), 'ploshad') },
        { id: 'dvor_magazin', fx: 0.89, fy: 0.46, r: 50, label: "Магазин (Лавка)", type: 'nav', action: () => switchLocation('magazin') }
    ],
    magazin: [
        { id: 'mag_dvor', fx: 0.13, fy: 0.56, r: 54, label: "Выход во Двор", type: 'nav', action: () => switchLocation('dvor') },
        { id: 'mag_kup', fx: 0.50, fy: 0.55, r: 52, label: "Купчиха", type: 'info', action: () => showModal("modal.title.10", "modal.text.10") },
        { id: 'mag_polki', fx: 0.78, fy: 0.45, r: 48, label: "Полки с товарами", type: 'info', action: () => showModal("modal.title.11", "modal.text.11") }
    ],
    ploshad: [
        { id: 'pl_telega', fx: 0.14, fy: 0.65, r: 56, label: "Лошадь с телегой", type: 'nav', action: () => showChoiceModal("choice.title.12", "choice.text.12", [
            { text: "🏠 Домой (во Двор)", onClick: () => startRoadTravel(getRoadKey('doroga_zveri_obra'), 'dvor') },
            { text: "🌲 К Лешему (на Озеро)", onClick: () => startRoadTravel(getRoadKey('doroga_les'), 'ozero') }
        ]) },
        { id: 'pl_bank', fx: 0.42, fy: 0.47, r: 46, label: "Банк", type: 'nav', action: () => switchLocation('bank') },
        { id: 'pl_kino', fx: 0.54, fy: 0.44, r: 46, label: "Кинотеатр", type: 'nav', action: () => switchLocation('kino') },
        { id: 'pl_chitalnya', fx: 0.67, fy: 0.43, r: 46, label: "Изба-читальня", type: 'nav', action: () => switchLocation('chitalnya') },
        { id: 'pl_detektiv', fx: 0.82, fy: 0.40, r: 48, label: "Детективное агентство", type: 'nav', action: () => openDetectiveOrGypsy() },
        { id: 'pl_nishiy', fx: 0.44, fy: 0.82, r: 45, label: "Нищий", type: 'info', action: () => window.openBeggarModal("modal.title.13", "modal.text.13") },
        { id: 'pl_trud_man', fx: 0.61, fy: 0.65, r: 50, label: "Можно заработать (Кабинет труда)", type: 'nav', action: () => switchLocation('trud') },
        { id: 'pl_gadalka', fx: 0.75, fy: 0.68, r: 48, label: "Цыганка-гадалка (Половинка)", type: 'nav', action: () => openGypsyCheck() }
    ],
    bank: [
        { id: 'bank_door', fx: 0.05, fy: 0.58, r: 48, label: "Выход на площадь", type: 'nav', action: () => switchLocation('ploshad') },
        { id: 'bank_win1', fx: 0.56, fy: 0.54, r: 44, label: "Окно №1 (Готовится)", type: 'info', action: () => showModal("modal.title.14", "modal.text.14") },
        { id: 'bank_win2', fx: 0.70, fy: 0.54, r: 46, label: "Мой счёт и История", type: 'nav', action: () => { sessionStorage.setItem('GORNITSA_LAST_LOC', 'bank'); window.location.href = 'bank.html'; } },
        { id: 'bank_win3', fx: 0.89, fy: 0.54, r: 48, label: "Окно №3 (Готовится)", type: 'info', action: () => showModal("modal.title.15", "modal.text.15") }
    ],
    kino: [
        { id: 'kino_door', fx: 0.13, fy: 0.58, r: 54, label: "Выход на площадь", type: 'nav', action: () => switchLocation('ploshad') },
        { id: 'kino_ekran', fx: 0.44, fy: 0.44, r: 54, label: "Экран Кинотеатра", type: 'info', action: () => triggerVideoModal('cinema') },
        { id: 'kino_zriteli', fx: 0.58, fy: 0.72, r: 48, label: "Зрительный зал", type: 'info', action: () => showModal("modal.title.16", "modal.text.16") }
    ],
    chitalnya: [
        { id: 'chit_door', fx: 0.12, fy: 0.58, r: 50, label: "Выход на площадь", type: 'nav', action: () => switchLocation('ploshad') },
        { id: 'chit_polki', fx: 0.41, fy: 0.46, r: 54, label: "Полки с книгами", type: 'info', action: () => openLibraryCatalog() },
        { id: 'chit_books_chat', fx: 0.60, fy: 0.72, r: 48, label: "💬 Обсуждение книг (Чат)", type: 'nav', action: () => openBooksChatModal() },
        { id: 'chit_starik', fx: 0.80, fy: 0.62, r: 52, label: "Библиотекарь (Перечень книг)", type: 'info', action: () => openLibraryCatalog() }
    ],
    detektiv: [
        { id: 'det_door', fx: 0.09, fy: 0.56, r: 50, label: "Выход на площадь", type: 'nav', action: () => switchLocation('ploshad') },
        { id: 'det_syschik', fx: 0.56, fy: 0.48, r: 54, label: "Заполнить анкету (+1000 монет)", type: 'nav', action: () => openDetectiveFormCheck() },
        { id: 'det_pes', fx: 0.36, fy: 0.72, r: 44, label: "Ищейка", type: 'info', action: () => showModal("modal.title.18", "modal.text.18") }
    ],
    trud: [
        { id: 'trud_door', fx: 0.12, fy: 0.58, r: 54, label: "Выход на площадь", type: 'nav', action: () => switchLocation('ploshad') },
        { id: 'trud_upr', fx: 0.54, fy: 0.52, r: 56, label: "Табель (22/30), Ссылка и Идеи", type: 'nav', action: () => { sessionStorage.setItem('GORNITSA_LAST_LOC', 'trud'); window.location.href = 'trud.html'; } }
    ],
    ozero: [
        { id: 'oz_telega', fx: 0.25, fy: 0.63, r: 54, label: "Лошадь с телегой", type: 'nav', action: () => showChoiceModal("choice.title.19", "choice.text.19", [
            { text: "🏛️ На площадь (в Райцентр)", onClick: () => startRoadTravel(getRoadKey('doroga_les_obra'), 'ploshad') },
            { text: "🎃 К Бабе-Яге (в чащу)", onClick: () => startRoadTravel(getRoadKey('doroga_zveri'), 'yaga') }
        ]) },
        { id: 'oz_stend', fx: 0.495, fy: 0.59, r: 68, label: "Информация (Свиток)", type: 'nav', drawStand: false, action: () => { sessionStorage.setItem('GORNITSA_LAST_LOC', 'ozero'); window.location.href = 'ozero_info.html?return=lake'; } },
        { id: 'oz_lesovik', fx: 0.70, fy: 0.50, r: 50, label: "Леший: Диагностика (20 монет)", type: 'nav', action: () => openLeshiyDiagnostics() },
        { id: 'oz_sunduk', fx: 0.77, fy: 0.80, r: 52, label: "Сундук: Архив диагностик (2 монеты)", type: 'nav', action: () => openSundukArchiveWithFee() }
    ],
    yaga: [
        { id: 'yaga_tykva', fx: 0.28, fy: 0.72, r: 48, label: "Тыква и Мышка", type: 'info', onlyWhenPumpkin: true, action: () => showModal("modal.title.20", "modal.text.20") },
        { id: 'yaga_telega_zone', fx: 0.26, fy: 0.64, r: 56, label: "Телега с лошадью (Уехать)", type: 'nav', onlyWhenCart: true, action: () => showChoiceModal("choice.title.21", "choice.text.21", [
            { text: "🌊 Назад к Лешему (на Озеро)", onClick: () => startRoadTravel(getRoadKey('doroga_zveri_obra'), 'ozero') }
        ]) },
        { id: 'yaga_baba', fx: 0.61, fy: 0.42, fxWhenCartReady: 0.79, fyWhenCartReady: 0.56, hitboxWidth: 0.09, hitboxHeight: 0.13, r: 52, label: "Баба-Яга (Беседа)", type: 'info', action: () => openYagaWithCashCheck() }
    ]
};

try {
    const saved = localStorage.getItem('gornitsa_zone_coords_v10');
    if (saved) {
        const parsed = JSON.parse(saved);
        for (let loc in defaultZoneCoords) {
            if (parsed[loc]) {
                defaultZoneCoords[loc].forEach(z => {
                    if (parsed[loc][z.id]) {
                        const savedZone = parsed[loc][z.id];
                        [['fx', 'fy'], ['fxWhenCartReady', 'fyWhenCartReady']].forEach(([fxKey, fyKey]) => {
                            const sfx = Number(savedZone[fxKey]);
                            const sfy = Number(savedZone[fyKey]);
                            const isLegacyYagaDefault = z.id === 'yaga_baba' &&
                                fxKey === 'fx' && sfx === 0.72 && sfy === 0.56;
                            if (!isLegacyYagaDefault && Number.isFinite(sfx) && Number.isFinite(sfy) &&
                                sfx >= 0.02 && sfx <= 0.98 && sfy >= 0.04 && sfy <= 0.96) {
                                z[fxKey] = sfx;
                                z[fyKey] = sfy;
                            }
                        });
                    }
                });
            }
        }
    }
} catch (e) {}

function saveCustomCoords() {
    try {
        const toSave = {};
        for (let loc in defaultZoneCoords) {
            toSave[loc] = {};
            defaultZoneCoords[loc].forEach(z => {
                toSave[loc][z.id] = {
                    fx: z.fx,
                    fy: z.fy,
                    fxWhenCartReady: z.fxWhenCartReady,
                    fyWhenCartReady: z.fyWhenCartReady
                };
            });
        }
        localStorage.setItem('gornitsa_zone_coords_v10', JSON.stringify(toSave));
    } catch (e) {}
}

function startYagaCountdown() {
    yagaCartReady = false;
    yagaRemainingSec = 600;
    if (yagaInterval) clearInterval(yagaInterval);
    updateYagaTimerUI();
    yagaInterval = setInterval(() => {
        if (currentLoc !== 'yaga') return;
        if (yagaRemainingSec > 0) {
            yagaRemainingSec--;
            updateYagaTimerUI();
            if (yagaRemainingSec <= 0) {
                yagaCartReady = true;
                updateYagaTimerUI();
            }
        }
    }, 1000);
}

function triggerYagaCartNow() {
    yagaRemainingSec = 0;
    yagaCartReady = true;
    updateYagaTimerUI();
}

function updateYagaTimerUI() {
    const bar = document.getElementById('yagaTimerBar');
    const txt = document.getElementById('yagaTimerText');
    if (currentLoc !== 'yaga') {
        bar.style.display = 'none';
        return;
    }
    bar.style.display = 'flex';
    if (yagaCartReady) {
        txt.innerText = "🐎 10 минут прошло: Тыква и мышь превратились в лошадь и телегу!";
    } else {
        const m = Math.floor(yagaRemainingSec / 60);
        const s = yagaRemainingSec % 60;
        txt.innerText = `🎃 До превращения тыквы в телегу: ${m}:${s < 10 ? '0' + s : s}`;
    }
}

function updateNavHighlight() {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active-loc'));
    const activeBtn = document.getElementById('btn-' + currentLoc);
    if (activeBtn) activeBtn.classList.add('active-loc');
    updateYagaTimerUI();
}

function resetFeatherLabelsOnNewScreen() {
    magicViewActive = false;
    const fBtn = document.getElementById('featherBtn');
    if (fBtn) fBtn.classList.remove('active-feather');
}

function initializeOzeroScene() {
    if (travelTimer) {
        clearTimeout(travelTimer);
        travelTimer = null;
    }
    if (sessionStorage.getItem('GORNITSA_SCENE_CLICK_LOCK') === '1') {
        sceneClicksBlockedUntil = Date.now() + 300;
        sessionStorage.removeItem('GORNITSA_SCENE_CLICK_LOCK');
    }
    currentLoc = 'ozero';
    sessionStorage.setItem('GORNITSA_LAST_LOC', 'ozero');
    hoveredZone = null;
    heartHovered = false;
    draggingZone = null;
    canvas.style.cursor = 'default';

    const modal = document.getElementById('infoModal');
    if (modal) modal.classList.remove('active');
    const choices = document.getElementById('modalChoices');
    if (choices) choices.innerHTML = '';
    document.querySelectorAll('.book-modal-overlay.active, .toc-separate-overlay.active').forEach(overlay => {
        overlay.classList.remove('active');
    });

    if (window.GornitsaMedia && typeof GornitsaMedia.onLocationChange === 'function') {
        GornitsaMedia.onLocationChange('ozero');
    }
    const mediaModal = document.getElementById('gornitsaMediaModal');
    if (mediaModal) mediaModal.remove();
    resetFeatherLabelsOnNewScreen();
    updateNavHighlight();
}

function switchLocation(loc) {
    if (loc === 'izba') {
        loadSmartImage('izba_man');
        loadSmartImage('izba_woman');
    } else {
        loadSmartImage(loc);
    }
    sessionStorage.removeItem('GORNITSA_ROAD_STATE');
    if (loc === 'ozero') {
        sessionStorage.removeItem('GORNITSA_INDEX_MODAL');
        sessionStorage.removeItem('GORNITSA_BOOK_PAGE');
        sessionStorage.removeItem('GORNITSA_BOOK_TOC');
        sessionStorage.removeItem('GORNITSA_BOOK_PROMPT');
        initializeOzeroScene();
        return;
    }
    if (travelTimer) {
        clearTimeout(travelTimer);
        travelTimer = null;
    }
    currentLoc = loc;
    sessionStorage.setItem('GORNITSA_LAST_LOC', loc);
    if (window.GornitsaMedia && typeof GornitsaMedia.onLocationChange === 'function') {
        GornitsaMedia.onLocationChange(loc);
    }
    resetFeatherLabelsOnNewScreen();
    if (loc === 'yaga') {
        startYagaCountdown();
    }
    updateNavHighlight();
}

function toggleGender() {
    userGender = userGender === 'man' ? 'woman' : 'man';
    document.getElementById('genderBtn').innerText = userGender === 'man' ? "👤 Пол: Мужской" : "👤 Пол: Женский";
    // Если сейчас открыта дорога — сразу подгружаем картинку дороги для выбранного пола
    if (currentLoc && currentLoc.startsWith('doroga_')) {
        const base = currentLoc.replace(/_(man|woman)$/, '');
        currentLoc = `${base}_${userGender}`;
        loadSmartImage(currentLoc);
    }
}

function toggleEditMode() {
    editMode = !editMode;
    const btn = document.getElementById('editBtn');
    if (editMode) {
        btn.classList.add('active-edit');
        btn.innerText = "✋ Двигать зоны: ВКЛ";
    } else {
        btn.classList.remove('active-edit');
        btn.innerText = "✋ Двигать зоны: ВЫКЛ";
    }
}

function toggleMagicView() {
    magicViewActive = !magicViewActive;
    const fBtn = document.getElementById('featherBtn');
    if (magicViewActive) {
        fBtn.classList.add('active-feather');
    } else {
        fBtn.classList.remove('active-feather');
    }
}

function showModal(title, text) {
    window.GornitsaContent.ready.then(() => {
        document.getElementById('modalTitle').innerText = window.GornitsaContent.label(title, title);
        document.getElementById('modalText').innerText = window.GornitsaContent.text(text, text);
        document.getElementById('modalChoices').replaceChildren();
        document.getElementById('infoModal').classList.add('active');
        sessionStorage.setItem('GORNITSA_INDEX_MODAL', JSON.stringify({ type: 'info', title, text }));
    });
}

function showChoiceModal(title, text, choices) {
    window.GornitsaContent.ready.then(() => {
        document.getElementById('modalTitle').innerText = window.GornitsaContent.label(title, title);
        document.getElementById('modalText').innerText = window.GornitsaContent.text(text, text);
        const container = document.getElementById('modalChoices');
        container.replaceChildren();
        choices.forEach(c => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.innerText = window.GornitsaContent.label(c.text, c.text);
            btn.onclick = (event) => {
                event.preventDefault();
                event.stopPropagation();
                closeModal();
                c.onClick();
            };
            container.appendChild(btn);
        });
        document.getElementById('infoModal').classList.add('active');
        sessionStorage.setItem('GORNITSA_INDEX_MODAL', JSON.stringify({ type: 'choice', title }));
    });
}

function closeModal(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    document.getElementById('infoModal').classList.remove('active');
    document.getElementById('modalChoices').innerHTML = '';
    sessionStorage.removeItem('GORNITSA_INDEX_MODAL');
}

function getRoadKey(baseRoadName) {
    return `${baseRoadName}_${userGender}`;
}

function getImageRenderRect(img) {
    const cw = canvas.width;
    const ch = canvas.height;
    if (!img || !img.complete || !img.naturalWidth) {
        return { x: 0, y: 0, w: cw, h: ch };
    }
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = Math.max(cw / iw, ch / ih) * (window.GORNITSA_SCENE_ZOOM || 1);
    const w = iw * scale;
    const h = ih * scale;
    const x = (cw - w) / 2;
    const y = currentLoc === 'izba' ? (ch - h) * 0.65 : (ch - h) / 2;
    return { x, y, w, h };
}

function getCurrentBgImage() {
    let bgKey = currentLoc;
    if (currentLoc === 'izba') {
        bgKey = userGender === 'man' ? 'izba_man' : 'izba_woman';
    } else if (currentLoc === 'yaga') {
        if (yagaCartReady && images['yaga_telega'] && images['yaga_telega'].complete && images['yaga_telega'].naturalWidth !== 0) {
            bgKey = 'yaga_telega';
        } else {
            bgKey = 'yaga';
        }
    }
    return loadSmartImage(bgKey);
}

function getActiveZonesWithScreenCoords() {
    const rawList = defaultZoneCoords[currentLoc] || [];
    const filtered = rawList.filter(z => {
        if (z.onlyWhenPumpkin && yagaCartReady) return false;
        if (z.onlyWhenCart && !yagaCartReady) return false;
        return true;
    });
    const rect = getImageRenderRect(getCurrentBgImage());
    const useCartImage = currentLoc === 'yaga' && yagaCartReady &&
        images['yaga_telega'] && images['yaga_telega'].complete &&
        images['yaga_telega'].naturalWidth !== 0;
    return filtered.map(z => {
        const fx = z.id === 'yaga_baba' && useCartImage
            ? z.fxWhenCartReady
            : z.fx;
        const fy = z.id === 'yaga_baba' && useCartImage
            ? z.fyWhenCartReady
            : z.fy;
        const hitbox = z.hitboxWidth && z.hitboxHeight ? {
            left: rect.x + (fx - z.hitboxWidth / 2) * rect.w,
            right: rect.x + (fx + z.hitboxWidth / 2) * rect.w,
            top: rect.y + (fy - z.hitboxHeight / 2) * rect.h,
            bottom: rect.y + (fy + z.hitboxHeight / 2) * rect.h
        } : null;
        return {
            ref: z,
            x: rect.x + fx * rect.w,
            y: Math.max(60, Math.min(canvas.height - 45, rect.y + fy * rect.h)),
            r: z.r,
            hitbox,
            label: window.GornitsaContent.label(`zone.${z.id}`, z.label),
            type: z.type,
            cursor: z.cursor,
            drawSeamlessDoor: z.drawSeamlessDoor,
            drawStand: z.drawStand,
            archSign: z.archSign,
            signX: z.signFx ? rect.x + z.signFx * rect.w : null,
            signY: z.signFy ? rect.y + z.signFy * rect.h : null,
            signAngle: z.signAngle || 0,
            action: z.action
        };
    });
}

function drawEtherealHeartApparition(img, rect) {
    if (apparitionAlpha <= 0.01) return;

    const pairKey = userGender === 'man' ? 'izba_woman' : 'izba_man';
    const pairImg = images[pairKey];
    const gx = rect.x + 0.585 * rect.w;
    const gy = rect.y + 0.47 * rect.h;
    const rx = rect.w * 0.065;
    const ry = rect.h * 0.22;

    ctx.save();
    ctx.globalAlpha = apparitionAlpha * 0.85;
    ctx.globalCompositeOperation = 'screen';

    if (pairImg && pairImg.complete && pairImg.naturalWidth !== 0) {
        const pw = pairImg.naturalWidth;
        const ph = pairImg.naturalHeight;

        const offCanvas = document.createElement('canvas');
        offCanvas.width = Math.max(1, Math.round(rx * 2.4));
        offCanvas.height = Math.max(1, Math.round(ry * 2.4));
        const offCtx = offCanvas.getContext('2d');

        const maskGrad = offCtx.createRadialGradient(
            offCanvas.width / 2, offCanvas.height / 2, offCanvas.width * 0.12,
            offCanvas.width / 2, offCanvas.height / 2, offCanvas.width * 0.48
        );
        maskGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        maskGrad.addColorStop(0.65, 'rgba(255, 245, 220, 0.55)');
        maskGrad.addColorStop(1, 'rgba(255, 245, 220, 0)');

        offCtx.fillStyle = maskGrad;
        offCtx.fillRect(0, 0, offCanvas.width, offCanvas.height);

        offCtx.globalCompositeOperation = 'source-in';
        offCtx.drawImage(
            pairImg,
            pw * 0.43, ph * 0.34, pw * 0.16, ph * 0.44,
            0, 0, offCanvas.width, offCanvas.height
        );

        ctx.drawImage(offCanvas, gx - offCanvas.width / 2, gy - offCanvas.height / 2);
    }

    const aura = ctx.createRadialGradient(gx, gy - ry * 0.15, 6, gx, gy, rx * 1.35);
    aura.addColorStop(0, 'rgba(255, 245, 210, 0.55)');
    aura.addColorStop(0.55, 'rgba(215, 235, 255, 0.25)');
    aura.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(gx, gy, rx * 1.3, ry * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawSceneAdditions(img, rect) {
    if (currentLoc === 'izba') {
        if (heartHovered) {
            apparitionAlpha = Math.min(1.0, apparitionAlpha + 0.08);
        } else {
            apparitionAlpha = Math.max(0.0, apparitionAlpha - 0.08);
        }
        drawEtherealHeartApparition(img, rect);
        drawPurseOnTableInIzba(rect);
    }

    if (currentLoc === 'yaga' && yagaCartReady) {
        const hasCustomCartImg = images['yaga_telega'] && images['yaga_telega'].complete && images['yaga_telega'].naturalWidth !== 0;
        if (!hasCustomCartImg) {
            const cx = rect.x + 0.26 * rect.w;
            const cy = rect.y + 0.66 * rect.h;
            drawFallbackCartAndHorse(cx, cy);
        }
    }
}

function drawFallbackCartAndHorse(x, y) {
    ctx.save();
    ctx.fillStyle = '#6e4726';
    ctx.strokeStyle = '#3b2310';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 65, y - 15, 75, 32);
    ctx.strokeRect(x - 65, y - 15, 75, 32);
    ctx.beginPath();
    ctx.arc(x - 48, y + 22, 16, 0, Math.PI * 2);
    ctx.arc(x - 8, y + 22, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#4a2c14';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7c3f1c';
    ctx.beginPath();
    ctx.ellipse(x + 42, y - 2, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 68, y - 22, 12, 18, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawPurseOnTableInIzba(rect) {
    if (!window.GornitsaWallet) return;
    const zList = defaultZoneCoords['izba'] || [];
    const pz = zList.find(z => z.type === 'purse');
    if (!pz) return;

    const x = rect.x + pz.fx * rect.w;
    const y = Math.max(60, Math.min(canvas.height - 45, rect.y + pz.fy * rect.h));
    const taken = GornitsaWallet.state && GornitsaWallet.state.walletTaken;

    ctx.save();
    if (taken) {
        ctx.globalAlpha = 0.42;
    }

    const shadowGrad = ctx.createRadialGradient(x, y + 22, 4, x, y + 22, 34);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
    shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.32)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    const bagGrad = ctx.createRadialGradient(x - 9, y + 2, 4, x, y + 6, 30);
    bagGrad.addColorStop(0, '#c88242');
    bagGrad.addColorStop(0.45, '#8f4f1d');
    bagGrad.addColorStop(0.82, '#592d0c');
    bagGrad.addColorStop(1, '#331704');
    ctx.fillStyle = bagGrad;
    ctx.strokeStyle = '#2a1203';
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(x - 14, y - 9);
    ctx.bezierCurveTo(x - 31, y - 1, x - 29, y + 23, x, y + 24);
    ctx.bezierCurveTo(x + 29, y + 23, x + 31, y - 1, x + 14, y - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 215, 150, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 5);
    ctx.quadraticCurveTo(x - 18, y + 9, x - 9, y + 19);
    ctx.moveTo(x - 3, y - 5);
    ctx.quadraticCurveTo(x - 6, y + 10, x - 2, y + 20);
    ctx.stroke();

    const neckGrad = ctx.createLinearGradient(x - 18, y - 22, x + 18, y - 9);
    neckGrad.addColorStop(0, '#4a2208');
    neckGrad.addColorStop(0.5, '#7a3e14');
    neckGrad.addColorStop(1, '#381805');
    ctx.fillStyle = neckGrad;
    ctx.strokeStyle = '#2a1203';
    ctx.lineWidth = 1.4;

    ctx.beginPath();
    ctx.moveTo(x - 14, y - 9);
    ctx.quadraticCurveTo(x - 20, y - 18, x - 13, y - 22);
    ctx.quadraticCurveTo(x - 6, y - 19, x, y - 23);
    ctx.quadraticCurveTo(x + 6, y - 19, x + 13, y - 22);
    ctx.quadraticCurveTo(x + 20, y - 18, x + 14, y - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    function drawGoldCoin(cx, cy, rx, ry, rot) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot || 0);
        ctx.fillStyle = '#996515';
        ctx.beginPath();
        ctx.ellipse(0, 1.8, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        const cGrad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, 1, 0, 0, rx);
        cGrad.addColorStop(0, '#fff6a9');
        cGrad.addColorStop(0.45, '#ffd700');
        cGrad.addColorStop(0.85, '#c58f14');
        cGrad.addColorStop(1, '#8a5d07');
        ctx.fillStyle = cGrad;
        ctx.strokeStyle = '#734b04';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    drawGoldCoin(x - 7, y - 14, 6.5, 4.2, -0.2);
    drawGoldCoin(x + 6, y - 14, 6.5, 4.2, 0.25);
    drawGoldCoin(x, y - 16, 7, 4.5, 0.05);
    drawGoldCoin(x - 3, y - 12, 6.5, 4.2, 0.1);
    drawGoldCoin(x + 4, y - 11.5, 6.2, 4.0, -0.15);

    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 9);
    ctx.quadraticCurveTo(x, y - 6, x + 14, y - 9);
    ctx.stroke();

    ctx.strokeStyle = '#e6b800';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x + 9, y - 8);
    ctx.quadraticCurveTo(x + 17, y - 2, x + 15, y + 8);
    ctx.moveTo(x + 11, y - 8);
    ctx.quadraticCurveTo(x + 21, y - 3, x + 20, y + 6);
    ctx.stroke();

    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(x + 15, y + 9, 2.2, 0, Math.PI * 2);
    ctx.arc(x + 20, y + 7, 2.2, 0, Math.PI * 2);
    ctx.fill();

    drawGoldCoin(x - 24, y + 20, 7.5, 4.3, 0.08);
    drawGoldCoin(x - 24, y + 17.5, 7.5, 4.3, -0.05);
    drawGoldCoin(x - 15, y + 23, 7.2, 4.1, 0.2);
    drawGoldCoin(x + 22, y + 21, 7.2, 4.1, -0.12);

    ctx.restore();
}

function openYagaWithCashCheck() {
    if (!window.GornitsaWallet) {
        window.open('yaga_chat.html?gender=' + userGender, '_blank');
        return;
    }
    const res = GornitsaWallet.payCash(100, 'yaga', 'Разговор с Бабой-Ягой в лесной избушке');
    if (!res.ok) {
        if (res.code === 'WALLET_FORGOTTEN') {
            showModal("modal.title.22", "modal.text.22");
        } else if (res.code === 'NO_CASH') {
            showModal("Не хватает наличных монет", res.msg);
        } else {
            showModal("Баба-Яга", res.msg);
        }
        return;
    }
    window.open('yaga_chat.html?gender=' + userGender, '_blank');
}

function openYagaScene() {
    sessionStorage.setItem('GORNITSA_LAST_LOC', 'ozero');
    window.open('yaga_chat.html?mode=scene&return=ozero&gender=' + encodeURIComponent(userGender), '_blank');
}

function gameLoop() {
    animTime += 0.03;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const img = getCurrentBgImage();

    if (img && img.complete && img.naturalWidth !== 0) {
        const rect = getImageRenderRect(img);
        ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
        drawSceneAdditions(img, rect);
    } else {
        ctx.fillStyle = '#1e140c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    drawOverlays();
    requestAnimationFrame(gameLoop);
}

function drawOverlays() {
    let pulse = Math.sin(animTime * 2.4) * 0.18 + 0.82;
    const zones = getActiveZonesWithScreenCoords();

    zones.forEach(z => {
        const isHovered = hoveredZone && hoveredZone.ref.id === z.ref.id;
        drawSoftHighlightAndOptionalLabel(z.x, z.y, z.r, pulse, z.label, z.type, isHovered);
    });
}

function drawSoftHighlightAndOptionalLabel(x, y, radius, pulse, label, type, isHovered) {
    ctx.save();

    const glowR = isHovered ? radius * 1.42 : radius * 1.22;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, glowR);

    if (editMode) {
        grad.addColorStop(0, 'rgba(80, 250, 123, 0.55)');
        grad.addColorStop(0.6, 'rgba(80, 250, 123, 0.22)');
        grad.addColorStop(1, 'rgba(80, 250, 123, 0)');
    } else if (type === 'mirror_glow') {
        grad.addColorStop(0, `rgba(255, 245, 160, ${(isHovered ? 0.85 : 0.62) * pulse})`);
        grad.addColorStop(0.5, `rgba(255, 210, 60, ${(isHovered ? 0.50 : 0.32) * pulse})`);
        grad.addColorStop(1, 'rgba(255, 190, 40, 0)');
    } else if (type === 'heart') {
        grad.addColorStop(0, `rgba(255, 190, 200, ${(isHovered ? 0.68 : 0.44) * pulse})`);
        grad.addColorStop(0.55, `rgba(255, 215, 120, ${(isHovered ? 0.35 : 0.20) * pulse})`);
        grad.addColorStop(1, 'rgba(255, 180, 100, 0)');
    } else if (isHovered) {
        grad.addColorStop(0, 'rgba(255, 238, 140, 0.62)');
        grad.addColorStop(0.55, 'rgba(255, 205, 70, 0.28)');
        grad.addColorStop(1, 'rgba(255, 190, 40, 0)');
    } else {
        grad.addColorStop(0, `rgba(255, 225, 110, ${0.38 * pulse})`);
        grad.addColorStop(0.55, `rgba(255, 195, 55, ${0.18 * pulse})`);
        grad.addColorStop(1, 'rgba(255, 180, 40, 0)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (magicViewActive || editMode) {
        ctx.font = isHovered ? 'bold 13px Georgia' : 'bold 12px Georgia';
        const fullText = window.GornitsaContent.label(label, label);
        const textWidth = ctx.measureText(fullText).width + 16;
        const boxH = 22;
        const boxX = x - textWidth / 2;
        const boxY = y - 11;

        ctx.fillStyle = isHovered ? 'rgba(45, 28, 14, 0.95)' : 'rgba(22, 14, 8, 0.86)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, textWidth, boxH, 6);
        ctx.fill();

        ctx.strokeStyle = editMode ? '#50fa7b' : (isHovered ? '#ffffff' : '#d4af37');
        ctx.lineWidth = isHovered ? 1.6 : 1.1;
        ctx.stroke();

        ctx.fillStyle = isHovered ? '#ffffff' : '#ffd700';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fullText, x, boxY + boxH / 2);
    }

    ctx.restore();
}

function findZoneAt(x, y) {
    const zones = getActiveZonesWithScreenCoords();
    for (let i = zones.length - 1; i >= 0; i--) {
        const z = zones[i];
        const dist = Math.hypot(x - z.x, y - z.y);
        const inLabelBox = (magicViewActive || editMode) && Math.abs(x - z.x) <= 75 && Math.abs(y - z.y) <= 18;
        const inHitbox = z.hitbox && x >= z.hitbox.left && x <= z.hitbox.right &&
            y >= z.hitbox.top && y <= z.hitbox.bottom;
        if (inHitbox || (!z.hitbox && dist <= z.r) || inLabelBox) {
            return z;
        }
    }
    return null;
}

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (editMode && draggingZone) {
        const imgRect = getImageRenderRect(getCurrentBgImage());
        const fx = Math.max(0.03, Math.min(0.97, (x - imgRect.x) / imgRect.w));
        const fy = Math.max(0.06, Math.min(0.94, (y - imgRect.y) / imgRect.h));
        const cartImageActive = draggingZone.id === 'yaga_baba' && yagaCartReady &&
            images['yaga_telega'] && images['yaga_telega'].complete &&
            images['yaga_telega'].naturalWidth !== 0;
        if (cartImageActive) {
            draggingZone.fxWhenCartReady = fx;
            draggingZone.fyWhenCartReady = fy;
        } else {
            draggingZone.fx = fx;
            draggingZone.fy = fy;
        }
        saveCustomCoords();
        canvas.style.cursor = 'grabbing';
        return;
    }

    const z = findZoneAt(x, y);
    hoveredZone = z;
    heartHovered = (z && z.ref.id === 'izba_heart');
    if (z) {
        if (editMode) {
            canvas.style.cursor = 'grab';
        } else if (z.cursor === 'feather') {
            canvas.style.cursor = featherCursorUrl;
        } else {
            canvas.style.cursor = 'pointer';
        }
    } else {
        canvas.style.cursor = 'default';
    }
});

canvas.addEventListener('mousedown', (e) => {
    if (!editMode) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const z = findZoneAt(x, y);
    if (z) {
        draggingZone = z.ref;
        canvas.style.cursor = 'grabbing';
    }
});

window.addEventListener('mouseup', () => {
    if (draggingZone) {
        draggingZone = null;
        canvas.style.cursor = 'default';
    }
});

canvas.addEventListener('click', (e) => {
    if (Date.now() < sceneClicksBlockedUntil) {
        e.preventDefault();
        e.stopPropagation();
        return;
    }
    if (editMode) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const z = findZoneAt(x, y);
    if (z && z.action) {
        z.action();
    }
});

function startRoadTravel(roadKey, targetLoc, duration = 4000) {
    if (travelTimer) clearTimeout(travelTimer);
    // Сразу начинаем загрузку картинки дороги и целевой локации
    loadSmartImage(roadKey);
    loadSmartImage(targetLoc);

    currentLoc = roadKey;
    sessionStorage.setItem('GORNITSA_ROAD_STATE', JSON.stringify({
        roadKey, targetLoc, endsAt: Date.now() + duration
    }));
    if (window.GornitsaMedia && typeof GornitsaMedia.onLocationChange === 'function') {
        GornitsaMedia.onLocationChange(roadKey);
    }
    resetFeatherLabelsOnNewScreen();
    updateNavHighlight();
    travelTimer = setTimeout(() => {
        switchLocation(targetLoc);
    }, duration);
}

function restoreLocationFromUrlOrHistory() {
    try {
        const params = new URLSearchParams(window.location.search);
        const g = params.get('gender');
        if (g === 'woman' || g === 'man') {
            userGender = g;
            const gBtn = document.getElementById('genderBtn');
            if (gBtn) gBtn.innerText = userGender === 'man' ? "👤 Пол: Мужской" : "👤 Пол: Женский";
        }
        const hashLoc = (window.location.hash || '').replace('#', '').trim();
        const navigation = performance.getEntriesByType('navigation')[0];
        const savedLoc = sessionStorage.getItem('GORNITSA_LAST_LOC');
        const startLoc = (navigation && navigation.type === 'reload' && savedLoc) ||
            params.get('loc') || params.get('location') || hashLoc || savedLoc;
        if (startLoc && defaultZoneCoords[startLoc]) {
            currentLoc = startLoc;
        }
    } catch (e) {}
    loadSmartImage(getCurrentBgImage() ? currentLoc : 'izba_man');
    if (currentLoc === 'ozero') {
        initializeOzeroScene();
    } else {
        updateNavHighlight();
    }
}

function restoreLocationFromUrlOnly() {
    try {
        const params = new URLSearchParams(window.location.search);
        const g = params.get('gender');
        if (g === 'woman' || g === 'man') {
            userGender = g;
            const gBtn = document.getElementById('genderBtn');
            if (gBtn) gBtn.innerText = userGender === 'man' ? "👤 Пол: Мужской" : "👤 Пол: Женский";
        }
        const hashLoc = (window.location.hash || '').replace('#', '').trim();
        const navigation = performance.getEntriesByType('navigation')[0];
        const savedLoc = sessionStorage.getItem('GORNITSA_LAST_LOC');
        const startLoc = (navigation && navigation.type === 'reload' && savedLoc) ||
            params.get('loc') || params.get('location') || hashLoc || savedLoc;
        if (startLoc && defaultZoneCoords[startLoc]) {
            currentLoc = startLoc;
        }
    } catch (e) {}
    if (currentLoc === 'ozero') {
        initializeOzeroScene();
    } else {
        updateNavHighlight();
    }
}

restoreLocationFromUrlOrHistory();
window.addEventListener('pageshow', () => {
    resizeCanvas();
    restoreLocationFromUrlOnly();
    const navigation = performance.getEntriesByType('navigation')[0];
    if (navigation && navigation.type === 'reload') {
        try {
            const raw = sessionStorage.getItem('GORNITSA_ROAD_STATE');
            if (raw) {
                const road = JSON.parse(raw);
                loadSmartImage(road.roadKey);
                if (defaultZoneCoords[road.targetLoc]) {
                    const remaining = Math.max(0, road.endsAt - Date.now());
                    if (remaining > 0) startRoadTravel(road.roadKey, road.targetLoc, remaining);
                    else switchLocation(road.targetLoc);
                }
            }
        } catch (error) {
            console.error('Не удалось восстановить дорогу:', error);
        }
    } else {
        sessionStorage.removeItem('GORNITSA_ROAD_STATE');
    }
});
window.addEventListener('focus', () => {
    resizeCanvas();
});
requestAnimationFrame(gameLoop);
