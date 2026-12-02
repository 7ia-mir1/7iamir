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
                if (data.config.texts) {
                    Object.entries(data.config.texts).forEach(([sec, val]) => {
                       if ((sec === 'app5' || sec === 'app6_7' || sec === 'app9_pairs' || sec === 'app10_age') && val && typeof val === 'object') {
                         Object.entries(val).forEach(([k, item]) => {
                             if (texts[sec] && texts[sec][k]) texts[sec][k] = item;
                         });
                     } else {
                            texts[sec] = val;
                        }
                    });
                }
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

        root.innerHTML = '<div style="padding:16px; color:#000;">Загрузка настроек Диагностики пар...</div>';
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
                #adminDiagnostikaPanelWrap details.diag-acc {
                    background: #f6f8fa;
                    border: 1.5px solid #b8c2cc;
                    border-radius: 10px;
                    margin-bottom: 12px;
                    overflow: hidden;
                }
                #adminDiagnostikaPanelWrap details.diag-acc > summary {
                    list-style: none;
                    cursor: pointer;
                    padding: 15px 18px;
                    font-size: 18px;
                    font-weight: bold;
                    background: #eaeef2;
                    user-select: none;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                #adminDiagnostikaPanelWrap details.diag-acc > summary::-webkit-details-marker {
                    display: none;
                }
                #adminDiagnostikaPanelWrap details.diag-acc > summary::after {
                    content: '▼ Развернуть';
                    font-size: 13px;
                    font-weight: normal;
                    padding: 4px 10px;
                    background: #ffffff;
                    border: 1px solid #8c959f;
                    border-radius: 6px;
                }
                #adminDiagnostikaPanelWrap details.diag-acc[open] > summary {
                    border-bottom: 1px solid #d0d7de;
                    background: #dde4ec;
                }
                #adminDiagnostikaPanelWrap details.diag-acc[open] > summary::after {
                    content: '▲ Свернуть';
                }
                #adminDiagnostikaPanelWrap .diag-acc-body {
                    padding: 16px;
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

            <div style="background:#fff; border:1px solid #d0d7de; border-radius:12px; padding:20px; font-family:Arial, sans-serif;">
                <h2 style="margin-top:0; margin-bottom:16px;">Управление Диагностикой пар (Лесовичок и Сундук)</h2>

                <details class="diag-acc">
                    <summary>1. Тарифы в монетах</summary>
                    <div class="diag-acc-body">
                        <div style="display:flex; gap:20px; flex-wrap:wrap; align-items:center;">
                            <label>Цена диагностики у Лесовичка:
                                <input type="number" id="admDiagPrice" value="${Number(cfg.prices?.diagnostika ?? 10)}" min="0" style="width:80px; padding:6px; margin-left:6px;">
                            </label>
                            <label>Цена входа в Архив (Сундук):
                                <input type="number" id="admArchPrice" value="${Number(cfg.prices?.archiv ?? 1)}" min="0" style="width:80px; padding:6px; margin-left:6px;">
                            </label>
                            <button type="button" id="saveDiagPricesBtn" style="background:#1a73e8; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить цены</button>
                        </div>
                    </div>
                </details>

                <details class="diag-acc">
                    <summary>2. Переходные значения знаков, границы декад и комбинации К–Ф–М</summary>
                    <div class="diag-acc-body" style="overflow-x:auto;">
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
                                        <td style="padding:6px; border:1px solid #d0d7de;"><input type="text" data-k="dates" value="${escapeHtml(tr.dates)}" style="width:110px; padding:4px;"></td>
                                        <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec1" value="${escapeHtml(tr.dec1)}" style="width:110px; padding:4px;"></td>
                                        <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec2" value="${escapeHtml(tr.dec2)}" style="width:110px; padding:4px;"></td>
                                        <td style="padding:6px; border:1px solid #d0d7de;"><small>${escapeHtml(tr.sign1)}</small><br><input type="text" data-k="dec3" value="${escapeHtml(tr.dec3)}" style="width:110px; padding:4px;"></td>
                                        <td style="padding:6px; border:1px solid #d0d7de; white-space:nowrap;">
                                            <select data-k="type1" style="padding:4px;">${kfmOptions(tr.type1)}</select> -
                                            <select data-k="type2" style="padding:4px;">${kfmOptions(tr.type2)}</select>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                        <button type="button" id="saveTransitionsBtn" style="margin-top:12px; background:#1a73e8; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить даты и декады</button>
                    </div>
                </details>

                <details class="diag-acc">
                    <summary>3. Свойства Зодиака при переходных датах (К, Ф, М)</summary>
                    <div class="diag-acc-body">
                        ${['К', 'Ф', 'М'].map(type => `
                            <div style="margin-bottom:14px;">
                                <b>Тип ${type}:</b><br>
                                <textarea id="admKfm_${type}" style="width:100%; padding:8px; margin-top:4px;">${escapeHtml(cfg.kfmTexts?.[type] || '')}</textarea>
                            </div>
                        `).join('')}
                        <button type="button" id="saveKfmBtn" style="background:#1a73e8; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить тексты К–Ф–М</button>
                    </div>
                </details>

                <details class="diag-acc">
                    <summary>4. Характеристики групп крови (1–4 группы)</summary>
                    <div class="diag-acc-body">
                        ${['1', '2', '3', '4'].map(g => `
                            <div style="background:#fff; border:1px solid #d0d7de; border-radius:8px; padding:12px; margin-bottom:12px;">
                                <b>Группа крови ${g} — короткая характеристика:</b>
                                <textarea id="admBloodShort_${g}" style="width:100%; padding:8px; margin-top:4px; margin-bottom:10px;">${escapeHtml(cfg.bloodShort?.[g] || '')}</textarea>
                                <b>Группа крови ${g} — подробная характеристика:</b>
                                <textarea id="admBloodFull_${g}" style="width:100%; padding:8px; margin-top:4px;">${escapeHtml(cfg.bloodFull?.[g] || '')}</textarea>
                            </div>
                        `).join('')}
                        <button type="button" id="saveBloodBtn" style="background:#1a73e8; border:none; padding:10px 18px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить характеристики групп крови</button>
                    </div>
                </details>

                <details class="diag-acc">
                    <summary>5. Карточки отчёта (Приложения № 5, 6–7, 8, 9, 10 и Уровни 6–15)</summary>
                    <div class="diag-acc-body">
                        <div style="position:sticky; top:0; z-index:20; background:#f6f8fa; padding:10px 12px; border:1px solid #d0d7de; border-radius:8px; margin-bottom:12px; display:flex; gap:12px; align-items:center; flex-wrap:wrap; box-shadow:0 2px 6px rgba(0,0,0,0.08);">
                <label for="admSectionSelect" style="font-weight:bold; color:#000;">Выберите раздел:</label>
               <select id="admSectionSelect" style="padding:8px; font-size:15px; flex:1; min-width:260px;">
                    <option value="app5">Приложение № 5 — Реакции знаков Зодиака (оси 1-1, 2-12, 3-11, 4-10, 5-9, 6-8, 7-7)</option>
                    <option value="app5_overrides">Приложение № 5.2 — Поправки мягких годов мужчины</option>
                    <option value="app6_7">Приложения № 6 и № 7 — Интересы в жизни</option>
                    <option value="app8">Приложение № 8 — Сочетания групп крови (32 пары)</option>
                    <option value="app9_pairs">Уровень 4 — Взаимоотношения годов (72 пары: (М-Ж) и (Ж-М))</option>
                    <option value="app9_diff">Уровень 4 — Годы из разных групп (если пары нет в таблице)</option>
                    <option value="app10_age">Уровень 5 — Разница в возрасте (5 вариантов)</option>
                    <option value="levels6to15">Уровни 6–15 — Памятка для самостоятельной проверки</option>
                    <option value="ui">Заголовки уровней, шапки и тексты интерфейса</option>
                </select>
                <button type="button" id="saveAppTextsTopBtn" style="padding:10px 18px; background:#1a7f37; color:#ffffff; border:none; border-radius:6px; font-size:15px; font-weight:bold; cursor:pointer;">
                    💾 Сохранить изменения
                </button>
            </div>
                        <div id="admSectionEditor"></div>
                        <button type="button" id="saveAppTextsBtn" style="margin-top:12px; background:#2e7d32; border:none; padding:12px 22px; border-radius:6px; cursor:pointer; font-weight:bold;">Сохранить все тексты раздела</button>
                    </div>
                </details>
            </div>
        `;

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

        const secSelect = document.getElementById('admSectionSelect');
        const secEditor = document.getElementById('admSectionEditor');

        function renderSectionEditor() {
            const sec = secSelect.value;
            const T = cfg.texts;
if (sec === 'ui') {
                const uiObj = T.ui || {};
                secEditor.innerHTML = Object.entries(uiObj).map(([k, val]) => `
                    <div style="background:#fff; border:1px solid #d0d7de; padding:10px; border-radius:8px; margin-bottom:10px;">
                        <div style="margin-bottom:6px;">
                            <code style="background:#eaeef2; padding:4px 8px; border-radius:4px; font-weight:bold;">${escapeHtml(k)}</code>
                        </div>
                        <input type="text" data-ui-key="${escapeHtml(k)}" value="${escapeHtml(val || '')}" style="width:100%; padding:8px; font-size:15px; box-sizing:border-box;">
                    </div>
                `).join('');
                return;
            }
            if (sec === 'levels6to15') {
                secEditor.innerHTML = `<textarea id="admLevels6to15Text" style="width:100%; padding:8px;">${escapeHtml(cfg.levels6to15 || '')}</textarea>`;
                return;
            }

            if (sec === 'app5_overrides') {
                secEditor.innerHTML = Object.entries(T.app5_overrides || {}).map(([sign, obj]) => `
                    <div style="background:#fff; border:1px solid #d0d7de; padding:10px; border-radius:6px; margin-bottom:10px;">
                        <b>Мужчина ${escapeHtml(sign)} (конфликт с ${escapeHtml(obj.conflictWith)}, подходит ${escapeHtml(obj.matchWith)}):</b>
                        <textarea data-ov-sign="${escapeHtml(sign)}" style="width:100%; padding:8px; margin-top:6px;">${escapeHtml(obj.text)}</textarea>
                    </div>
                `).join('');
                return;
            }

if (sec === 'app9_diff') {
             const item = T.app9_different_triad || { color: 'red', title: '', text: '' };
             secEditor.innerHTML = `
                 <div style="background:#fff; border:1px solid #d0d7de; padding:10px; border-radius:6px; margin-bottom:10px;">
                     <input type="text" data-card-title="app9_different_triad" value="${escapeHtml(item.title)}" style="width:100%; padding:6px; font-weight:bold; margin-bottom:6px;">
                     <textarea data-card-text="app9_different_triad" style="width:100%; padding:8px;">${escapeHtml(item.text)}</textarea>
                 </div>
             `;
             return;
         }

            const dict = T[sec] || {};
            secEditor.innerHTML = Object.entries(dict).map(([k, item]) => {
                const showTitleInput = sec !== 'app5' && sec !== 'app6_7' && item.title !== undefined && String(item.title).trim() !== '' && String(item.title).trim() !== String(k).trim();
                return `
                <div style="background:#fff; border:1px solid #d0d7de; padding:10px; border-radius:6px; margin-bottom:10px;">
                    <div style="display:flex; gap:10px; margin-bottom:8px; align-items:center; flex-wrap:wrap;">
                        <code style="background:#eaeef2; padding:6px 12px; border-radius:6px; font-weight:bold; font-size:17px;">${escapeHtml(k)}</code>
                        <select data-dict-color="${escapeHtml(k)}" style="padding:6px 8px;">
                            <option value="green" ${item.color === 'green' ? 'selected' : ''}>Зелёный (гармония)</option>
                            <option value="yellow" ${item.color === 'yellow' ? 'selected' : ''}>Жёлтый (оговорки)</option>
                            <option value="red" ${item.color === 'red' ? 'selected' : ''}>Красный (конфликт)</option>
                        </select>
                        ${showTitleInput ? `<input type="text" data-dict-title="${escapeHtml(k)}" value="${escapeHtml(item.title)}" style="flex:1; min-width:240px; padding:6px; font-weight:bold;">` : ''}
                    </div>
                    <textarea data-dict-text="${escapeHtml(k)}" style="width:100%; padding:8px;">${escapeHtml(item.text || '')}</textarea>
                </div>
            `;
            }).join('');
        }

        secSelect.onchange = renderSectionEditor;
        renderSectionEditor();

        document.getElementById('saveAppTextsBtn').onclick = () => {
            const sec = secSelect.value;
            if (sec === 'ui') {
                cfg.texts.ui = cfg.texts.ui || {};
                secEditor.querySelectorAll('[data-ui-key]').forEach(ta => {
                    cfg.texts.ui[ta.dataset.uiKey] = ta.value;
                });
                saveAdminDiagData({ texts: cfg.texts });
                return;
            }
            if (sec === 'levels6to15') {
                cfg.levels6to15 = document.getElementById('admLevels6to15Text').value;
                saveAdminDiagData({ levels6to15: cfg.levels6to15 });
                return;
            }
            if (sec === 'app5_overrides') {
                secEditor.querySelectorAll('[data-ov-sign]').forEach(ta => {
                    cfg.texts.app5_overrides[ta.dataset.ovSign].text = ta.value;
                });
            } else if (sec === 'app9_diff') {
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
        document.getElementById('saveAppTextsTopBtn').onclick = () => document.getElementById('saveAppTextsBtn').click();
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