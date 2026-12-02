/* === АВТОНОМНЫЙ МОДУЛЬ БИБЛИОТЕКИ В ИЗБЕ-ЧИТАЛЬНЕ (library.js) === */
(function () {
    const BM_PREFIX = 'gornitsa_lib_bookmark_';
    let domReady = false;
    let catalogBooks = [];
    let activeBook = null;
    let activePages = [];
    let activeToc = [];
    let currentPage = 1;
    let pendingBmPage = null;
    let pendingBmTitle = '';

    function ensureLibraryDOM() {
        if (domReady) return;
        domReady = true;

        const style = document.createElement('style');
        style.textContent = `
            .lib-catalog-overlay {
                position: fixed; inset: 0; background: rgba(10, 6, 3, 0.88);
                z-index: 310; display: none; justify-content: center; align-items: center;
                backdrop-filter: blur(4px); font-family: 'Georgia', serif;
            }
            .lib-catalog-overlay.active { display: flex; }
            .lib-catalog-window {
                width: min(860px, 95vw); height: min(760px, 90vh);
                background: linear-gradient(135deg, #fbf2de 0%, #eedbb7 100%);
                color: #2b180a; border: 5px solid #6e4726; outline: 2px solid #d4af37;
                border-radius: 14px; display: flex; flex-direction: column;
                box-shadow: 0 20px 60px rgba(0,0,0,0.95); overflow: hidden;
            }
            .lib-catalog-header {
                background: linear-gradient(to bottom, #3b2312, #221207);
                color: #ffd700; padding: 12px 18px; border-bottom: 2px solid #d4af37;
                display: flex; justify-content: space-between; align-items: center; gap: 10px;
            }
            .lib-catalog-search {
                padding: 10px 18px; background: rgba(92, 54, 24, 0.12);
                border-bottom: 1px dashed #b89356; display: flex; gap: 10px; align-items: center;
            }
            .lib-catalog-search input {
                flex: 1; padding: 7px 12px; border: 1.5px solid #8b5a2b; border-radius: 7px;
                background: #fffdf7; color: #2b180a; font-family: 'Georgia', serif; font-size: 14.5px;
            }
            .lib-catalog-list {
                flex: 1; overflow-y: auto; padding: 14px 20px; display: flex; flex-direction: column; gap: 10px;
            }
            .lib-book-card {
                background: rgba(255, 252, 242, 0.88); border: 2px solid #8b5a2b;
                border-radius: 10px; padding: 12px 16px; cursor: pointer;
                display: flex; justify-content: space-between; align-items: center; gap: 14px;
                transition: all 0.18s;
            }
            .lib-book-card:hover {
                background: #fff8e7; border-color: #d4af37;
                box-shadow: 0 4px 14px rgba(92, 54, 24, 0.25); transform: translateX(3px);
            }
            .lib-book-title { font-size: 17px; font-weight: bold; color: #5a1807; }
            .lib-book-meta { font-size: 13px; color: #6a4928; margin-top: 3px; }
            .lib-book-badge {
                background: #3b2312; color: #ffd700; border: 1px solid #d4af37;
                padding: 4px 10px; border-radius: 6px; font-size: 13px; font-weight: bold;
                white-space: nowrap; text-align: center;
            }
            .lib-book-bm-tag {
                display: inline-block; margin-left: 8px; background: #1f5c33; color: #fff;
                padding: 1px 7px; border-radius: 4px; font-size: 11.5px;
            }
        `;
        document.head.appendChild(style);

        const root = document.createElement('div');
        root.id = 'libraryModuleRoot';
        root.innerHTML = `
            <!-- 1. Окно Перечня книг -->
            <div class="lib-catalog-overlay" id="libCatalogOverlay">
                <div class="lib-catalog-window">
                    <div class="lib-catalog-header">
                        <strong style="font-size:18px;">📚 Изба-читальня: Перечень книг</strong>
                        <div style="display:flex; align-items:center; gap:10px;">
                            <button type="button" class="book-btn" id="libOpenBooksChatBtn" style="background:linear-gradient(to bottom,#7a5230,#4a301a); color:#ffd700; border:1.5px solid #ffd700; padding:6px 14px; font-weight:bold; cursor:pointer;" title="Открыть общий чат обсуждения книг">💬 Чат - Обсуждение книг</button>
                            <button type="button" class="book-btn close-btn" id="libCatalogCloseBtn" title="Вернуться в Читальню">✖</button>
                        </div>
                    </div>
                    <div class="lib-catalog-search">
                        <span>🔍</span>
                        <input type="text" id="libCatalogSearchInput" placeholder="Поиск книги по названию или автору...">
                    </div>
                    <div class="lib-catalog-list" id="libCatalogList"></div>
                </div>
            </div>

            <!-- 2. Окно Читалки книги (идентично книге в избе) -->
            <div class="book-modal-overlay" id="libReaderOverlay" style="z-index:330;">
                <div class="magic-book-window">
                    <div class="book-page-content" id="libPageContent"></div>
                    <div class="book-footer">
                        <div class="book-footer-group">
                            <button type="button" class="book-btn toc-main-btn" id="libOpenTocBtn">Содержание</button>
                            <button type="button" class="book-btn" id="libSaveBmBtn">Запомнить стр</button>
                            <button type="button" class="book-btn" id="libGotoBmBtn" style="display:none; border-color:#50fa7b; color:#50fa7b;">🔖</button>
                        </div>
                        <div class="book-footer-group">
                            <button type="button" class="book-btn arrow-btn" id="libPrevBtn" title="Предыдущая">⬅</button>
                            <div class="page-jump-box">
                                <span id="libPageIndicator">1 / 1</span>
                                <input type="number" id="libJumpInput" class="page-jump-input" min="1" max="1" value="1">
                                <button type="button" class="book-btn" id="libJumpBtn">Перейти</button>
                            </div>
                            <button type="button" class="book-btn arrow-btn" id="libNextBtn" title="Следующая">➡</button>
                        </div>
                        <div class="book-footer-group">
                            <button type="button" class="book-btn close-btn" id="libReaderCloseBtn" title="Вернуться к списку книг">✖</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 3. Окно Содержания книги -->
            <div class="toc-separate-overlay" id="libTocOverlay" style="z-index:370;">
                <div class="toc-separate-window">
                    <div class="toc-header">
                        <strong id="libTocTitle" style="color:#ffd700; font-size:17px;">📜 СОДЕРЖАНИЕ</strong>
                        <button type="button" class="book-btn close-btn" id="libTocCloseBtn">✖</button>
                    </div>
                    <div class="toc-search-bar">
                        <span>🔍 Поиск:</span>
                        <input type="text" id="libTocSearchInput" class="toc-search-input" placeholder="Фильтр по главам...">
                    </div>
                    <div class="toc-list" id="libTocList"></div>
                </div>
            </div>

            <!-- 4. Диалог закладки -->
            <div class="bookmark-prompt-overlay" id="libBmPromptOverlay" style="z-index:430;">
                <div class="bookmark-prompt-box">
                    <h3>🔖 Запомнить эту страницу?</h3>
                    <p id="libBmPromptText"></p>
                    <div class="bookmark-prompt-actions">
                        <button type="button" class="book-btn" style="border-color:#50fa7b; color:#50fa7b;" id="libBmYesBtn">✅ Да</button>
                        <button type="button" class="book-btn close-btn" id="libBmNoBtn">Нет</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(root);

        document.getElementById('libCatalogCloseBtn').onclick = closeLibraryCatalog;
        document.getElementById('libOpenBooksChatBtn').onclick = () => {
            if (typeof window.openBooksChatModal === 'function') {
                window.openBooksChatModal();
            } else {
                window.location.href = 'books_chat.html';
            }
        };
        document.getElementById('libCatalogSearchInput').addEventListener('input', renderCatalogList);

        document.getElementById('libOpenTocBtn').onclick = openLibToc;
        document.getElementById('libSaveBmBtn').onclick = () => {
            const pObj = activePages[currentPage - 1];
            askLibBookmark(currentPage, pObj ? pObj.t : `Стр. ${currentPage}`);
        };
        document.getElementById('libGotoBmBtn').onclick = goToLibBookmark;
        document.getElementById('libPrevBtn').onclick = () => renderLibPage(currentPage - 1);
        document.getElementById('libNextBtn').onclick = () => renderLibPage(currentPage + 1);
        document.getElementById('libJumpBtn').onclick = () => {
            const v = parseInt(document.getElementById('libJumpInput').value, 10);
            if (!isNaN(v)) renderLibPage(v);
        };
        document.getElementById('libJumpInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') document.getElementById('libJumpBtn').click();
        });

        // Закрытие книги возвращает в Перечень книг!
        document.getElementById('libReaderCloseBtn').onclick = closeLibReaderToCatalog;
        document.getElementById('libTocCloseBtn').onclick = closeLibToc;
        document.getElementById('libTocSearchInput').addEventListener('input', (e) => renderLibToc(e.target.value));
        document.getElementById('libBmYesBtn').onclick = () => confirmLibBookmark(true);
        document.getElementById('libBmNoBtn').onclick = () => confirmLibBookmark(false);
    }

    function getBookmark(bookId) {
        try {
            const raw = localStorage.getItem(BM_PREFIX + bookId);
            return raw ? JSON.parse(raw) : null;
        } catch { return null; }
    }

    async function openLibraryCatalog() {
        ensureLibraryDOM();
        document.getElementById('libCatalogOverlay').classList.add('active');
        const listEl = document.getElementById('libCatalogList');
        listEl.innerHTML = '<div style="text-align:center; padding:30px; color:#5a3818;">Загрузка перечня книг...</div>';

        try {
            const res = await fetch('/api/library', { cache: 'no-store' });
            const data = await res.json();
            catalogBooks = Array.isArray(data.books) ? data.books : [];
            renderCatalogList();
        } catch (err) {
            listEl.innerHTML = '<div style="text-align:center; padding:30px; color:#8b1e0b;">Не удалось загрузить список книг.</div>';
        }
    }

    function closeLibraryCatalog() {
        const ov = document.getElementById('libCatalogOverlay');
        if (ov) ov.classList.remove('active');
    }

    function renderCatalogList() {
        const listEl = document.getElementById('libCatalogList');
        const q = (document.getElementById('libCatalogSearchInput').value || '').trim().toLowerCase();
        listEl.innerHTML = '';

        const filtered = catalogBooks.filter(b =>
            !q || b.title.toLowerCase().includes(q) || (b.author || '').toLowerCase().includes(q)
        );

        if (!filtered.length) {
            listEl.innerHTML = '<div style="text-align:center; padding:30px; color:#6a4928;">В библиотеке пока нет книг (или ничего не найдено).</div>';
            return;
        }

        filtered.forEach((book, idx) => {
            const bm = getBookmark(book.id);
            const card = document.createElement('div');
            card.className = 'lib-book-card';
            card.innerHTML = `
                <div style="flex:1;">
                    <div class="lib-book-title">
                        ${idx + 1}. ${book.title}
                        ${bm ? `<span class="lib-book-bm-tag">🔖 Стр. ${bm.page}</span>` : ''}
                    </div>
                    <div class="lib-book-meta">
                        ${book.author ? `<b>Автор:</b> ${book.author}` : ''}
                        ${book.description ? `${book.author ? ' • ' : ''}${book.description}` : ''}
                    </div>
                </div>
                <div class="lib-book-badge">${book.page_count} стр.</div>
            `;
            card.onclick = () => openLibraryBook(book.id);
            listEl.appendChild(card);
        });
    }

    function sanitizeHtml(html) {
        const allowed = new Set(['h2', 'h3', 'p', 'br', 'div', 'img', 'strong', 'em', 'b', 'i', 'span', 'table', 'tr', 'th', 'td', 'ul', 'ol', 'li']);
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        function copy(node) {
            if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue);
            if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();
            const tag = node.tagName.toLowerCase();
            if (['script', 'style', 'iframe', 'object'].includes(tag)) return document.createDocumentFragment();
            if (!allowed.has(tag)) {
                const f = document.createDocumentFragment();
                node.childNodes.forEach(c => f.appendChild(copy(c)));
                return f;
            }
            const el = document.createElement(tag);
            if (node.hasAttribute('class')) {
                const safe = node.getAttribute('class').split(/\s+/).filter(n => /^[a-zA-Z0-9_-]{1,60}$/.test(n));
                if (safe.length) el.className = safe.join(' ');
            }
            if (tag === 'img') {
                const src = node.getAttribute('src') || '';
                if (!src.startsWith('images/')) return document.createDocumentFragment();
                el.setAttribute('src', src);
                el.setAttribute('alt', node.getAttribute('alt') || '');
            }
            node.childNodes.forEach(c => el.appendChild(copy(c)));
            return el;
        }
        const frag = document.createDocumentFragment();
        parsed.body.childNodes.forEach(c => frag.appendChild(copy(c)));
        return frag;
    }

    async function openLibraryBook(bookId) {
        try {
            const res = await fetch(`/api/library?id=${encodeURIComponent(bookId)}`, { cache: 'no-store' });
            if (!res.ok) throw new Error('Книга не найдена');
            const data = await res.json();

            activeBook = data.book;
            activePages = Array.isArray(data.pages) && data.pages.length ? data.pages : [{ p: 1, t: activeBook.title, h: '<p>Книга пуста.</p>' }];
            activeToc = Array.isArray(data.toc) ? data.toc : [];

            const bm = getBookmark(activeBook.id);
            currentPage = (bm && bm.page >= 1 && bm.page <= activePages.length) ? bm.page : 1;

            closeLibraryCatalog();
            document.getElementById('libReaderOverlay').classList.add('active');
            renderLibPage(currentPage);
            updateLibBmUI();
        } catch (err) {
            alert('Не удалось открыть книгу: ' + err.message);
        }
    }

    function closeLibReaderToCatalog() {
        document.getElementById('libReaderOverlay').classList.remove('active');
        closeLibToc();
        openLibraryCatalog();
    }

    function renderLibPage(pageNum) {
        if (!activePages.length) return;
        currentPage = Math.max(1, Math.min(activePages.length, pageNum));
        const pageObj = activePages[currentPage - 1];
        const contentEl = document.getElementById('libPageContent');
        contentEl.replaceChildren(sanitizeHtml(pageObj.h || ''));
        contentEl.scrollTop = 0;

        if (window.GornitsaContent && typeof window.GornitsaContent.applyImages === 'function') {
            window.GornitsaContent.applyImages(contentEl);
        }

        document.getElementById('libPageIndicator').textContent = `${currentPage} / ${activePages.length}`;
        const inp = document.getElementById('libJumpInput');
        inp.max = String(activePages.length);
        inp.value = currentPage;
    }

    function updateLibBmUI() {
        const btn = document.getElementById('libGotoBmBtn');
        if (!activeBook || !btn) return;
        const bm = getBookmark(activeBook.id);
        if (bm && bm.page) {
            btn.style.display = 'inline-block';
            btn.textContent = `🔖 ${bm.page}`;
        } else {
            btn.style.display = 'none';
        }
    }

    function goToLibBookmark() {
        if (!activeBook) return;
        const bm = getBookmark(activeBook.id);
        if (bm && bm.page) renderLibPage(bm.page);
    }

    function openLibToc() {
        document.getElementById('libTocTitle').textContent = `📜 СОДЕРЖАНИЕ: ${activeBook ? activeBook.title : ''}`;
        document.getElementById('libTocSearchInput').value = '';
        renderLibToc('');
        document.getElementById('libTocOverlay').classList.add('active');
    }

    function closeLibToc() {
        document.getElementById('libTocOverlay').classList.remove('active');
    }

    function renderLibToc(filter) {
        const box = document.getElementById('libTocList');
        box.innerHTML = '';
        const q = (filter || '').trim().toLowerCase();
        const items = activeToc.length ? activeToc : activePages.map(p => ({ p: p.p, t: p.t || `Стр. ${p.p}`, s: false }));

        items.forEach(item => {
            if (q && !item.t.toLowerCase().includes(q) && !String(item.p).includes(q)) return;
            const row = document.createElement('div');
            row.className = 'toc-item' + (item.s ? ' sub' : '');
            row.innerHTML = `<span>${item.s ? '↳ ' : '📘 '}${item.t}</span><span class="toc-item-page">стр. ${item.p}</span>`;
            row.onclick = () => {
                closeLibToc();
                renderLibPage(item.p);
                askLibBookmark(item.p, item.t);
            };
            box.appendChild(row);
        });
    }

    function askLibBookmark(pageNum, title) {
        pendingBmPage = pageNum;
        pendingBmTitle = title || `Стр. ${pageNum}`;
        document.getElementById('libBmPromptText').textContent =
            `Книга «${activeBook ? activeBook.title : ''}», стр. ${pageNum}. Запомнить эту страницу?`;
        document.getElementById('libBmPromptOverlay').classList.add('active');
    }

    function confirmLibBookmark(save) {
        document.getElementById('libBmPromptOverlay').classList.remove('active');
        if (save && activeBook && pendingBmPage) {
            try {
                localStorage.setItem(BM_PREFIX + activeBook.id, JSON.stringify({
                    page: pendingBmPage, title: pendingBmTitle
                }));
            } catch {}
            updateLibBmUI();
        }
        pendingBmPage = null;
    }

    window.openLibraryCatalog = openLibraryCatalog;
})();