/* === АВТОНОМНЫЙ МОДУЛЬ ДИАГНОСТИКИ ПАР (ЛЕСОВИЧОК НА ОЗЕРЕ) === */
(function () {
    const MONTHS = [
        { num: 1, name: 'Январь', days: 31 },
        { num: 2, name: 'Февраль', days: 29 },
        { num: 3, name: 'Март', days: 31 },
        { num: 4, name: 'Апрель', days: 30 },
        { num: 5, name: 'Май', days: 31 },
        { num: 6, name: 'Июнь', days: 30 },
        { num: 7, name: 'Июль', days: 31 },
        { num: 8, name: 'Август', days: 31 },
        { num: 9, name: 'Сентябрь', days: 30 },
        { num: 10, name: 'Октябрь', days: 31 },
        { num: 11, name: 'Ноябрь', days: 30 },
        { num: 12, name: 'Декабрь', days: 31 }
    ];

    const ZODIAC_ORDER = ['Овен', 'Телец', 'Близнецы', 'Рак', 'Лев', 'Дева', 'Весы', 'Скорпион', 'Стрелец', 'Козерог', 'Водолей', 'Рыбы'];
    const SOFT_ZODIACS = ['Телец', 'Близнецы', 'Рак', 'Дева', 'Весы'];
    const ANIMALS = ['Крыса', 'Бык', 'Тигр', 'Кот', 'Дракон', 'Змея', 'Лошадь', 'Коза', 'Обезьяна', 'Петух', 'Собака', 'Свинья'];
    const SOFT_ANIMALS = ['Крыса', 'Змея', 'Лошадь', 'Коза'];
    const TRIADS = [
        ['Крыса', 'Дракон', 'Обезьяна'],
        ['Бык', 'Змея', 'Петух'],
        ['Тигр', 'Лошадь', 'Собака'],
        ['Кот', 'Коза', 'Свинья']
    ];
    const ANIMAL_POWER = {
        'Крыса': 1, 'Обезьяна': 2, 'Дракон': 3,
        'Змея': 1, 'Петух': 2, 'Бык': 3,
        'Лошадь': 1, 'Тигр': 2, 'Собака': 3,
        'Коза': 1, 'Кот': 2, 'Свинья': 3
    };

    let mergedConfig = null;

    async function loadConfig() {
        const base = JSON.parse(JSON.stringify(window.DIAGNOSTIKA_DEFAULT_DATA || {}));
        const texts = JSON.parse(JSON.stringify(window.DIAGNOSTIKA_APP_TEXTS || {}));
        try {
            const res = await fetch('/api/diagnostika/config', { cache: 'no-store' });
            const data = await res.json();
            if (data.ok && data.config) {
                Object.assign(base, data.config);
                if (data.config.texts) {
                    Object.entries(data.config.texts).forEach(([sec, val]) => {
                        if (['app5', 'app8', 'app9_pairs', 'app10_age'].includes(sec) && val && typeof val === 'object') {
                            texts[sec] = { ...(texts[sec] || {}), ...val };
                        } else {
                            texts[sec] = val;
                        }
                    });
                }
            }
        } catch (e) { /* работаем на базовых настройках */ }
        mergedConfig = { ...base, texts };
        return mergedConfig;
    }

    function getCurrentUserId() {
        return localStorage.getItem('user_id')
            || localStorage.getItem('userId')
            || localStorage.getItem('user_email')
            || 'guest';
    }

    function parseDayMonth(dmStr) {
        const [d, m] = String(dmStr || '').trim().split('.').map(Number);
        return { d, m };
    }

    function inRangeDM(day, month, rangeStr) {
        const parts = String(rangeStr || '').split('-');
        if (parts.length !== 2) return false;
        const s = parseDayMonth(parts[0]);
        const e = parseDayMonth(parts[1]);
        const val = month * 100 + day;
        const v1 = s.m * 100 + s.d;
        const v2 = e.m * 100 + e.d;
        if (v1 <= v2) return val >= v1 && val <= v2;
        return val >= v1 || val <= v2;
    }

    function findTransition(day, month, transitions) {
        return (transitions || []).find(tr => inRangeDM(day, month, tr.dates)) || null;
    }

    function detectFixedZodiac(day, month, transitions) {
        for (const tr of (transitions || [])) {
            if (inRangeDM(day, month, tr.dec1)) return { sign: tr.sign1, decade: 1 };
            if (inRangeDM(day, month, tr.dec2)) return { sign: tr.sign1, decade: 2 };
            if (inRangeDM(day, month, tr.dec3)) return { sign: tr.sign1, decade: 3 };
        }
        return { sign: 'Овен', decade: 1 };
    }

    function getDecadeForSign(day, month, sign, transitions) {
        const tr = (transitions || []).find(t => t.sign1 === sign);
        if (!tr) return 1;
        if (inRangeDM(day, month, tr.dec1)) return 1;
        if (inRangeDM(day, month, tr.dec2)) return 2;
        return 3;
    }

    function getAnimalByYear(year) {
        const idx = ((year - 1924) % 12 + 12) % 12;
        return { index: idx + 1, name: ANIMALS[idx] };
    }

    function reduceNumber(n) {
        let s = Number(n);
        while (s > 9) {
            s = String(s).split('').reduce((a, b) => a + Number(b), 0);
        }
        return s;
    }

    function ensureModal() {
        let overlay = document.getElementById('diagModalOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'diagModalOverlay';
            overlay.className = 'diag-modal-overlay';
            overlay.innerHTML = `
                <div class="diag-modal-window">
                    <div class="diag-header">
                        <h3 id="diagModalTitle">Диагностика пар</h3>
                        <button class="diag-close-btn" id="diagCloseBtn">✕ Закрыть</button>
                    </div>
                    <div class="diag-body" id="diagModalBody"></div>
                </div>
            `;
            document.body.appendChild(overlay);
            document.getElementById('diagCloseBtn').onclick = () => overlay.classList.remove('open');
        }
        return overlay;
    }

    function createEmptyPerson(defaultGender = '') {
        return {
            gender: defaultGender,
            month: '',
            day: '',
            zodiac: '',
            decade: 1,
            needsKfm: false,
            kfmConfirmed: false,
            year: '',
            yearConfirmed: false,
            blood: '',
            bloodSkipped: false
        };
    }

    let state = {
        viewer: '',
        p1: createEmptyPerson(),
        p2: createEmptyPerson()
    };

    function resetAll() {
        state = {
            viewer: '',
            p1: createEmptyPerson(),
            p2: createEmptyPerson()
        };
        renderWizard();
    }

    function renderPersonBlock(personKey, titleText, isLocked) {
        const p = state[personKey];
        const cfg = mergedConfig;
        if (isLocked) return '';

        const monthObj = MONTHS.find(m => m.num === Number(p.month));
        const maxDays = monthObj ? monthObj.days : 31;

        let daysOptions = '<option value="">День</option>';
        for (let d = 1; d <= maxDays; d++) {
            daysOptions += `<option value="${d}" ${Number(p.day) === d ? 'selected' : ''}>${d}</option>`;
        }

        let yearsOptions = '<option value="">Год</option>';
        for (let y = 2025; y >= 1900; y--) {
            yearsOptions += `<option value="${y}" ${Number(p.year) === y ? 'selected' : ''}>${y}</option>`;
        }

        const tr = (p.month && p.day) ? findTransition(Number(p.day), Number(p.month), cfg.transitions) : null;

        let kfmHtml = '';
       if (tr && !p.kfmConfirmed) {
            kfmHtml = `
                <div class="diag-kfm-card">
                    <b>Дата рождения в переходном периоде (${tr.pair}: ${tr.dates}).</b><br>
                    Выберите характер:
                    <div style="margin-top:8px;">
                        <label style="display:block; margin-bottom:10px; cursor:pointer;">
                            <input type="radio" name="kfm_${personKey}" value="${tr.sign1}" ${p.zodiac === tr.sign1 && p.kfmConfirmed ? 'checked' : ''}>
                            <b>Вариант 1 (${tr.type1}):</b>
                            <div>${cfg.kfmTexts[tr.type1] || ''}</div>
                        </label>
                        <label style="display:block; margin-bottom:10px; cursor:pointer;">
                            <input type="radio" name="kfm_${personKey}" value="${tr.sign2}" ${p.zodiac === tr.sign2 && p.kfmConfirmed ? 'checked' : ''}>
                            <b>Вариант 2 (${tr.type2}):</b>
                            <div>${cfg.kfmTexts[tr.type2] || ''}</div>
                        </label>
                        <button type="button" class="diag-btn secondary" data-kfm-unknown="${personKey}">Не могу узнать себя / партнёра</button>
                    </div>
                </div>
            `;
        }

        const canShowYear = Boolean(p.gender && p.month && p.day && p.zodiac && (!tr || p.kfmConfirmed));
        const canShowConfirmYear = canShowYear && Boolean(p.year) && !p.yearConfirmed;
        const canShowBlood = canShowYear && p.yearConfirmed;

        return `
            <div class="diag-step-box">
                <h4 style="margin-top:0;">${titleText}</h4>
                <div class="diag-row">
                    <label>Пол:</label>
                    <select class="diag-select" data-field="${personKey}.gender" disabled>
                        <option value="">— выберите —</option>
                        <option value="M" ${p.gender === 'M' ? 'selected' : ''}>Мужчина</option>
                        <option value="W" ${p.gender === 'W' ? 'selected' : ''}>Женщина</option>
                    </select>
                </div>

                ${p.gender ? `
                <div class="diag-row">
                    <label>Месяц рождения:</label>
                    <select class="diag-select" data-field="${personKey}.month">
                        <option value="">Месяц</option>
                        ${MONTHS.map(m => `<option value="${m.num}" ${Number(p.month) === m.num ? 'selected' : ''}>${m.name}</option>`).join('')}
                    </select>
                </div>` : ''}

                ${p.month ? `
                <div class="diag-row">
                    <label>День рождения:</label>
                    <select class="diag-select" data-field="${personKey}.day">
                        ${daysOptions}
                    </select>
                    ${(p.day && p.zodiac && (!tr || p.kfmConfirmed)) ? `<span class="diag-zodiac-badge"> ${p.zodiac}</span>` : ''}
                </div>` : ''}

                ${kfmHtml}

                ${canShowYear ? `
                <div class="diag-row" style="margin-top:12px;">
                    <label>Год рождения:</label>
                    <select class="diag-select" data-field="${personKey}.year">
                        ${yearsOptions}
                    </select>
                </div>` : ''}

                ${canShowConfirmYear ? `
                <div>
                    <button type="button" class="diag-btn confirm-big" data-confirm-year="${personKey}">ПОДТВЕРЖДАЮ</button>
                </div>` : ''}

                ${canShowBlood ? `
                <div class="diag-row" style="margin-top:12px;">
                    <label>Группа крови:</label>
                    <select class="diag-select" data-field="${personKey}.blood" ${(state.p1.bloodSkipped || p.bloodSkipped) ? 'disabled' : ''}>
                        <option value="">— выберите группу —</option>
                        <option value="1" ${p.blood === '1' ? 'selected' : ''}>I (1 группа)</option>
                        <option value="2" ${p.blood === '2' ? 'selected' : ''}>II (2 группа)</option>
                        <option value="3" ${p.blood === '3' ? 'selected' : ''}>III (3 группа)</option>
                        <option value="4" ${p.blood === '4' ? 'selected' : ''}>IV (4 группа)</option>
                        <option value="unknown" ${p.blood === 'unknown' ? 'selected' : ''}>Не знаю / не уверен</option>
                    </select>
                </div>
                <div id="bloodHelper_${personKey}"></div>` : ''}
            </div>
        `;
    }

    function renderBloodHelper(personKey) {
        const box = document.getElementById(`bloodHelper_${personKey}`);
        if (!box) return;
        const p = state[personKey];
      if (p.blood !== 'unknown' || p.bloodSkipped) {
            box.innerHTML = '';
            return;
        }
        const cfg = mergedConfig;
        let html = `<div class="diag-kfm-card"><b>Короткие характеристики групп крови (выберите подходящую):</b><div style="margin-top:8px;">`;
        ['1', '2', '3', '4'].forEach(g => {
            html += `
                <div class="diag-blood-card">
                    <b>${g}-я группа крови:</b>
                    ${cfg.bloodShort[g] || ''}
                    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
                        <button type="button" class="diag-btn" data-pick-blood="${personKey}:${g}">Выбрать ${g}-ю группу</button>
                        <button type="button" class="diag-btn secondary" data-more-blood="${personKey}:${g}">Хочу посмотреть подробнее</button>
                    </div>
                    <div id="bloodMore_${personKey}_${g}" style="display:none; margin-top:8px; border-top:1px dashed #90caf9; padding-top:8px;">
                        ${cfg.bloodFull[g] || ''}
                    </div>
                </div>
            `;
        });
        html += `
            <div style="margin-top:12px; padding:10px; background:#fff3cd; border:1px solid #ffeeba; border-radius:8px;">
                <b>Если не знаете группу крови и не можете определить по характеристикам:</b><br>
                Диагностика будет учитываться без группы крови.<br>
                <div style="margin-top:8px; display:flex; gap:10px;">
                    <button type="button" class="diag-btn" data-blood-agree="${personKey}">Согласен</button>
                    <button type="button" class="diag-btn secondary" data-blood-disagree="${personKey}">Не согласен</button>
                </div>
            </div>
        </div></div>`;
        box.innerHTML = html;
    }

    function isPersonComplete(p, skipBloodGlobal) {
        if (!p.gender || !p.month || !p.day || !p.zodiac || !p.year || !p.yearConfirmed) return false;
        if (skipBloodGlobal) return true;
        return (['1', '2', '3', '4'].includes(p.blood) || p.bloodSkipped);
    }

    function renderWizard() {
        const body = document.getElementById('diagModalBody');
        const cfg = mergedConfig;
        const priceDiag = cfg.prices?.diagnostika ?? 10;

        const viewerImg = state.viewer === 'M' ? cfg.images.viewer_m
            : (state.viewer === 'W' ? cfg.images.viewer_w : '');

        const p1Done = isPersonComplete(state.p1, false);
        const skipP2Blood = state.p1.bloodSkipped;
        const p2Done = p1Done && isPersonComplete(state.p2, skipP2Blood);

        body.innerHTML = `
            <div class="diag-step-box">
                <div class="diag-row">
                    <label>Кто смотрит диагностику:</label>
                    <select class="diag-select" id="diagViewerSelect">
                        <option value="">— выберите —</option>
                        <option value="M" ${state.viewer === 'M' ? 'selected' : ''}>Смотрит МУЖЧИНА</option>
                        <option value="W" ${state.viewer === 'W' ? 'selected' : ''}>Смотрит ЖЕНЩИНА</option>
                    </select>
                </div>
                ${viewerImg ? `
                <div class="diag-viewer-preview">
                    <img src="${viewerImg}" alt="Кто смотрит">
                    <div><b>${state.viewer === 'M' ? 'Смотрит МУЖЧИНА' : 'Смотрит ЖЕНЩИНА'}</b><br>Первыми заполняются данные того, кто смотрит диагностику.</div>
                </div>` : ''}
            </div>

            ${state.viewer ? renderPersonBlock('p1', 'Ваши данные, или человека, для кого вы смотрите:', false) : ''}
            ${p1Done ? renderPersonBlock('p2', 'Данные партнёра:', false) : ''}

            ${p2Done ? `
            <div class="diag-step-box" style="text-align:center; background:#f3fbf4;">
                <p style="margin:0 0 10px 0;">Стоимость расчёта диагностики: <b>${priceDiag} монет</b> (отчёт навсегда сохранится в Сундуке).</p>
                <button type="button" class="diag-btn confirm-big" id="diagRunReportBtn">Получить результат диагностики (${priceDiag} монет)</button>
            </div>` : ''}
        `;

renderBloodHelper('p1');
        renderBloodHelper('p2');
        bindWizardEvents();
    }

    function bindWizardEvents() {
        const body = document.getElementById('diagModalBody');
        const viewerSel = document.getElementById('diagViewerSelect');
        if (viewerSel) {
            viewerSel.onchange = () => {
                state.viewer = viewerSel.value;
                state.p1 = createEmptyPerson(state.viewer);
                state.p2 = createEmptyPerson(state.viewer === 'M' ? 'W' : (state.viewer === 'W' ? 'M' : ''));
                renderWizard();
            };
        }

        body.querySelectorAll('[data-field]').forEach(el => {
            el.onchange = () => {
                const [pk, field] = el.dataset.field.split('.');
                const p = state[pk];
                p[field] = el.value;
                if (field === 'month') {
                    p.day = '';
                    p.zodiac = '';
                    p.kfmConfirmed = false;
                }
                if (field === 'day' && p.month && p.day) {
                    const tr = findTransition(Number(p.day), Number(p.month), mergedConfig.transitions);
                    if (tr) {
                        p.zodiac = '';
                        p.kfmConfirmed = false;
                    } else {
                        const det = detectFixedZodiac(Number(p.day), Number(p.month), mergedConfig.transitions);
                        p.zodiac = det.sign;
                        p.decade = det.decade;
                        p.kfmConfirmed = true;
                    }
                }
                if (field === 'year') {
                    p.yearConfirmed = false;
                }
                if (field === 'blood') {
                    p.bloodSkipped = false;
                }
                renderWizard();
            };
        });

        ['p1', 'p2'].forEach(pk => {
            body.querySelectorAll(`input[name="kfm_${pk}"]`).forEach(radio => {
                radio.onchange = () => {
                    const p = state[pk];
                    p.zodiac = radio.value;
                    p.decade = getDecadeForSign(Number(p.day), Number(p.month), p.zodiac, mergedConfig.transitions);
                    p.kfmConfirmed = true;
                    renderWizard();
                };
            });
        });

        body.querySelectorAll('[data-kfm-unknown]').forEach(btn => {
            btn.onclick = () => {
                alert('Заполнение диагностики остановлено: узнайте точно знак Зодиака и начните заново.');
                resetAll();
            };
        });

        body.querySelectorAll('[data-confirm-year]').forEach(btn => {
            btn.onclick = () => {
                state[btn.dataset.confirmYear].yearConfirmed = true;
                renderWizard();
            };
        });

        body.querySelectorAll('[data-pick-blood]').forEach(btn => {
            btn.onclick = () => {
                const [pk, g] = btn.dataset.pickBlood.split(':');
                state[pk].blood = g;
                state[pk].bloodSkipped = false;
                renderWizard();
            };
        });

        body.querySelectorAll('[data-more-blood]').forEach(btn => {
            btn.onclick = () => {
                const [pk, g] = btn.dataset.moreBlood.split(':');
                const div = document.getElementById(`bloodMore_${pk}_${g}`);
                if (div) div.style.display = div.style.display === 'none' ? 'block' : 'none';
            };
        });

        body.querySelectorAll('[data-blood-agree]').forEach(btn => {
            btn.onclick = () => {
                const pk = btn.dataset.bloodAgree;
                state[pk].bloodSkipped = true;
                if (pk === 'p1') {
                    state.p2.bloodSkipped = true;
                } else {
                    alert('Результат Диагностики будет без учитывания группы крови.');
                }
                renderWizard();
            };
        });

        body.querySelectorAll('[data-blood-disagree]').forEach(btn => {
            btn.onclick = () => resetAll();
        });

        const runBtn = document.getElementById('diagRunReportBtn');
        if (runBtn) {
            runBtn.onclick = handleRunDiagnostics;
        }
    }

    // === ЛОГИЧЕСКИЙ ДВИЖОК ОТЧЁТА (ПОСЛЕДОВАТЕЛЬНОСТЬ КНИГИ) ===
    function buildDiagnosticReport() {
        const cfg = mergedConfig;
        const T = cfg.texts;
        const UI = T.ui || {};
        const p1 = state.p1;
        const p2 = state.p2;
        const vec = `${p1.gender === 'M' ? 'М' : 'Ж'}-${p2.gender === 'M' ? 'М' : 'Ж'}`;

        const man = p1.gender === 'M' ? p1 : p2;
        const woman = p1.gender === 'W' ? p1 : p2;
        const manAnimal = getAnimalByYear(Number(man.year));
        const womanAnimal = getAnimalByYear(Number(woman.year));
        const p1Animal = getAnimalByYear(Number(p1.year));
        const p2Animal = getAnimalByYear(Number(p2.year));

// УРОВЕНЬ 1: ЗОДИАК (Приложение № 5 + поправки 5.2 — оси 1-1, 2-12/12-2, 3-11/11-3, 4-10/10-4, 5-9/9-5, 6-8/8-6, 7-7)
        const idx1 = ZODIAC_ORDER.indexOf(p1.zodiac);
        const idx2 = ZODIAC_ORDER.indexOf(p2.zodiac);
        const step = ((idx2 - idx1 + 12) % 12) + 1;
        const axisMap = {
            1: '1-1',
            2: '2-12', 12: '12-2',
            3: '3-11', 11: '11-3',
            4: '4-10', 10: '10-4',
            5: '5-9', 9: '9-5',
            6: '6-8', 8: '8-6',
            7: '7-7'
        };
        const axisLabel = axisMap[step] || '1-1';
        let lvl1Card = { color: 'red', title: `Уровень 1. Взаимоотношения характеров (${vec}, ось ${axisLabel})`, text: '' };

        const isManSoftYear = SOFT_ANIMALS.includes(manAnimal.name);
        const overrideRule = isManSoftYear ? T.app5_overrides?.[man.zodiac] : null;

        if (overrideRule && woman.zodiac === overrideRule.conflictWith) {
            lvl1Card = {
                color: 'red',
                title: `Уровень 1. Взаимоотношения характеров (${p1.zodiac} — ${p2.zodiac}, ось 1–1)`,
                text: overrideRule.text
            };
        } else if (overrideRule && woman.zodiac === overrideRule.matchWith) {
            const base7 = T.app5[`${vec}_7-7_гармония`];
            lvl1Card = {
                color: 'green',
                title: `Уровень 1. Взаимоотношения характеров (${p1.zodiac} — ${p2.zodiac}, ось 7–7)`,
                text: `${overrideRule.text}<br><br>${base7 ? base7.text : ''}`
            };
        } else if (step === 1) {
            const sameDec = Number(p1.decade) === Number(p2.decade);
            if (vec === 'М-Ж') {
                const key = sameDec ? 'М-Ж_1-1_одинаковые_декады' : (SOFT_ZODIACS.includes(p1.zodiac) ? 'М-Ж_1-1_мягкий_разные_декады' : 'М-Ж_1-1_разные_декады');
                lvl1Card = T.app5[key];
            } else {
                const key = sameDec ? 'Ж-М_1-1_одинаковые_декады' : 'Ж-М_1-1_разные_декады';
                lvl1Card = T.app5[key];
            }
        } else if (step === 7) {
            const manSoft = SOFT_ZODIACS.includes(man.zodiac);
            const womanSoft = SOFT_ZODIACS.includes(woman.zodiac);
            if (vec === 'М-Ж') {
                const key = (manSoft && !womanSoft) ? 'М-Ж_7-7_сильная_ж' : 'М-Ж_7-7_гармония';
                lvl1Card = T.app5[key];
            } else {
                const key = (!womanSoft && manSoft) ? 'Ж-М_7-7_мягкий_м' : 'Ж-М_7-7_гармония';
                lvl1Card = T.app5[key];
            }
        } else {
            lvl1Card = T.app5[`${vec}_${axisLabel}`] || lvl1Card;
        }
        // УРОВЕНЬ 2: ИНТЕРЕСЫ В ЖИЗНИ (Приложения № 6 и № 7)
        const n1 = reduceNumber(p1.day);
        const n2 = reduceNumber(p2.day);
        let lvl2Card = T.app6_7.none;
        const isSameVibro = (n1 === n2) || (n1 === 2 && n2 === 7) || (n1 === 7 && n2 === 2);
        const isPartialPair = (
            (Number(p1.month) === 2 && [1, 3, 7, 9].includes(n1) && [3, 4, 8].includes(n2)) ||
            (Number(p1.month) === 3 && [1, 2, 4, 7].includes(n1) && [3, 4, 9].includes(n2)) ||
            (Number(p1.month) === 6 && [1, 3, 4, 8, 9].includes(n1) && [2, 5, 7].includes(n2)) ||
            (Number(p1.month) === 7 && [3, 5, 7].includes(n1) && [4, 7].includes(n2)) ||
            (Number(p1.month) === 11 && [4, 7].includes(n1) && [4, 9].includes(n2)) ||
            (Number(p1.month) === 12 && [1, 4].includes(n1) && n2 === 3)
        );
        if (isSameVibro) {
            lvl2Card = T.app6_7.mutual;
        } else if (isPartialPair) {
            lvl2Card = T.app6_7.partial;
        }

        // УРОВЕНЬ 3: ТЕМПЕРАМЕНТ И ГРУППЫ КРОВИ (Приложение № 8)
        let lvl3Html = '';
        if (!p1.bloodSkipped && !p2.bloodSkipped && ['1', '2', '3', '4'].includes(p1.blood) && ['1', '2', '3', '4'].includes(p2.blood)) {
            const bKey = `${vec}_${p1.blood}-${p2.blood}`;
            const bCard = T.app8[bKey];
            if (bCard) {
              lvl3Html = `
                    <div class="diag-report-level ${bCard.color}">
                       <h4>${UI.lvl3Prefix || 'Уровень 3. Темперамент и близкие взаимоотношения'}</h4>
                        <div>${bCard.text}</div>
                    </div>
                `;
            }
        } else {
            lvl3Html = `
                <div class="diag-report-level yellow">
                    <h4>${UI.lvl3Prefix || 'Уровень 3. Темперамент и близкие взаимоотношения'}</h4>
                    <div>Группа крови не указана — уровень не учитывается в данном расчёте.</div>
                </div>
            `;
       }

        // УРОВЕНЬ 4: СОЦИАЛЬНЫЕ ХАРАКТЕРЫ ПО ГОДАМ (по таблице номеров 1–12 из книги)
        const pairKey = `(${vec}) ${p1Animal.index}_${p2Animal.index}`;
        const lvl4Card = (T.app9_pairs && T.app9_pairs[pairKey])
            ? T.app9_pairs[pairKey]
            : T.app9_different_triad;

        // УРОВЕНЬ 5: РАЗНИЦА В ВОЗРАСТЕ (8 лет, с учётом кто смотрит)
        const p1OlderBy = Number(p2.year) - Number(p1.year); // > 0, если 1-й партнёр старше 2-го
        const ageTexts = T.app10_age || {};
        let lvl5Card = ageTexts.diff_le_8 || { color: 'green', title: '', text: '' };
        if (state.viewer === 'M') {
            if (p1OlderBy > 8) lvl5Card = ageTexts.man_older_8 || lvl5Card;
            else if (p1OlderBy < -8) lvl5Card = ageTexts.man_younger_8 || lvl5Card;
        } else {
            if (p1OlderBy > 8) lvl5Card = ageTexts.woman_older_8 || lvl5Card;
            else if (p1OlderBy < -8) lvl5Card = ageTexts.woman_younger_8 || lvl5Card;
        }

        const useBlood = !p1.bloodSkipped && !p2.bloodSkipped && ['1', '2', '3', '4'].includes(p1.blood) && ['1', '2', '3', '4'].includes(p2.blood);
        const p1Blood = useBlood ? ` (${p1.blood}-я группа крови)` : '';
        const p2Blood = useBlood ? ` (${p2.blood}-я группа крови)` : '';
        const p1Label = `${p1.gender === 'M' ? 'Мужчина' : 'Женщина'}: ${p1.day}.${String(p1.month).padStart(2, '0')}.${p1.year}${p1Blood}`;
        const p2Label = `${p2.gender === 'M' ? 'Мужчина' : 'Женщина'}: ${p2.day}.${String(p2.month).padStart(2, '0')}.${p2.year}${p2Blood}`;

       const hasConflicts = [lvl1Card, lvl2Card, lvl4Card, lvl5Card].some(c => c && c.color !== 'green') ||
            (lvl3Html.includes('diag-report-level red') || lvl3Html.includes('diag-report-level yellow'));

       const reportHtml = `
            <div style="margin-bottom:14px; padding:10px 14px; background:#f3e9dc; border-radius:8px; border:1px solid #c9b393; color:#000;">
                <b>Смотрит:</b> ${state.viewer === 'M' ? (UI.viewerManOption || 'Мужчина') : (UI.viewerWomanOption || 'Женщина')}<br>
                <b>1-й партнёр:</b> ${p1Label}<br>
                <b>2-й партнёр:</b> ${p2Label}
            </div>

            <div class="diag-report-level ${lvl1Card.color}">
                <h4>${UI.lvl1Prefix || 'Уровень 1. Взаимоотношения характеров'}</h4>
                <div>${lvl1Card.text}</div>
            </div>

            <div class="diag-report-level ${lvl2Card.color}">
                <h4>${UI.lvl2Prefix || 'Уровень 2. Интересы в жизни'}</h4>
                <div>${lvl2Card.text}</div>
            </div>

            ${lvl3Html}

            <div class="diag-report-level ${lvl4Card.color}">
                <h4>${UI.lvl4Prefix || 'Уровень 4. Социальные характеры'}</h4>
                <div>${lvl4Card.text}</div>
            </div>

            <div class="diag-report-level ${lvl5Card.color}">
                <h4>${UI.lvl5Prefix || 'Уровень 5. Разница в возрасте'}</h4>
                <div>${lvl5Card.text}</div>
            </div>

            <div class="diag-report-level">
                <div>${cfg.levels6to15 || ''}</div>
            </div>

            <div class="diag-report-level ${hasConflicts ? 'red' : 'green'}">
                <h4>${hasConflicts ? (UI.summaryWarnTitle || 'Итог диагностики: Выявлены зоны риска в семейной жизни') : (UI.summaryGreenTitle || 'Итог диагностики: Гармоничная совместимость по проверенным уровням')}</h4>
                <div>${hasConflicts ? (UI.summaryWarnText || '') : (UI.summaryGreenText || '')}</div>
            </div>
        `;

        return { reportHtml, p1Label, p2Label };
    }

    async function handleRunDiagnostics() {
        const price = Number(mergedConfig.prices?.diagnostika ?? 10);
        if (window.GornitsaWallet && typeof window.GornitsaWallet.payCash === 'function') {
            const res = window.GornitsaWallet.payCash(price, 'leshiy_diagnostika', 'Диагностика пар у Лесовичка');
            if (!res.ok) {
                alert(res.msg || `Недостаточно монет! Требуется ${price} монет.`);
                return;
            }
        }

        const { reportHtml, p1Label, p2Label } = buildDiagnosticReport();

        try {
            await fetch('/api/diagnostika/archive', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: getCurrentUserId(),
                    viewer_role: state.viewer === 'M' ? 'Смотрит Мужчина' : 'Смотрит Женщина',
                    person1_label: p1Label,
                    person2_label: p2Label,
                    report_html: reportHtml,
                    meta: state
                })
            });
        } catch (e) { /* архив сохранится при доступности сервера */ }

        const body = document.getElementById('diagModalBody');
        body.innerHTML = `
            ${reportHtml}
            <div style="text-align:center; margin-top:16px;">
                <button type="button" class="diag-btn" id="diagNewBtn">Провести новую диагностику</button>
            </div>
        `;
        document.getElementById('diagNewBtn').onclick = () => resetAll();
    }

    window.openDiagnostikaLesovichok = async function () {
        const overlay = ensureModal();
        document.getElementById('diagModalTitle').textContent = 'Диагностика пар';
        overlay.classList.add('open');
        await loadConfig();
        resetAll();
    };
})();