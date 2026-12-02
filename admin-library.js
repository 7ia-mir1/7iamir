// АДМИН-МОДУЛЬ: ИЗБА-ЧИТАЛЬНЯ — БИБЛИОТЕКА (ЗАГРУЗКА .DOCX, .PDF, .TXT, ПОРЯДОК, РЕДАКТОР)
(function () {
    const TARGET_LINES = 50;
    let booksList = [];
    let editingBook = null;
    let editingPages = [];
    let editingToc = [];
    let selectedPageIdx = 0;
    let loaded = false;

    function loadScriptOnce(src, globalCheck) {
        return new Promise((resolve, reject) => {
            if (window[globalCheck]) return resolve(window[globalCheck]);
            const s = document.createElement('script');
            s.src = src;
            s.onload = () => resolve(window[globalCheck]);
            s.onerror = () => reject(new Error('Не удалось загрузить библиотеку конвертации: ' + src));
            document.head.appendChild(s);
        });
    }

    function mountLibraryAdmin() {
        if (document.getElementById('adminLibraryWrap')) return;

        const insertAfterEl =
            document.getElementById('adminBookWrap') ||
            document.getElementById('adminDetektivWrap') ||
            document.getElementById('adminBeggarWrap');
        const targetParent = (insertAfterEl && insertAfterEl.parentElement) ||
            document.querySelector('.admin-scroll, main') || document.body;

        const wrap = document.createElement('div');
        wrap.id = 'adminLibraryWrap';
        wrap.style.cssText = 'width: 100%; margin: 14px 0; box-sizing: border-box;';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.innerHTML = '📚 Изба-читальня — Библиотека (Word, PDF, TXT)';
        toggleBtn.style.cssText = `
            width: 100%; box-sizing: border-box; padding: 14px 20px;
            background: linear-gradient(180deg, #4b2810 0%, #2b1406 100%);
            color: #ffd700; border: 2px solid #c9a227; border-radius: 12px;
            font-family: 'Georgia', serif; font-size: 18px; font-weight: bold;
            text-align: center; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.35); display: block;
        `;

        const panel = document.createElement('div');
        panel.id = 'adminLibraryPanel';
        panel.style.cssText = `
            display: none; margin-top: 10px; padding: 18px 20px;
            background: #fffdf5; color: #2b1708; border: 2px solid #8b5a2b;
            border-radius: 12px; font-family: 'Georgia', serif; box-sizing: border-box;
        `;

        panel.innerHTML = `
            <div style="background:#f9f1e1; border:1.5px solid #8b5a2b; border-radius:10px; padding:14px; margin-bottom:16px;">
                <h3 style="margin:0 0 10px 0; color:#5a1807;">📥 Загрузить новую книгу в Библиотеку</h3>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
                    <input type="text" id="al_newTitle" placeholder="Название книги *" style="padding:8px; border:1.5px solid #8b5a2b; border-radius:6px; font-family:Georgia,serif;">
                    <input type="text" id="al_newAuthor" placeholder="Автор (необязательно)" style="padding:8px; border:1.5px solid #8b5a2b; border-radius:6px; font-family:Georgia,serif;">
                </div>
                <input type="text" id="al_newDesc" placeholder="Краткое описание (необязательно)" style="width:100%; box-sizing:border-box; padding:8px; border:1.5px solid #8b5a2b; border-radius:6px; font-family:Georgia,serif; margin-bottom:10px;">
                <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                    <input type="file" id="al_fileInput" accept=".txt,.docx,.pdf,.html,.htm,.md,.fb2" style="flex:1; font-size:13.5px;">
                    <button type="button" id="al_uploadBtn" class="action-btn">📥 Загрузить и разбить на страницы</button>
                </div>
                <div id="al_uploadStatus" style="margin-top:8px; font-size:13.5px; font-weight:bold; color:#5a3818;"></div>
            </div>

            <h3 style="margin:0 0 10px 0; color:#5a1807;">📋 Перечень книг в Библиотеке (очерёдность, скрытие, редактура)</h3>
            <div id="al_booksList"></div>

            <!-- Встроенный редактор выбранной книги -->
            <div id="al_editorBox" style="display:none; margin-top:16px; padding-top:16px; border-top:2px dashed #8b5a2b;">
                <div style="position:sticky; top:0; z-index:20; background:#fffdf5; padding:10px 0; border-bottom:1px solid #d9c3a3; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                 <h3 id="al_editorHeader" style="margin:0; color:#5a1807;">✏ Редактирование книги</h3>
                 <div style="display:flex; gap:8px; flex-wrap:wrap;">
                     <button type="button" id="al_saveBookTopBtn" class="action-btn" style="background:#2e7d32; color:#fff;">💾 Сохранить изменения книги</button>
                     <button type="button" id="al_closeEditorBtn" class="action-btn danger">✖ Закрыть редактор</button>
                 </div>
             </div>
                <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:8px; margin-bottom:10px;">
                    <input type="text" id="al_editTitle" placeholder="Название книги" style="padding:7px; border:1.5px solid #8b5a2b; border-radius:6px;">
                    <input type="text" id="al_editAuthor" placeholder="Автор" style="padding:7px; border:1.5px solid #8b5a2b; border-radius:6px;">
                    <input type="text" id="al_editDesc" placeholder="Описание" style="padding:7px; border:1.5px solid #8b5a2b; border-radius:6px;">
                </div>
                <div style="display:grid; grid-template-columns: 230px 1fr; gap:12px;">
                    <div>
                        <select id="al_editPageList" size="12" style="width:100%; padding:6px; border:1.5px solid #8b5a2b; border-radius:6px; font-family:Georgia,serif;"></select>
                        <div style="display:flex; gap:6px; margin-top:6px;">
                            <button type="button" id="al_addPageBtn" class="action-btn" style="flex:1; padding:5px;">+ Стр.</button>
                            <button type="button" id="al_delPageBtn" class="action-btn danger" style="flex:1; padding:5px;">🗑 Стр.</button>
                        </div>
                    </div>
                    <div>
                        <input type="text" id="al_editPageTitle" placeholder="Название главы (идёт в Содержание)" style="width:100%; box-sizing:border-box; padding:7px; border:1.5px solid #8b5a2b; border-radius:6px; margin-bottom:6px;">
                        <div id="al_visualEditor" contenteditable="true" style="min-height:240px; max-height:380px; overflow-y:auto; padding:12px; background:#fbf2de; border:1.5px solid #8b5a2b; border-radius:7px; line-height:1.55;"></div>
                        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-top:8px;">
                         <input type="file" id="al_imgInput" accept="image/*" style="font-size:12.5px;">
                         <select id="al_imgAlign" style="padding:6px; border:1.5px solid #8b5a2b; border-radius:6px; font-family:Georgia,serif;">
                             <option value="left">Обтекание: слева</option>
                             <option value="right">Обтекание: справа</option>
                             <option value="center">По центру</option>
                         </select>
                         <button type="button" id="al_insertImgBtn" class="action-btn gold">📷 Вставить картинку</button>
                         <span style="font-size:12px; color:#5a3818;">(до 5 МБ, сжимается само)</span>
                         <button type="button" id="al_saveBookBtn" class="action-btn">💾 Сохранить изменения книги</button>
                     </div>
                        <div id="al_editStatus" style="margin-top:6px; font-size:13.5px; font-weight:bold;"></div>
                    </div>
                </div>
            </div>
        `;

        wrap.appendChild(toggleBtn);
        wrap.appendChild(panel);
        if (insertAfterEl && insertAfterEl.nextSibling) {
            targetParent.insertBefore(wrap, insertAfterEl.nextSibling);
        } else {
            targetParent.appendChild(wrap);
        }

        toggleBtn.onclick = async () => {
            const open = panel.style.display === 'block';
            panel.style.display = open ? 'none' : 'block';
            if (!open && !loaded) await loadBooksList();
        };

        document.getElementById('al_uploadBtn').onclick = handleFileUpload;
        document.getElementById('al_closeEditorBtn').onclick = () => {
            document.getElementById('al_editorBox').style.display = 'none';
        };
        document.getElementById('al_editPageList').onchange = (e) => selectEditPage(Number(e.target.value));
        document.getElementById('al_addPageBtn').onclick = addEditPage;
        document.getElementById('al_delPageBtn').onclick = delEditPage;
        document.getElementById('al_insertImgBtn').onclick = insertImageIntoBookPage;
        document.getElementById('al_saveBookBtn').onclick = saveEditedBook;
        document.getElementById('al_saveBookTopBtn').onclick = saveEditedBook;
    }

    async function loadBooksList() {
        const box = document.getElementById('al_booksList');
        box.innerHTML = 'Загрузка...';
        try {
            const res = await fetch('/api/admin/library', { credentials: 'include', cache: 'no-store' });
            const data = await res.json();
            booksList = data.books || [];
            loaded = true;
            renderBooksList();
        } catch (e) {
            box.innerHTML = '<span style="color:#8b1e0b;">Ошибка загрузки списка книг.</span>';
        }
    }

    function renderBooksList() {
        const box = document.getElementById('al_booksList');
        if (!booksList.length) {
            box.innerHTML = '<div style="padding:12px; color:#6a4928;">Книг пока нет. Загрузите первую книгу выше!</div>';
            return;
        }
        box.innerHTML = '';
        booksList.forEach((b, idx) => {
            const row = document.createElement('div');
            row.style.cssText = `
                display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;
                padding:10px 12px; margin-bottom:8px; border-radius:8px;
                background:${b.is_hidden ? 'rgba(139,30,11,0.08)' : '#fff'};
                border:1.5px solid ${b.is_hidden ? '#c62828' : '#8b5a2b'};
            `;
            row.innerHTML = `
                <div style="flex:1; min-width:200px;">
                    <div style="font-weight:bold; font-size:15.5px; color:#2b1708;">
                        ${idx + 1}. ${b.title} <span style="color:#6a4928; font-weight:normal;">(${b.page_count} стр.)</span>
                    </div>
                    <div style="font-size:12.5px; color:#6a4928;">
                        ${b.author ? `Автор: ${b.author} • ` : ''}${b.is_hidden ? '<b style="color:#8b1e0b;">Скрыта</b>' : '<b style="color:#1b5e20;">Опубликована</b>'}
                    </div>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="action-btn gold" ${idx === 0 ? 'disabled style="opacity:0.4;"' : ''} data-act="up">⬆</button>
                    <button type="button" class="action-btn gold" ${idx === booksList.length - 1 ? 'disabled style="opacity:0.4;"' : ''} data-act="down">⬇</button>
                    <button type="button" class="action-btn ${b.is_hidden ? 'danger' : ''}" data-act="toggle">${b.is_hidden ? '🙈 Показать' : '👁 Скрыть'}</button>
                    <button type="button" class="action-btn" data-act="edit">✏ Редактировать</button>
                    <button type="button" class="action-btn danger" data-act="del">🗑</button>
                </div>
            `;
            row.querySelector('[data-act="up"]').onclick = () => moveBook(idx, -1);
            row.querySelector('[data-act="down"]').onclick = () => moveBook(idx, 1);
            row.querySelector('[data-act="toggle"]').onclick = () => toggleBookHidden(b);
            row.querySelector('[data-act="edit"]').onclick = () => openBookEditor(b.id);
            row.querySelector('[data-act="del"]').onclick = () => deleteBook(b);
            box.appendChild(row);
        });
    }

    async function moveBook(idx, dir) {
        const target = idx + dir;
        if (target < 0 || target >= booksList.length) return;
        [booksList[idx], booksList[target]] = [booksList[target], booksList[idx]];
        renderBooksList();
        await fetch('/api/admin/library', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'reorder', order: booksList.map(b => b.id) })
        });
    }

    async function toggleBookHidden(book) {
        const next = !book.is_hidden;
        await fetch('/api/admin/library', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'toggle_hidden', id: book.id, is_hidden: next })
        });
        book.is_hidden = next ? 1 : 0;
        renderBooksList();
    }

    async function deleteBook(book) {
        if (!confirm(`Удалить книгу «${book.title}» из библиотеки навсегда?`)) return;
        await fetch(`/api/admin/library?id=${encodeURIComponent(book.id)}`, {
            method: 'DELETE', credentials: 'include'
        });
        booksList = booksList.filter(b => b.id !== book.id);
        renderBooksList();
    }

    // Разбивка массива параграфов на страницы по ~50 строк + автосборка Содержания
    function paginateParagraphs(blocks, defaultTitle) {
        const pages = [];
        const toc = [];
        let buf = [];
        let lines = 0;
        let currentTitle = defaultTitle;

        function flush() {
            if (!buf.length) return;
            const pNum = pages.length + 1;
            pages.push({ p: pNum, t: currentTitle, h: buf.join('\n') });
            buf = [];
            lines = 0;
        }

        blocks.forEach(block => {
            const isHeading = block.type === 'h2' || block.type === 'h3';
            const textLen = (block.text || '').length;
            const estLines = isHeading ? 3 : Math.max(1, Math.ceil(textLen / 90) + 1);

            if (buf.length > 0 && (lines + estLines > TARGET_LINES || (isHeading && lines > 20))) {
                flush();
            }
            if (isHeading) {
                currentTitle = block.text.slice(0, 120);
                toc.push({ p: pages.length + 1, t: currentTitle, s: block.type === 'h3' });
                buf.push(`<${block.type} class="book-sec-heading">${block.text}</${block.type}>`);
            } else {
                buf.push(`<p>${block.html || block.text}</p>`);
            }
            lines += estLines;
        });
        flush();

        if (!pages.length) pages.push({ p: 1, t: defaultTitle, h: '<p>Пустой документ.</p>' });
        if (!toc.length) toc.push({ p: 1, t: defaultTitle, s: false });
        return { pages, toc };
    }

    function textToBlocks(rawText) {
        const lines = rawText.replace(/\r\n/g, '\n').split('\n');
        const blocks = [];
        const chapterRe = /^(глава|часть|раздел|приложение)\s+[\dIVXLCDM]+/i;
        for (const line of lines) {
            const t = line.trim();
            if (!t) continue;
            if (chapterRe.test(t) || (t.length < 70 && t === t.toUpperCase() && /[А-ЯA-Z]{4,}/.test(t))) {
                blocks.push({ type: /^часть/i.test(t) ? 'h2' : 'h3', text: t });
            } else {
                const safe = t.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');
                blocks.push({ type: 'p', text: t, html: safe });
            }
        }
        return blocks;
    }

    async function extractFileToBlocks(file) {
        const ext = (file.name.split('.').pop() || '').toLowerCase();

        if (ext === 'docx') {
            const mammoth = await loadScriptOnce('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js', 'mammoth');
            const arrayBuffer = await file.arrayBuffer();
            const res = await mammoth.convertToHtml({ arrayBuffer });
            const doc = new DOMParser().parseFromString(res.value, 'text/html');
            const blocks = [];
            doc.body.querySelectorAll('h1,h2,h3,h4,p,li').forEach(el => {
                const txt = el.textContent.trim();
                if (!txt) return;
                const tag = el.tagName.toLowerCase();
                if (tag === 'h1' || tag === 'h2') blocks.push({ type: 'h2', text: txt });
                else if (tag === 'h3' || tag === 'h4') blocks.push({ type: 'h3', text: txt });
                else blocks.push({ type: 'p', text: txt, html: el.innerHTML });
            });
            return blocks;
        }

        if (ext === 'pdf') {
            const pdfjsLib = await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', 'pdfjsLib');
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const data = new Uint8Array(await file.arrayBuffer());
            const pdf = await pdfjsLib.getDocument({ data }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const tc = await page.getTextContent();
                fullText += tc.items.map(it => it.str).join(' ') + '\n\n';
            }
            return textToBlocks(fullText);
        }

        if (ext === 'fb2' || ext === 'html' || ext === 'htm') {
            const raw = await file.text();
            const doc = new DOMParser().parseFromString(raw, ext === 'fb2' ? 'text/xml' : 'text/html');
            const blocks = [];
            doc.querySelectorAll('title, h1, h2, h3, p').forEach(el => {
                const txt = el.textContent.trim();
                if (!txt) return;
                const tag = el.tagName.toLowerCase();
                if (tag === 'title' || tag === 'h1' || tag === 'h2') blocks.push({ type: 'h2', text: txt });
                else if (tag === 'h3') blocks.push({ type: 'h3', text: txt });
                else blocks.push({ type: 'p', text: txt });
            });
            return blocks;
        }

        // TXT / MD
        return textToBlocks(await file.text());
    }

    async function handleFileUpload() {
        const status = document.getElementById('al_uploadStatus');
        const fileInp = document.getElementById('al_fileInput');
        const file = fileInp.files && fileInp.files[0];
        if (!file) { alert('Выберите файл книги (.docx, .pdf, .txt, .fb2, .html)!'); return; }

        const title = document.getElementById('al_newTitle').value.trim() || file.name.replace(/\.[^.]+$/, '');
        const author = document.getElementById('al_newAuthor').value.trim();
        const desc = document.getElementById('al_newDesc').value.trim();

        status.style.color = '#5a3818';
        status.textContent = '⏳ Чтение файла и разбивка на страницы...';

        try {
            const blocks = await extractFileToBlocks(file);
            const { pages, toc } = paginateParagraphs(blocks, title);

            status.textContent = `⏳ Сохранение книги (${pages.length} стр.) в базу...`;
            const res = await fetch('/api/admin/library', {
                method: 'POST', credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_book',
                    title, author, description: desc, pages, toc
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');

            document.getElementById('al_newTitle').value = '';
            document.getElementById('al_newAuthor').value = '';
            document.getElementById('al_newDesc').value = '';
            fileInp.value = '';
            status.style.color = '#1b5e20';
            status.textContent = `✔ Книга «${title}» загружена (${pages.length} стр., ${toc.length} глав в содержании)!`;
            await loadBooksList();
        } catch (err) {
            status.style.color = '#8b1e0b';
            status.textContent = '✖ Ошибка: ' + err.message;
        }
    }

    // --- РЕДАКТОР КНИГИ ---
    async function openBookEditor(bookId) {
        const box = document.getElementById('al_editorBox');
        const st = document.getElementById('al_editStatus');
        box.style.display = 'block';
        st.textContent = 'Загрузка книги...';

        const res = await fetch(`/api/admin/library?id=${encodeURIComponent(bookId)}`, { credentials: 'include', cache: 'no-store' });
        const data = await res.json();
        editingBook = data.book;
        editingPages = data.pages || [];
        editingToc = data.toc || [];

        document.getElementById('al_editorHeader').textContent = `✏ Редактирование: ${editingBook.title}`;
        document.getElementById('al_editTitle').value = editingBook.title;
        document.getElementById('al_editAuthor').value = editingBook.author || '';
        document.getElementById('al_editDesc').value = editingBook.description || '';

        renderEditPagesList();
        selectEditPage(0);
        st.textContent = '';
        box.scrollIntoView({ behavior: 'smooth' });
    }

    function renderEditPagesList() {
        const sel = document.getElementById('al_editPageList');
        sel.innerHTML = '';
        editingPages.forEach((p, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            opt.textContent = `Стр. ${idx + 1}: ${p.t || 'Без названия'}`;
            if (idx === selectedPageIdx) opt.selected = true;
            sel.appendChild(opt);
        });
    }

    function commitCurrentEditPage() {
        if (!editingPages[selectedPageIdx]) return;
        editingPages[selectedPageIdx].t = document.getElementById('al_editPageTitle').value.trim();
        editingPages[selectedPageIdx].h = document.getElementById('al_visualEditor').innerHTML.trim();
    }

    function selectEditPage(idx) {
        if (editingPages[selectedPageIdx] && document.getElementById('al_visualEditor').innerHTML) {
            commitCurrentEditPage();
        }
        selectedPageIdx = Math.max(0, Math.min(editingPages.length - 1, idx));
        const p = editingPages[selectedPageIdx];
        if (!p) return;
        document.getElementById('al_editPageTitle').value = p.t || '';
        const vis = document.getElementById('al_visualEditor');
        vis.innerHTML = p.h || '';
        if (window.GornitsaContent) window.GornitsaContent.applyImages(vis);
    }

    function addEditPage() {
        commitCurrentEditPage();
        const nextNum = editingPages.length + 1;
        editingPages.push({ p: nextNum, t: `Глава ${nextNum}`, h: `<h3 class="book-sec-heading">Глава ${nextNum}</h3><p>Текст...</p>` });
        selectedPageIdx = editingPages.length - 1;
        renderEditPagesList();
        selectEditPage(selectedPageIdx);
    }

    function delEditPage() {
        if (editingPages.length <= 1) { alert('Нельзя удалить последнюю страницу.'); return; }
        editingPages.splice(selectedPageIdx, 1);
        editingPages.forEach((p, i) => p.p = i + 1);
        selectedPageIdx = Math.max(0, selectedPageIdx - 1);
        renderEditPagesList();
        selectEditPage(selectedPageIdx);
    }

async function insertImageIntoBookPage() {
        const inp = document.getElementById('al_imgInput');
        const alignSel = document.getElementById('al_imgAlign');
        const file = inp.files && inp.files[0];
        if (!file) { alert('Выберите картинку!'); return; }
        if (file.size > 5 * 1024 * 1024) {
            alert('Файл слишком большой! Максимум — 5 МБ.');
            return;
        }

        const align = alignSel ? alignSel.value : 'left';
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = async () => {
                const maxW = align === 'center' ? 720 : 380;
                let w = img.width;
                let h = img.height;
                if (w > maxW) {
                    h = Math.round(h * (maxW / w));
                    w = maxW;
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

                let style = 'display:block; margin:10px auto; max-width:100%; height:auto; border-radius:6px;';
                if (align === 'left') {
                    style = 'float:left; margin:4px 14px 10px 0; max-width:45%; height:auto; border-radius:6px;';
                } else if (align === 'right') {
                    style = 'float:right; margin:4px 0 10px 14px; max-width:45%; height:auto; border-radius:6px;';
                }

                const name = `lib-img-${Date.now()}.jpg`;
                let imgSrc = dataUrl;
                if (window.GornitsaContent && typeof window.GornitsaContent.saveImage === 'function') {
                    await window.GornitsaContent.saveImage(name, dataUrl, 'image/jpeg', dataUrl.length);
                    imgSrc = `images/${name}`;
                }

                const vis = document.getElementById('al_visualEditor');
                vis.innerHTML = `<img src="${imgSrc}" style="${style}" alt="Иллюстрация">\n` + vis.innerHTML;
                if (window.GornitsaContent) window.GornitsaContent.applyImages(vis);
                inp.value = '';
                document.getElementById('al_editStatus').textContent = 'Картинка сжата и вставлена. Нажмите «Сохранить изменения книги».';
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    async function saveEditedBook() {
        commitCurrentEditPage();
        const st = document.getElementById('al_editStatus');
        st.style.color = '#5a3818';
        st.textContent = '⏳ Сохранение...';

        // Автоматически пересобираем Содержание по главам
        const newToc = [];
        let lastT = '';
        editingPages.forEach((p, idx) => {
            p.p = idx + 1;
            const t = (p.t || '').trim();
            if (t && t !== lastT) {
                newToc.push({ p: p.p, t, s: !/<h2\b/i.test(p.h) });
                lastT = t;
            }
        });

        try {
            const res = await fetch('/api/admin/library', {
                method: 'POST', credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'save_book',
                    id: editingBook.id,
                    title: document.getElementById('al_editTitle').value.trim() || editingBook.title,
                    author: document.getElementById('al_editAuthor').value.trim(),
                    description: document.getElementById('al_editDesc').value.trim(),
                    pages: editingPages,
                    toc: newToc
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Ошибка');
            st.style.color = '#1b5e20';
            st.textContent = `✔ Сохранено (${editingPages.length} стр., Содержание обновлено)!`;
            await loadBooksList();
        } catch (err) {
            st.style.color = '#8b1e0b';
            st.textContent = '✖ ' + err.message;
        }
    }

    function waitAndMount(attempts) {
        if (document.getElementById('adminLibraryWrap')) return;
        if (document.getElementById('adminBookWrap') || attempts <= 0) mountLibraryAdmin();
        else setTimeout(() => waitAndMount(attempts - 1), 150);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => waitAndMount(25));
    else waitAndMount(25);
})();