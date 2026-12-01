/* === АВТОНОМНЫЙ МОДУЛЬ АДМИНИСТРИРОВАНИЯ ДИАГНОСТИКИ ПАР === */
(function () {
    let currentCfg = null;

    async function loadAdminDiagData() {
        const base = JSON.parse(JSON.stringify(window.DIAGNOSTIKA_DEFAULT_DATA || {}));
        const texts = JSON.parse(JSON.stringify(window.DIAGNOSTIKA_APP_TEXTS || {}));
        try {
            const res = await fetch('/api/diagnostika/config');
            const data = await res.json();
            if (data.ok && data.config) {
                Object.assign(base, data.config);
                if (data.config.texts) Object.assign(texts, data.config.texts);
            }
        } catch (e) { /* работаем на базовых данных */ }
        currentCfg = { ...base, texts };
        return currentCfg;
    }

    async function saveAdminDiagData(payload) {
        const res = await fetch('/api/diagnostika/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ config: payload })
        });
        const data = await res.json();
        if (data.ok) {
            alert('Настройки и тексты Диагностики сохранены в базу данных!');
        } else {
            alert('Ошибка сохранения: ' + (data.error || 'неизвестно'));
        }
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&')
            .replace(/</g, '<')
            .replace(/>/g, '>')
            .replace(/"/g, '"');
    }

    window.renderAdminDiagnostikaPanel = async function (containerEl) {
        const root = typeof containerEl === 'string' ? document.querySelector(containerEl) : containerEl;
        if (!root) return;

        root.innerHTML = '<div style="padding:16px;">Загрузка настроек Диагностики пар...</div>';
        const cfg = await loadAdminDiagData();

        const kfmOptions = (selected) => ['К', 'Ф', 'М'].map(v =>
            `<option value="${v}" ${selected === v ? 'selected' : ''}>${v}</option>`
        ).join('');

        root.innerHTML = `
        <style>
                #adminDiagnostikaPanelWrap,
                #adminDiagnostikaPanelWrap * {
                    color: #000000 !important;
                }
                #adminDiagnostikaPanelWrap button {
                    color: #ffffff !important;
                }
                #adminDiagnostikaPanelWrap textarea {
                    min-height: 260px !important;
                    height: auto !important;
                    font-size: 15px !important;
                    line-height: 1.5 !important;
                    color: #000000 !important;
                    background: #ffffff !important;
                    border: 1.5px solid #555555 !important;
                    border-radius: 6px !important;
                    box-sizing: border-box !important;
                }
                #adminDiagnostikaPanelWrap input[type="text"],
                #adminDiagnostikaPanelWrap input[type="number"],
                #adminDiagnostikaPanelWrap select {
                    color: #000000 !important;
                    background: #ffffff !important;
                    font-size: 15px !important;
                }
            </style>
            <div style="background:#fff; border:1px solid #d0d7de; border-radius:12px; padding:20px; font-family:Arial, sans-serif; color:#1f2328;">
                <h2 style="margin-top:0;">Управление Диагностикой пар (Лесовичок и Сундук)</h2>

                <!-- 1. ЦЕНЫ В МОНЕТАХ -->
                <div style="background:#f6f8fa; padding:14px; border-radius:8px; margin-bottom:20px; border:1px solid #d0d7de;">
                    <h3 style="margin-top:0;">1. Тарифы в монетах</h3>
                    <div style="display:flex; gap:20px; flex-wrap:wrap; align-items:center;">
                        <label>Цена диагностики у Лесовичка:
                            <input type="number" id="admDiagPrice" value="${Number(cfg.prices?.diagnostika ?? 10)}" min="0" style="width:80px; padding:6px; margin-left:6px;">
                        </label>
                        <label>Цена входа в Архив (Сундук):
                            <input type="number" id="admArchPrice" value="${Number(cfg.prices?.archiv ?? 1)}" min="0" style="width:80px; padding:6px; margin-left:6px;">
                        </label>
                        <button type="button" id="saveDiagPricesBtn" style="background:#1a73e8; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить цены</button>
                    </div>
                </div>

                <!-- 2. ПЕРЕХОДНЫЕ ЗНАЧЕНИЯ ЗНАКОВ И ДЕКАДЫ -->
                <div style="background:#f6f8fa; padding:14px; border-radius:8px; margin-bottom:20px; border:1px solid #d0d7de; overflow-x:auto;">
                    <h3 style="margin-top:0;">2. Переходные значения знаков, границы декад и комбинации К–Ф–М</h3>
                    <table style="width:100%; border-collapse:collapse; font-size:14px; background:#fff;">
                        <thead>
                            <tr style="background:#eaeef2;">
                                <th style="padding:8px; border:1px solid #d0d7de;">Знаки</th>
                                <th style="padding:8px; border:1px solid #d0d7de;">Переходная дата</th>
                                <th style="padding:8px; border:1px solid #d0d7de;">1-я декада</th>
                                <th style="padding:8px; border:1px solid #d0d7de;">2-я декада</th>
                                <th style="padding:8px; border:1px solid #d0d7de;">3-я декада</th>
                                <th style="padding:8px; border:1px solid #d0d7de;">Комбинация</th>
                            </tr>
                        </thead>
                        <tbody id="admTransitionsBody">
                            ${(cfg.transitions || []).map((tr, i) => `
                                <tr data-tr-idx="${i}">
                                    <td style="padding:6px; border:1px solid #d0d7de; font-weight:bold;">${escapeHtml(tr.pair)}</td>
                                    <td style="padding:6px; border:1px solid #d0d7de;"><input type="text" data-k="dates" value="${escapeHtml(tr.dates)}" style="width:105px; padding:4px;"></td>
                                    <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec1" value="${escapeHtml(tr.dec1)}" style="width:105px; padding:4px;"></td>
                                    <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec2" value="${escapeHtml(tr.dec2)}" style="width:105px; padding:4px;"></td>
                                    <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec3" value="${escapeHtml(tr.dec3)}" style="width:105px; padding:4px;"></td>
                                    <td style="padding:6px; border:1px solid #d0d7de; white-space:nowrap;">
                                        <select data-k="type1" style="padding:4px;">${kfmOptions(tr.type1)}</select> -
                                        <select data-k="type2" style="padding:4px;">${kfmOptions(tr.type2)}</select>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    <button type="button" id="saveTransitionsBtn" style="margin-top:10px; background:#1a73e8; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить даты и декады</button>
                </div>

                <!-- 3. СВОЙСТВА ЗОДИАКА (К, Ф, М) -->
                <div style="background:#f6f8fa; padding:14px; border-radius:8px; margin-bottom:20px; border:1px solid #d0d7de;">
                    <h3 style="margin-top:0;">3. Свойства Зодиака при переходных датах (К, Ф, М)</h3>
                    ${['К', 'Ф', 'М'].map(type => `
                        <div style="margin-bottom:12px;">
                            <b>Тип ${type}:</b><br>
                            <textarea id="admKfm_${type}" rows="5" style="width:100\%; padding:8px; font-family:monospace; font-size:13px;">${escapeHtml(cfg.kfmTexts?.[type] || '')}</textarea>
                        </div>
                    `).join('')}
                    <button type="button" id="saveKfmBtn" style="background:#1a73e8; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить тексты К–Ф–М</button>
                </div>

                <!-- 4. ХАРАКТЕРИСТИКИ ГРУПП КРОВИ (КОРОТКИЕ И ПОДРОБНЫЕ) -->
                <div style="background:#f6f8fa; padding:14px; border-radius:8px; margin-bottom:20px; border:1px solid #d0d7de;">
                    <h3 style="margin-top:0;">4. Характеристики групп крови (1–4 группы)</h3>
                    ${['1', '2', '3', '4'].map(g => `
                        <div style="background:#fff; border:1px solid #d0d7de; border-radius:8px; padding:10px; margin-bottom:10px;">
                            <b>Группа крови ${g} — короткая характеристика:</b>
                            <textarea id="admBloodShort_${g}" rows="3" style="width:100\%; padding:6px; margin-top:4px; font-size:13px;">${escapeHtml(cfg.bloodShort?.[g] || '')}</textarea>
                            <b>Группа крови ${g} — подробная характеристика:</b>
                            <textarea id="admBloodFull_${g}" rows="5" style="width:100\%; padding:6px; margin-top:4px; font-size:13px;">${escapeHtml(cfg.bloodFull?.[g] || '')}</textarea>
                        </div>
                    `).join('')}
                    <button type="button" id="saveBloodBtn" style="background:#1a73e8; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить характеристики групп крови</button>
                </div>

                <!-- 5. ТЕКСТЫ ПРИЛОЖЕНИЙ № 5–10 И УРОВНИ 6–15 -->
                <div style="background:#f6f8fa; padding:14px; border-radius:8px; margin-bottom:10px; border:1px solid #d0d7de;">
                    <h3 style="margin-top:0;">5. Карточки отчёта (Приложения № 5, 6–7, 8, 9, 10 и Уровни 6–15)</h3>
                    <div style="margin-bottom:10px;">
                        <label>Выберите раздел для редактирования:
                            <select id="admSectionSelect" style="padding:6px; margin-left:8px; font-size:14px;">
                                <option value="app5">Приложение № 5 — Реакции знаков Зодиака</option>
                                <option value="app5_overrides">Приложение № 5.2 — Поправки мягких годов мужчины</option>
                                <option value="app6_7">Приложения № 6 и № 7 — Интересы в жизни</option>
                                <option value="app8">Приложение № 8 — Сочетания групп крови (32 пары)</option>
                                <option value="app9_10">Приложения № 9 и № 10 — Годы рождения и разница возраста</option>
                                <option value="levels6to15">Уровни 6–15 — Памятка для самостоятельной проверки</option>
                            </select>
                        </label>
                    </div>
                    <div id="admSectionEditor"></div>
                    <button type="button" id="saveAppTextsBtn" style="margin-top:12px; background:#2e7d32; color:#fff; border:none; padding:10px 20px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить все тексты раздела</button>
                </div>
            </div>
        `;

        // Привязка кнопок сохранения 1–4
        document.getElementById('saveDiagPricesBtn').onclick = () => {
            cfg.prices = {
                diagnostika: Number(document.getElementById('admDiagPrice').value || 0),
                archiv: Number(document.getElementById('admArchPrice').value || 0)
            };
            saveAdminDiagData({ prices: cfg.prices });
        };

        document.getElementById('saveTransitionsBtn').onclick = () => {
            root.querySelectorAll('#admTransitionsBody tr').forEach(trEl => {
                const idx = Number(trEl.dataset.trIdx);
                const row = cfg.transitions[idx];
                trEl.querySelectorAll('[data-k]').forEach(inp => {
                    row[inp.dataset.k] = inp.value.trim();
                });
            });
            saveAdminDiagData({ transitions: cfg.transitions });
        };

        document.getElementById('saveKfmBtn').onclick = () => {
            ['К', 'Ф', 'М'].forEach(t => {
                cfg.kfmTexts[t] = document.getElementById(`admKfm_${t}`).value;
            });
            saveAdminDiagData({ kfmTexts: cfg.kfmTexts });
        };

        document.getElementById('saveBloodBtn').onclick = () => {
            ['1', '2', '3', '4'].forEach(g => {
                cfg.bloodShort[g] = document.getElementById(`admBloodShort_${g}`).value;
                cfg.bloodFull[g] = document.getElementById(`admBloodFull_${g}`).value;
            });
            saveAdminDiagData({ bloodShort: cfg.bloodShort, bloodFull: cfg.bloodFull });
        };

        // Редактор секций 5
        const secSelect = document.getElementById('admSectionSelect');
        const secEditor = document.getElementById('admSectionEditor');

        function renderSectionEditor() {
            const sec = secSelect.value;
            const T = cfg.texts;

            if (sec === 'levels6to15') {
                secEditor.innerHTML = `<textarea id="admLevels6to15Text" rows="12" style="width:100%; padding:8px; font-size:13px;">${escapeHtml(cfg.levels6to15 || '')}</textarea>`;
                return;
            }

            if (sec === 'app5_overrides') {
                secEditor.innerHTML = Object.entries(T.app5_overrides || {}).map(([sign, obj]) => `
                    <div style="background:#fff; border:1px solid #d0d7de; padding:8px; border-radius:6px; margin-bottom:8px;">
                        <b>Мужчина ${escapeHtml(sign)} (конфликт с ${escapeHtml(obj.conflictWith)}, подходит ${escapeHtml(obj.matchWith)}):</b>
                        <textarea data-ov-sign="${escapeHtml(sign)}" rows="2" style="width:100%; padding:6px; margin-top:4px;">${escapeHtml(obj.text)}</textarea>
                    </div>
                `).join('');
                return;
            }

            if (sec === 'app9_10') {
                const keys = [
                    'app9_different_triad', 'app9_same_triad_harmony', 'app9_same_triad_same_year', 'app9_same_triad_woman_stronger',
                    'app10_ideal', 'app10_woman_older', 'app10_over8', 'app10_other_diff'
                ];
                secEditor.innerHTML = keys.map(k => `
                    <div style="background:#fff; border:1px solid #d0d7de; padding:8px; border-radius:6px; margin-bottom:8px;">
                        <input type="text" data-card-title="${k}" value="${escapeHtml(T[k]?.title || '')}" style="width:100%; padding:5px; font-weight:bold; margin-bottom:4px;">
                        <textarea data-card-text="${k}" rows="3" style="width:100%; padding:6px;">${escapeHtml(T[k]?.text || '')}</textarea>
                    </div>
                `).join('');
                return;
            }

            const dict = T[sec] || {};
            secEditor.innerHTML = Object.entries(dict).map(([k, item]) => `
                <div style="background:#fff; border:1px solid #d0d7de; padding:8px; border-radius:6px; margin-bottom:8px;">
                    <div style="display:flex; gap:8px; margin-bottom:4px; align-items:center;">
                        <code style="background:#eaeef2; padding:2px 6px; border-radius:4px;">${escapeHtml(k)}</code>
                        <select data-dict-color="${escapeHtml(k)}" style="padding:3px;">
                            <option value="green" ${item.color === 'green' ? 'selected' : ''}>Зелёный (гармония)</option>
                            <option value="yellow" ${item.color === 'yellow' ? 'selected' : ''}>Жёлтый (оговорки)</option>
                            <option value="red" ${item.color === 'red' ? 'selected' : ''}>Красный (конфликт)</option>
                        </select>
                        ${item.title !== undefined ? `<input type="text" data-dict-title="${escapeHtml(k)}" value="${escapeHtml(item.title)}" style="flex:1; padding:4px; font-weight:bold;">` : ''}
                    </div>
                    <textarea data-dict-text="${escapeHtml(k)}" rows="4" style="width:100%; padding:6px; font-size:13px;">${escapeHtml(item.text || '')}</textarea>
                </div>
            `).join('');
        }

        secSelect.onchange = renderSectionEditor;
        renderSectionEditor();

        document.getElementById('saveAppTextsBtn').onclick = () => {
            const sec = secSelect.value;
            if (sec === 'levels6to15') {
                cfg.levels6to15 = document.getElementById('admLevels6to15Text').value;
                saveAdminDiagData({ levels6to15: cfg.levels6to15 });
                return;
            }
            if (sec === 'app5_overrides') {
                secEditor.querySelectorAll('[data-ov-sign]').forEach(ta => {
                    cfg.texts.app5_overrides[ta.dataset.ovSign].text = ta.value;
                });
            } else if (sec === 'app9_10') {
                secEditor.querySelectorAll('[data-card-title]').forEach(inp => {
                    cfg.texts[inp.dataset.cardTitle].title = inp.value;
                });
                secEditor.querySelectorAll('[data-card-text]').forEach(ta => {
                    cfg.texts[ta.dataset.cardText].text = ta.value;
                });
            } else {
                const dict = cfg.texts[sec];
                secEditor.querySelectorAll('[data-dict-color]').forEach(sel => {
                    dict[sel.dataset.dictColor].color = sel.value;
                });
                secEditor.querySelectorAll('[data-dict-title]').forEach(inp => {
                    dict[inp.dataset.dictTitle].title = inp.value;
                });
                secEditor.querySelectorAll('[data-dict-text]').forEach(ta => {
                    dict[ta.dataset.dictText].text = ta.value;
                });
            }
            saveAdminDiagData({ texts: cfg.texts });
        };
    };
    // Встраивание коричневой плашки-кнопки в едином стиле admin.html
    document.addEventListener('DOMContentLoaded', () => {
        const allButtons = Array.from(document.querySelectorAll('button'));
        const anchorBtn = allButtons.find(b =>
            b.textContent.includes('Изба-читальня') ||
            b.textContent.includes('Волшебная книга') ||
            b.textContent.includes('Кабинет Детектива') ||
            b.textContent.includes('Нищий на площади')
        );

        const hostContainer = anchorBtn
            ? anchorBtn.parentElement
            : (document.querySelector('main.admin-scroll') || document.body);

        const btn = document.createElement('button');
        btn.type = 'button';
        if (anchorBtn && anchorBtn.className) {
            btn.className = anchorBtn.className;
        }
        btn.style.cssText = anchorBtn
            ? anchorBtn.style.cssText
            : 'width:100%; padding:14px 20px; margin-top:12px; background:#3a200a; color:#ffd700; border:2px solid #8b5a2b; border-radius:10px; font-size:17px; font-weight:bold; cursor:pointer; text-align:center;';
        btn.innerHTML = '🔮 Диагностика пар — таблицы, даты, декады и тексты';

        const panelWrap = document.createElement('div');
        panelWrap.id = 'adminDiagnostikaPanelWrap';
        panelWrap.style.cssText = 'display:none; width:100%; margin-top:12px; text-align:left;';

        let isLoaded = false;
        btn.onclick = async () => {
            const isOpen = panelWrap.style.display === 'block';
            if (isOpen) {
                panelWrap.style.display = 'none';
                return;
            }
            panelWrap.style.display = 'block';
            if (!isLoaded) {
                await window.renderAdminDiagnostikaPanel(panelWrap);
                isLoaded = true;
            }
            panelWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };

        if (anchorBtn) {
            anchorBtn.after(btn);
            btn.after(panelWrap);
        } else {
            hostContainer.appendChild(btn);
            hostContainer.appendChild(panelWrap);
        }
    });
})();