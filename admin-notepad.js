/* === АВТОНОМНЫЙ МОДУЛЬ: БЛОКНОТ АДМИНА (admin-notepad.js) === */
(function () {
    const STORAGE_KEY = 'GORNITSA_ADMIN_NOTEPAD_V1';
    const SERVER_CONTENT_KEY = 'admin_private_notepad_json';

    let notes = [];
    let activeNoteId = null;

    function generateId() {
        return 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    }

    function formatNow() {
        return new Date().toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function saveLocal() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
        } catch (e) {}
    }

    function loadLocal() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
        return [];
    }

    async function loadNotesFromServerOrLocal() {
        notes = loadLocal();
        try {
            const res = await fetch('/api/content', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                const rawJson = data && data.texts && data.texts[SERVER_CONTENT_KEY];
                if (rawJson) {
                    const parsed = JSON.parse(rawJson);
                    if (Array.isArray(parsed)) {
                        notes = parsed;
                        saveLocal();
                    }
                }
            }
        } catch (e) {}

        if (notes.length === 0) {
            notes = [{
                id: generateId(),
                title: 'Первая заметка',
                text: '',
                updatedAt: formatNow()
            }];
            saveLocal();
        }
        if (!activeNoteId || !notes.some(n => n.id === activeNoteId)) {
            activeNoteId = notes[0].id;
        }
    }

    async function persistNotes(statusEl) {
        saveLocal();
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
                    value: JSON.stringify(notes)
                })
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (statusEl) {
                statusEl.style.color = '#1b5e20';
                statusEl.textContent = '✔ Сохранено в базе (' + formatNow() + ')';
            }
        } catch (e) {
            if (statusEl) {
                statusEl.style.color = '#8b1e0b';
                statusEl.textContent = '✔ Сохранено локально в браузере (сервер недоступен: ' + e.message + ')';
            }
        }
    }

    function renderNotepadUI(panel) {
        const currentNote = notes.find(n => n.id === activeNoteId) || notes[0];
        if (currentNote) activeNoteId = currentNote.id;

        panel.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                <div>
                    <h2 style="margin:0; color:#5a1807;">📒 Блокнот админа</h2>
                    <div style="font-size:13.5px; color:#5a3818; margin-top:2px;">Личные заметки, идеи, задачи и памятки (видны только администратору)</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="action-btn gold" id="admNoteNewBtn">+ Новая заметка</button>
                    <button type="button" class="action-btn" id="admNoteDownloadBtn">⬇ Скачать (.txt)</button>
                </div>
            </div>

            <div class="content-editor-grid">
                <div>
                    <div style="font-weight:bold; font-size:13.5px; color:#4a280b; margin-bottom:6px;">Список заметок (${notes.length}):</div>
                    <div id="admNotesListBox" style="display:flex; flex-direction:column; gap:6px; max-height:430px; overflow-y:auto; padding-right:2px;">
                        ${notes.map(n => {
                            const isSelected = n.id === activeNoteId;
                            return `
                                <div data-note-id="${escapeHtml(n.id)}" style="
                                    padding: 9px 11px;
                                    border-radius: 8px;
                                    border: 1.5px solid ${isSelected ? '#d4af37' : '#8b5a2b'};
                                    background: ${isSelected ? 'linear-gradient(180deg, #5c3512 0%, #361e09 100%)' : '#fffdf7'};
                                    color: ${isSelected ? '#ffd700' : '#2b1708'};
                                    cursor: pointer;
                                ">
                                    <div style="font-weight:bold; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                        ${escapeHtml(n.title || 'Без названия')}
                                    </div>
                                    <div style="font-size:11.5px; opacity:0.82; margin-top:3px;">
                                        ${escapeHtml(n.updatedAt || '')}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div class="item-card" style="margin-bottom:0;">
                    <label class="field-label" for="admNoteTitleInput">Заголовок заметки</label>
                    <input type="text" id="admNoteTitleInput" class="content-field" value="${escapeHtml(currentNote ? currentNote.title : '')}" placeholder="Например: План обновлений на неделю">

                    <label class="field-label" for="admNoteBodyTextarea" style="margin-top:12px;">Текст записи</label>
                    <textarea id="admNoteBodyTextarea" class="content-field content-textarea" style="min-height:310px; font-size:15.5px; line-height:1.55;" placeholder="Записывайте сюда любые мысли, ссылки, коды, задачи...">${escapeHtml(currentNote ? currentNote.text : '')}</textarea>

                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:12px;">
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="action-btn" id="admNoteSaveBtn">💾 Сохранить запись</button>
                            <button type="button" class="action-btn danger" id="admNoteDeleteBtn">🗑 Удалить заметку</button>
                        </div>
                        <span id="admNoteCharCount" style="font-size:12.5px; color:#5a3818;"></span>
                    </div>
                    <div class="content-status" id="admNoteStatus"></div>
                </div>
            </div>
        `;

        const titleInp = document.getElementById('admNoteTitleInput');
        const bodyTa = document.getElementById('admNoteBodyTextarea');
        const statusEl = document.getElementById('admNoteStatus');
        const charCountEl = document.getElementById('admNoteCharCount');

        function updateCharCount() {
            if (charCountEl && bodyTa) {
                charCountEl.textContent = `Символов: ${bodyTa.value.length}`;
            }
        }
        updateCharCount();

        let autoSaveTimer = null;
        function scheduleAutoSave() {
            const note = notes.find(n => n.id === activeNoteId);
            if (!note) return;
            note.title = titleInp.value.trim() || 'Без названия';
            note.text = bodyTa.value;
            note.updatedAt = formatNow();
            saveLocal();
            updateCharCount();

            const listCard = panel.querySelector(`[data-note-id="${CSS.escape(note.id)}"] div:first-child`);
            if (listCard) listCard.textContent = note.title;

            clearTimeout(autoSaveTimer);
            autoSaveTimer = setTimeout(() => persistNotes(statusEl), 1200);
        }

        titleInp.addEventListener('input', scheduleAutoSave);
        bodyTa.addEventListener('input', scheduleAutoSave);

        document.getElementById('admNoteSaveBtn').onclick = () => {
            clearTimeout(autoSaveTimer);
            const note = notes.find(n => n.id === activeNoteId);
            if (note) {
                note.title = titleInp.value.trim() || 'Без названия';
                note.text = bodyTa.value;
                note.updatedAt = formatNow();
            }
            persistNotes(statusEl);
            renderNotepadUI(panel);
        };

        document.getElementById('admNoteNewBtn').onclick = () => {
            const newNote = {
                id: generateId(),
                title: 'Заметка №' + (notes.length + 1),
                text: '',
                updatedAt: formatNow()
            };
            notes.unshift(newNote);
            activeNoteId = newNote.id;
            saveLocal();
            renderNotepadUI(panel);
            const t = document.getElementById('admNoteTitleInput');
            if (t) { t.focus(); t.select(); }
        };

        document.getElementById('admNoteDeleteBtn').onclick = () => {
            if (!confirm('Удалить эту заметку из блокнота?')) return;
            notes = notes.filter(n => n.id !== activeNoteId);
            if (notes.length === 0) {
                notes.push({
                    id: generateId(),
                    title: 'Новая заметка',
                    text: '',
                    updatedAt: formatNow()
                });
            }
            activeNoteId = notes[0].id;
            persistNotes(statusEl);
            renderNotepadUI(panel);
        };

        document.getElementById('admNoteDownloadBtn').onclick = () => {
            const textOut = notes.map(n =>
                `=== ${n.title} (${n.updatedAt || ''}) ===\n${n.text || ''}\n`
            ).join('\n----------------------------------------\n\n');
            const blob = new Blob([textOut], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'bloknot-admina.txt';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };

        panel.querySelectorAll('[data-note-id]').forEach(el => {
            el.onclick = () => {
                const nextId = el.dataset.noteId;
                if (nextId && nextId !== activeNoteId) {
                    activeNoteId = nextId;
                    renderNotepadUI(panel);
                }
            };
        });
    }

    async function mountAdminNotepad() {
        const tabsRow = document.querySelector('.tabs-row');
        const adminScroll = document.querySelector('main.admin-scroll');
        if (!tabsRow || !adminScroll || document.getElementById('admTabNotepad')) return;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tab-btn';
        btn.id = 'admTabNotepad';
        btn.innerHTML = '📒 Блокнот админа';

        const firstDiv = tabsRow.querySelector(':scope > div');
        if (firstDiv) {
            tabsRow.insertBefore(btn, firstDiv);
        } else {
            tabsRow.appendChild(btn);
        }

        const panel = document.createElement('div');
        panel.className = 'admin-panel';
        panel.id = 'panelNotepad';
        adminScroll.appendChild(panel);

        let loaded = false;
        async function openNotepadTab() {
            if (typeof window.switchAdminTab === 'function') {
                window.switchAdminTab('notepad');
            } else {
                document.querySelectorAll('.tabs-row .tab-btn').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
                btn.classList.add('active');
                panel.classList.add('active');
            }
            if (!loaded) {
                panel.innerHTML = '<div style="padding:14px;">Загрузка блокнота…</div>';
                await loadNotesFromServerOrLocal();
                loaded = true;
            }
            renderNotepadUI(panel);
        }

        btn.onclick = openNotepadTab;

        if (sessionStorage.getItem('GORNITSA_ADMIN_TAB') === 'notepad') {
            openNotepadTab();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountAdminNotepad);
    } else {
        mountAdminNotepad();
    }
})();
