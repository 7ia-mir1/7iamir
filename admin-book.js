// АДМИН-МОДУЛЬ: ВОЛШЕБНАЯ КНИГА — РЕДАКТОР ГЛАВ, ТЕКСТА, КАРТИНОК И ПОРЯДКА ГЛАВ (admin-book.js)
(function () {
    let bookData = { pages: [], toc: [] };
    let uploadedImagesMap = new Map();
    let selectedPageNum = null;
    let editorMode = 'visual'; // 'visual' | 'html'
    let loaded = false;
    let isBusy = false;

    function mountBookAdmin() {
        if (document.getElementById('adminBookWrap')) return;

        let targetParent = null;
        let insertAfterEl =
            document.getElementById('adminDetektivWrap') ||
            document.getElementById('adminBeggarWrap');

        if (insertAfterEl && insertAfterEl.parentElement) {
            targetParent = insertAfterEl.parentElement;
        } else {
            targetParent =
                document.querySelector('.admin-scroll, .admin-container, main') ||
                document.body;
        }

        const wrap = document.createElement('div');
        wrap.id = 'adminBookWrap';
        wrap.style.cssText = 'width: 100%; margin: 14px 0; box-sizing: border-box;';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'adminBookToggleBtn';
        toggleBtn.innerHTML = '📖 Волшебная книга — тексты, главы и картинки';
        toggleBtn.style.cssText = `
            width: 100%;
            box-sizing: border-box;
            padding: 14px 20px;
            background: linear-gradient(180deg, #4b2810 0%, #2b1406 100%);
            color: #ffd700;
            border: 2px solid #c9a227;
            border-radius: 12px;
            font-family: 'Georgia', serif;
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.35);
            display: block;
        `;

        const panel = document.createElement('div');
        panel.id = 'adminBookPanel';
        panel.style.cssText = `
            display: none;
            margin-top: 10px;
            padding: 18px 20px;
            background: #fffdf5;
            color: #2b1708;
            border: 2px solid #8b5a2b;
            border-radius: 12px;
            font-family: 'Georgia', serif;
            box-sizing: border-box;
        `;

        panel.innerHTML = `
            <style>
                #adminBookPanel * { box-sizing: border-box; }
                .ab-grid {
                    display: grid;
                    grid-template-columns: minmax(250px, 0.72fr) minmax(0, 1.55fr);
                    gap: 16px;
                }
                @media (max-width: 820px) {
                    .ab-grid { grid-template-columns: 1fr; }
                }
                .ab-input, .ab-select, .ab-textarea {
                    width: 100%;
                    padding: 8px 10px;
                    font-family: 'Georgia', serif;
                    font-size: 14.5px;
                    color: #2b1708;
                    background: #ffffff;
                    border: 1.5px solid #8b5a2b;
                    border-radius: 7px;
                }
                .ab-list {
                    width: 100%;
                    height: 380px;
                    padding: 6px;
                    font-family: 'Georgia', serif;
                    font-size: 13.5px;
                    border: 1.5px solid #8b5a2b;
                    border-radius: 8px;
                    background: #fffdf7;
                    color: #2b1708;
                }
                .ab-btn {
                    background: linear-gradient(180deg, #5c3512 0%, #361e09 100%);
                    color: #ffd700;
                    border: 1.5px solid #d4af37;
                    border-radius: 7px;
                    padding: 7px 12px;
                    font-family: 'Georgia', serif;
                    font-size: 13.5px;
                    font-weight: bold;
                    cursor: pointer;
                }
                .ab-btn:disabled {
                    opacity: 0.45;
                    cursor: not-allowed;
                }
                .ab-btn.green {
                    background: linear-gradient(180deg, #2e7d32 0%, #1b5e20 100%);
                    color: #fff;
                }
                .ab-btn.danger {
                    background: linear-gradient(180deg, #8b1e0b 0%, #520f04 100%);
                    color: #ffe599;
                }
                .ab-btn.active-mode {
                    background: #ffeb3b;
                    color: #000;
                    border-color: #6e4119;
                }
                .ab-visual-editor {
                    min-height: 290px;
                    max-height: 460px;
                    overflow-y: auto;
                    padding: 14px 16px;
                    background: #fbf2de;
                    border: 2px solid #8b5a2b;
                    border-radius: 8px;
                    line-height: 1.6;
                    font-size: 15.5px;
                    color: #2b180a;
                }
                .ab-visual-editor img {
                    max-width: 180px;
                    max-height: 130px;
                    border: 1.5px solid #8b5a2b;
                    border-radius: 6px;
                    margin: 4px 10px 6px 0;
                    vertical-align: middle;
                }
                .ab-img-strip {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                    margin-top: 8px;
                    padding: 10px;
                    background: #f9f1e1;
                    border: 1.5px dashed #8b5a2b;
                    border-radius: 8px;
                }
                .ab-img-card {
                    width: 132px;
                    background: #fff;
                    border: 1.5px solid #8b5a2b;
                    border-radius: 8px;
                    padding: 6px;
                    text-align: center;
                    display: flex;
                    flex-direction: column;
                    gap: 5px;
                }
                .ab-img-card img {
                    width: 100%;
                    height: 82px;
                    object-fit: contain;
                    background: #faecd2;
                    border-radius: 4px;
                }
                .ab-img-name {
                    font-size: 11px;
                    color: #5a3818;
                    word-break: break-all;
                }
                .ab-toc-preview {
                    margin-top: 14px;
                    padding: 10px 14px;
                    background: #23150b;
                    color: #f4e8d1;
                    border: 2px solid #d4af37;
                    border-radius: 8px;
                    max-height: 200px;
                    overflow-y: auto;
                    font-size: 13.5px;
                }
                .ab-toc-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 3px 0;
                    border-bottom: 1px dotted rgba(212,175,55,0.28);
                }
                .ab-toc-row.main { color: #ffd700; font-weight: bold; }
                .ab-toc-row.sub { padding-left: 18px; color: #f0dfc3; }
            </style>

            <div class="ab-grid">
                <!-- Левая колонка: список страниц, порядок глав и добавление/удаление -->
                <div>
                    <input type="text" id="ab_search" class="ab-input" placeholder="🔍 Поиск по главе или номеру..." style="margin-bottom:8px;">
                    <select id="ab_pageList" class="ab-list" size="15" aria-label="Страницы книги"></select>

                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-top:8px;">
                        <button type="button" id="ab_moveUpBtn" class="ab-btn" title="Переместить выбранную главу выше">⬆ Глава выше</button>
                        <button type="button" id="ab_moveDownBtn" class="ab-btn" title="Переместить выбранную главу ниже">⬇ Глава ниже</button>
                    </div>

                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; margin-top:8px;">
                        <button type="button" id="ab_addPageBtn" class="ab-btn green">+ Новая глава</button>
                        <button type="button" id="ab_delPageBtn" class="ab-btn danger">🗑 Удалить стр.</button>
                    </div>
                </div>

                <!-- Правая колонка: редактор главы, текста и картинок -->
                <div>
                    <div style="display:grid; grid-template-columns: 1.4fr 1fr; gap:10px; margin-bottom:8px;">
                        <div>
                            <label style="display:block; font-weight:bold; font-size:13.5px; margin-bottom:4px;">Название главы (идёт в Содержание):</label>
                            <input type="text" id="ab_chapterTitle" class="ab-input" placeholder="Название главы">
                        </div>
                        <div>
                            <label style="display:block; font-weight:bold; font-size:13.5px; margin-bottom:4px;">Статус в Содержании:</label>
                            <select id="ab_tocLevel" class="ab-select">
                                <option value="h2">📘 Главный раздел (Часть)</option>
                                <option value="h3">↳ Подраздел / Глава</option>
                                <option value="none">📄 Продолжение главы (не в содержании)</option>
                            </select>
                        </div>
                    </div>

                    <label style="display:inline-flex; align-items:center; gap:6px; font-size:13px; color:#5a3818; margin-bottom:10px; cursor:pointer;">
                        <input type="checkbox" id="ab_syncChapterGroup" checked>
                        При переименовании обновить название на всех страницах этой главы (содержание обновится автоматически)
                    </label>

                    <!-- Переключатель режима редактора -->
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                        <div style="display:flex; gap:6px;">
                            <button type="button" id="ab_modeVisualBtn" class="ab-btn active-mode">✏ Текст (визуально)</button>
                            <button type="button" id="ab_modeHtmlBtn" class="ab-btn"><> HTML-код</button>
                        </div>
                        <div style="display:flex; gap:6px; align-items:center;">
                            <button type="button" id="ab_boldBtn" class="ab-btn" title="Жирный текст"><b>Ж</b></button>
                            <button type="button" id="ab_italicBtn" class="ab-btn" title="Курсив"><i>К</i></button>
                        </div>
                    </div>

                    <div id="ab_visualEditor" class="ab-visual-editor" contenteditable="true"></div>
                    <textarea id="ab_htmlEditor" class="ab-textarea" style="display:none; min-height:290px; font-family:monospace; font-size:13px;"></textarea>

                    <!-- Блок изображений на текущей странице -->
                    <div style="margin-top:12px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                            <b style="font-size:14px; color:#5a1807;">🖼 Изображения на этой странице:</b>
                            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                                <input type="file" id="ab_imgFileInput" accept="image/*" style="font-size:12.5px; max-width:210px;">
                                <button type="button" id="ab_uploadImgBtn" class="ab-btn green">📷 Загрузить и вставить</button>
                            </div>
                        </div>
                        <div id="ab_imgStrip" class="ab-img-strip">
                            <span style="font-size:13px; color:#6a4928;">На этой странице пока нет изображений.</span>
                        </div>
                    </div>

                    <!-- Кнопки сохранения -->
                    <div style="margin-top:14px; display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                        <button type="button" id="ab_saveBtn" class="ab-btn green" style="padding:10px 22px; font-size:15.5px;">
                            💾 Сохранить страницу и обновить Содержание
                        </button>
                        <span id="ab_status" style="font-weight:bold; font-size:14px;"></span>
                    </div>
                </div>
            </div>

            <details style="margin-top:14px;">
                <summary style="cursor:pointer; font-weight:bold; color:#5a1807;">📜 Предпросмотр актуального Содержания (обновляется автоматически)</summary>
                <div id="ab_tocPreview" class="ab-toc-preview"></div>
            </details>
        `;

        wrap.appendChild(toggleBtn);
        wrap.appendChild(panel);

        if (insertAfterEl && insertAfterEl.nextSibling) {
            targetParent.insertBefore(wrap, insertAfterEl.nextSibling);
        } else {
            targetParent.appendChild(wrap);
        }

        // Обработчики
        toggleBtn.onclick = async () => {
            const isOpen = panel.style.display === 'block';
            panel.style.display = isOpen ? 'none' : 'block';
            if (!isOpen && !loaded) {
                await loadBookForAdmin();
            }
        };

        document.getElementById('ab_search').addEventListener('input', renderPageList);
        document.getElementById('ab_pageList').addEventListener('change', (e) => {
            selectPage(Number(e.target.value));
        });

        document.getElementById('ab_moveUpBtn').onclick = () => moveCurrentChapter(-1);
        document.getElementById('ab_moveDownBtn').onclick = () => moveCurrentChapter(1);

        document.getElementById('ab_modeVisualBtn').onclick = () => switchEditorMode('visual');
        document.getElementById('ab_modeHtmlBtn').onclick = () => switchEditorMode('html');
        document.getElementById('ab_boldBtn').onclick = () => {
            if (editorMode === 'visual') document.execCommand('bold');
        };
        document.getElementById('ab_italicBtn').onclick = () => {
            if (editorMode === 'visual') document.execCommand('italic');
        };

        document.getElementById('ab_uploadImgBtn').onclick = handleUploadBookImage;
        document.getElementById('ab_saveBtn').onclick = saveCurrentPageAndToc;
        document.getElementById('ab_addPageBtn').onclick = addNewBookPage;
        document.getElementById('ab_delPageBtn').onclick = deleteCurrentBookPage;
    }

    function setStatus(msg, isError) {
        const el = document.getElementById('ab_status');
        if (!el) return;
        el.textContent = msg;
        el.style.color = isError ? '#8b1e0b' : '#1b5e20';
    }

    // Группируем последовательные страницы в блоки глав
    function getChapterBlocks() {
        bookData.pages.sort((a, b) => a.p - b.p);
        const blocks = [];
        for (let i = 0; i < bookData.pages.length; i++) {
            const page = bookData.pages[i];
            const prev = i > 0 ? bookData.pages[i - 1] : null;
            const startsNewHeading = /<h[23]\b/i.test(page.h);
            const titleChanged = !prev || (page.t || '').trim() !== (prev.t || '').trim();

            if (i === 0 || startsNewHeading || titleChanged) {
                blocks.push([page]);
            } else {
                blocks[blocks.length - 1].push(page);
            }
        }
        return blocks;
    }

    function updateMoveButtonsState() {
        const upBtn = document.getElementById('ab_moveUpBtn');
        const downBtn = document.getElementById('ab_moveDownBtn');
        if (!upBtn || !downBtn) return;

        const blocks = getChapterBlocks();
        const blockIdx = blocks.findIndex(block => block.some(p => p.p === selectedPageNum));

        upBtn.disabled = isBusy || blockIdx <= 0;
        downBtn.disabled = isBusy || blockIdx < 0 || blockIdx >= blocks.length - 1;
    }

    async function moveCurrentChapter(direction) {
        if (isBusy || selectedPageNum === null) return;

        const blocks = getChapterBlocks();
        const idx = blocks.findIndex(block => block.some(p => p.p === selectedPageNum));
        const targetIdx = idx + direction;
        if (idx < 0 || targetIdx < 0 || targetIdx >= blocks.length) return;

        const firstIdx = Math.min(idx, targetIdx);
        const secondIdx = Math.max(idx, targetIdx);
        const block1 = blocks[firstIdx];
        const block2 = blocks[secondIdx];

        const movedBlock = blocks[idx];
        const offsetInMovedBlock = movedBlock.findIndex(p => p.p === selectedPageNum);

        // Сохраняем исходные номера слотов и перераспределяем их после перестановки блоков
        const slotNumbers = [...block1, ...block2].map(p => p.p).sort((a, b) => a - b);
        const swappedPages = [...block2, ...block1];

        swappedPages.forEach((page, i) => {
            page.p = slotNumbers[i];
        });

        const newSelectedPageNum = movedBlock[Math.max(0, offsetInMovedBlock)].p;

        isBusy = true;
        updateMoveButtonsState();
        setStatus(`Перемещение главы (${swappedPages.length} стр.) и обновление Содержания...`, false);

        try {
            bookData.pages.sort((a, b) => a.p - b.p);
            for (const p of swappedPages) {
                await window.GornitsaContent.saveContent('book', `page:${p.p}`, JSON.stringify(p));
            }
            const newToc = rebuildAutoToc();
            await window.GornitsaContent.saveContent('book', 'toc', JSON.stringify(newToc));

            selectedPageNum = newSelectedPageNum;
            renderPageList();
            await selectPage(selectedPageNum);
            setStatus(`✔ Глава перемещена (теперь стр. ${selectedPageNum}), Содержание обновлено!`, false);
        } catch (err) {
            console.error('Ошибка перемещения главы:', err);
            setStatus('✖ Ошибка перемещения: ' + err.message, true);
        } finally {
            isBusy = false;
            updateMoveButtonsState();
        }
    }

    async function loadBookForAdmin() {
        setStatus('Загрузка книги...', false);
        try {
            if (!window.GornitsaContent) {
                throw new Error('Модуль GornitsaContent не загружен.');
            }
            const book = await window.GornitsaContent.loadBook();
            bookData = {
                pages: (book.pages || []).map(p => ({ p: Number(p.p), t: String(p.t || ''), h: String(p.h || '') })),
                toc: (book.toc || []).map(item => ({ p: Number(item.p), t: String(item.t || ''), s: Boolean(item.s) }))
            };
            bookData.pages.sort((a, b) => a.p - b.p);

            const imgs = await window.GornitsaContent.getImages();
            uploadedImagesMap.clear();
            imgs.forEach(item => uploadedImagesMap.set(item.name, item));

            loaded = true;
            renderPageList();
            renderTocPreview();
            if (bookData.pages.length) {
                await selectPage(bookData.pages[0].p);
            }
            setStatus(`Загружено страниц: ${bookData.pages.length}`, false);
        } catch (err) {
            console.error('Ошибка загрузки книги в админке:', err);
            setStatus('Ошибка загрузки книги: ' + err.message, true);
        }
    }

    function renderPageList() {
        const select = document.getElementById('ab_pageList');
        const q = (document.getElementById('ab_search').value || '').trim().toLowerCase();
        select.innerHTML = '';

        const tocMap = new Map(bookData.toc.map(item => [Number(item.p), item]));

        bookData.pages.forEach(page => {
            const label = `Стр. ${page.p} — ${page.t}`;
            if (q && !label.toLowerCase().includes(q)) return;
            const opt = document.createElement('option');
            opt.value = String(page.p);
            const tocEntry = tocMap.get(page.p);
            const prefix = tocEntry ? (tocEntry.s ? '↳ ' : '📘 ') : '   ';
            opt.textContent = `${prefix}Стр. ${page.p}: ${page.t}`;
            if (page.p === selectedPageNum) opt.selected = true;
            select.appendChild(opt);
        });
    }

    function detectTocLevel(page) {
        if (/<h2\b/i.test(page.h)) return 'h2';
        if (/<h3\b/i.test(page.h)) return 'h3';
        const tocEntry = bookData.toc.find(item => Number(item.p) === Number(page.p));
        if (tocEntry) return tocEntry.s ? 'h3' : 'h2';
        return 'none';
    }

    async function selectPage(pageNum) {
        const page = bookData.pages.find(p => p.p === pageNum);
        if (!page) return;
        selectedPageNum = page.p;

        document.getElementById('ab_chapterTitle').value = page.t;
        document.getElementById('ab_tocLevel').value = detectTocLevel(page);

        const visual = document.getElementById('ab_visualEditor');
        const htmlArea = document.getElementById('ab_htmlEditor');

        visual.innerHTML = page.h;
        htmlArea.value = page.h;

        if (window.G