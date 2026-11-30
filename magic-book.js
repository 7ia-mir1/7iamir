/* === АВТОНОМНЫЙ МОДУЛЬ ВОЛШЕБНОЙ КНИГИ (magic-book.js) === */
(function () {
    const PAGES_PER_SPREAD = 3; // В 3 раза больше текста на каждой странице
    const BOOKMARK_KEY = 'gornitsa_magic_book_bookmark_v2';

    let mergedPages = [];
    let mergedToc = [];
    let currentBookPage = 1;
    let pendingBookmarkPage = null;
    let pendingBookmarkTitle = '';
    let domInitialized = false;

    function ensureBookDOM() {
        if (domInitialized) return;
        domInitialized = true;

        const wrapper = document.createElement('div');
        wrapper.id = 'magicBookModuleRoot';
        wrapper.innerHTML = `
            <!-- Главное окно Волшебной Книги (без верхней шапки и названия книги) -->
            <div class="book-modal-overlay" id="magicBookOverlay">
                <div class="magic-book-window">
                    <div class="book-subheader">
                        <span id="bookCurrentChapterTitle">Вступление в игру</span>
                        <span id="savedBookmarkStatus">Закладка не установлена</span>
                    </div>
                    <div class="book-page-content" id="bookPageContent"></div>
                    <div class="book-footer">
                        <div class="book-footer-group">
                            <button type="button" class="book-btn toc-main-btn" id="bookOpenTocBtn">Содержание</button>
                            <button type="button" class="book-btn" id="bookSaveBmBtn">Запомнить стр</button>
                            <button type="button" class="book-btn" id="gotoBookmarkBtn" style="display:none; border-color:#50fa7b; color:#50fa7b;">Закладка</button>
                        </div>

                        <div class="book-footer-group">
                            <button type="button" class="book-btn arrow-btn" id="bookPrevBtn" title="Предыдущая страница">⬅</button>
                            <div class="page-jump-box">
                                <span id="bookPageIndicator">Стр. 1 из 96</span>
                                <input type="number" id="pageJumpInput" class="page-jump-input" min="1" max="96" value="1">
                                <button type="button" class="book-btn" id="pageJumpBtn">Перейти</button>
                            </div>
                            <button type="button" class="book-btn arrow-btn" id="bookNextBtn" title="Следующая страница">➡</button>
                        </div>

                        <div class="book-footer-group">
                            <button type="button" class="book-btn close-btn" id="bookCloseBtn" title="Закрыть книгу">✖</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Отдельное окно СОДЕРЖАНИЯ -->
            <div class="toc-separate-overlay" id="separateTocOverlay">
                <div class="toc-separate-window">
                    <div class="toc-header">
                        <strong style="color:#ffd700; font-size:17px;">📜 СОДЕРЖАНИЕ: Волшебная книга. Диагностика пар</strong>
                        <button type="button" class="book-btn close-btn" id="tocCloseBtn" title="Закрыть содержание">✖</button>
                    </div>
                    <div class="toc-search-bar">
                        <span>🔍 Поиск:</span>
                        <input type="text" id="tocSearchInput" class="toc-search-input" placeholder="Введите главу, уровень или приложение...">
                    </div>
                    <div class="toc-list" id="tocListContainer"></div>
                </div>
            </div>

            <!-- Диалог: Запомнить страницу? -->
            <div class="bookmark-prompt-overlay" id="bookmarkPromptOverlay">
                <div class="bookmark-prompt-box">
                    <h3>🔖 Запомнить эту страницу?</h3>
                    <p id="bookmarkPromptText">Вы открыли раздел. Запомнить эту страницу?</p>
                    <div class="bookmark-prompt-actions">
                        <button type="button" class="book-btn" style="border-color:#50fa7b; color:#50fa7b;" id="bmConfirmYesBtn">✅ Да</button>
                        <button type="button" class="book-btn close-btn" id="bmConfirmNoBtn">Нет</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(wrapper);

        document.getElementById('bookOpenTocBtn').onclick = openSeparateTOC;
        document.getElementById('bookSaveBmBtn').onclick = () => {
            const cur = mergedPages[currentBookPage - 1];
            askRememberPage(currentBookPage, cur ? cur.t : `Стр. ${currentBookPage}`);
        };
        document.getElementById('gotoBookmarkBtn').onclick = goToSavedBookmark;
        document.getElementById('bookPrevBtn').onclick = () => changeBookPage(-1);
        document.getElementById('bookNextBtn').onclick = () => changeBookPage(1);
        document.getElementById('pageJumpBtn').onclick = jumpToInputPage;
        document.getElementById('pageJumpInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') jumpToInputPage();
        });
        document.getElementById('bookCloseBtn').onclick = closeMagicBook;
        document.getElementById('tocCloseBtn').onclick = closeSeparateTOC;
        document.getElementById('tocSearchInput').addEventListener('input', (e) => {
            renderTocList(e.target.value);
        });
        document.getElementById('bmConfirmYesBtn').onclick = () => confirmRememberPage(true);
        document.getElementById('bmConfirmNoBtn').onclick = () => confirmRememberPage(false);
    }

    // Пересчёт старого номера страницы (1..286) в новый укрупнённый (1..96)
    function mapOldPageToNew(oldPageNum) {
        const n = Number(oldPageNum);
        if (!Number.isFinite(n) || n < 1) return 1;
        return Math.ceil(n / PAGES_PER_SPREAD);
    }

    // Автоматически объединяем каждые 3 страницы в 1 и пересчитываем внутренние ссылки
    function buildMergedBook(rawBook) {
        const rawPages = Array.isArray(rawBook.pages) ? rawBook.pages : [];
        const rawToc = Array.isArray(rawBook.toc) ? rawBook.toc : [];

        mergedPages = [];
        for (let i = 0; i < rawPages.length; i += PAGES_PER_SPREAD) {
            const chunk = rawPages.slice(i, i + PAGES_PER_SPREAD);
            const newPageNum = Math.floor(i / PAGES_PER_SPREAD) + 1;
            const title = chunk[0].t || `Страница ${newPageNum}`;

            let combinedHtml = chunk.map(item => item.h || '').join('\n');

            // Обновляем встроенные переходы jumpToBookPageWithPrompt(75, 'Стр. 75') -> новый номер
            combinedHtml = combinedHtml.replace(
                /jumpToBookPageWithPrompt\(\s*(\d+)\s*,\s*(['"])[^'"]*\2\s*\)/g,
                (_, oldP) => {
                    const mapped = mapOldPageToNew(oldP);
                    return `jumpToBookPageWithPrompt(${mapped}, 'Стр. ${mapped}')`;
                }
            );
            combinedHtml = combinedHtml.replace(
                />\s*стр\.\s*(\d+)\s*</gi,
                (_, oldP) => `>стр. ${mapOldPageToNew(oldP)}<`
            );

            mergedPages.push({
                p: newPageNum,
                t: title,
                h: combinedHtml
            });
        }

        const maxPage = Math.max(1, mergedPages.length);
        mergedToc = rawToc.map(item => ({
            t: item.t,
            s: item.s,
            p: Math.min(maxPage, mapOldPageToNew(item.p))
        }));
    }

    async function ensureBookContent() {
        if (mergedPages.length) return;
        const book = await window.GornitsaContent.loadBook();
        buildMergedBook(book);
    }

    function sanitizeBookHtml(html) {
        const allowedTags = new Set([
            'h2', 'h3', 'p', 'br', 'div', 'img', 'strong', 'span', 'table', 'tr', 'th', 'td'
        ]);
        const parsed = new DOMParser().parseFromString(html, 'text/html');

        function copyNode(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                return document.createTextNode(node.nodeValue);
            }
            if (node.nodeType !== Node.ELEMENT_NODE) {
                return document.createDocumentFragment();
            }
            const tag = node.tagName.toLowerCase();
            if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
                return document.createDocumentFragment();
            }
            if (!allowedTags.has(tag)) {
                const fragment = document.createDocumentFragment();
                node.childNodes.forEach(child => fragment.appendChild(copyNode(child)));
                return fragment;
            }

            const clean = document.createElement(tag);
            if (node.hasAttribute('class')) {
                const safeClasses = node.getAttribute('class').split(/\s+/)
                    .filter(name => /^[a-zA-Z0-9_-]{1,60}$/.test(name));
                if (safeClasses.length) clean.className = safeClasses.join(' ');
            }
            if (tag === 'span' && node.classList.contains('book-page-link')) {
                const onclickAttr = node.getAttribute('onclick') || '';
                const m = /jumpToBookPageWithPrompt\(\s*(\d+)/.exec(onclickAttr);
                if (m) {
                    const targetP = Number(m[1]);
                    clean.addEventListener('click', () => {
                        jumpToBookPageWithPrompt(targetP, `Стр. ${targetP}`);
                    });
                }
            }
            if (tag === 'img') {
                const source = node.getAttribute('src') || '';
                if (!source.startsWith('images/')) return document.createDocumentFragment();
                clean.setAttribute('src', source);
                clean.setAttribute('alt', node.getAttribute('alt') || '');
            }
            node.childNodes.forEach(child => clean.appendChild(copyNode(child)));
            return clean;
        }

        const fragment = document.createDocumentFragment();
        parsed.body.childNodes.forEach(child => fragment.appendChild(copyNode(child)));
        return fragment;
    }

    function getSavedBookmark() {
        try {
            const raw = localStorage.getItem(BOOKMARK_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function updateBookmarkUI() {
        const bm = getSavedBookmark();
        const statusEl = document.getElementById('savedBookmarkStatus');
        const btnEl = document.getElementById('gotoBookmarkBtn');
        if (!statusEl || !btnEl) return;

        if (bm && bm.page) {
            statusEl.innerText = `🔖 Закладка: стр. ${bm.page}`;
            btnEl.style.display = 'inline-block';
            btnEl.innerText = `🔖 Стр. ${bm.page}`;
        } else {
            statusEl.innerText = 'Закладка не установлена';
            btnEl.style.display = 'none';
        }
    }

    async function openMagicBook() {
        ensureBookDOM();
        await ensureBookContent();
        const bm = getSavedBookmark();
        if (bm && bm.page >= 1 && bm.page <= mergedPages.length) {
            currentBookPage = bm.page;
        } else {
            currentBookPage = 1;
        }
        renderBookPage(currentBookPage);
        updateBookmarkUI();
        document.getElementById('magicBookOverlay').classList.add('active');
        sessionStorage.setItem('GORNITSA_BOOK_PAGE', String(currentBookPage));
    }

    function closeMagicBook() {
        const ov = document.getElementById('magicBookOverlay');
        if (ov) ov.classList.remove('active');
        closeSeparateTOC();
        sessionStorage.removeItem('GORNITSA_BOOK_PAGE');
        sessionStorage.removeItem('GORNITSA_BOOK_PROMPT');
    }

    function renderBookPage(pageNum) {
        if (!mergedPages.length) return;
        currentBookPage = Math.max(1, Math.min(mergedPages.length, pageNum));
        const ov = document.getElementById('magicBookOverlay');
        if (ov && ov.classList.contains('active')) {
            sessionStorage.setItem('GORNITSA_BOOK_PAGE', String(currentBookPage));
        }
        const pageObj = mergedPages[currentBookPage - 1];
        const contentEl = document.getElementById('bookPageContent');
        contentEl.replaceChildren(sanitizeBookHtml(pageObj.h));
        contentEl.scrollTop = 0;
        if (window.GornitsaContent && typeof window.GornitsaContent.applyImages === 'function') {
            window.GornitsaContent.applyImages(contentEl);
        }

        document.getElementById('bookCurrentChapterTitle').innerText = pageObj.t;
        document.getElementById('bookPageIndicator').innerText = `Стр. ${currentBookPage} из ${mergedPages.length}`;
        const inputEl = document.getElementById('pageJumpInput');
        inputEl.max = String(mergedPages.length);
        inputEl.value = currentBookPage;
    }

    function changeBookPage(delta) {
        renderBookPage(currentBookPage + delta);
    }

    function jumpToInputPage() {
        const val = parseInt(document.getElementById('pageJumpInput').value, 10);
        if (!isNaN(val)) {
            renderBookPage(val);
        }
    }

    async function goToSavedBookmark() {
        ensureBookDOM();
        await ensureBookContent();
        const bm = getSavedBookmark();
        if (bm && bm.page) {
            renderBookPage(bm.page);
        }
    }

    async function openSeparateTOC() {
        ensureBookDOM();
        await ensureBookContent();
        document.getElementById('tocSearchInput').value = '';
        renderTocList('');
        document.getElementById('separateTocOverlay').classList.add('active');
        sessionStorage.setItem('GORNITSA_BOOK_TOC', '1');
    }

    function closeSeparateTOC() {
        const ov = document.getElementById('separateTocOverlay');
        if (ov) ov.classList.remove('active');
        sessionStorage.removeItem('GORNITSA_BOOK_TOC');
    }

    function renderTocList(filterText) {
        const container = document.getElementById('tocListContainer');
        if (!container) return;
        container.innerHTML = '';
        const q = (filterText || '').trim().toLowerCase();

        mergedToc.forEach(item => {
            if (q && !item.t.toLowerCase().includes(q) && !String(item.p).includes(q)) return;
            const row = document.createElement('div');
            row.className = 'toc-item' + (item.s ? ' sub' : '');
            row.innerHTML = `<span>${item.s ? '↳ ' : '📘 '}${item.t}</span><span class="toc-item-page">стр. ${item.p}</span>`;
            row.onclick = () => {
                closeSeparateTOC();
                jumpToBookPageWithPrompt(item.p, item.t);
            };
            container.appendChild(row);
        });
    }

    async function jumpToBookPageWithPrompt(pageNum, chapterTitle) {
        ensureBookDOM();
        await ensureBookContent();
        renderBookPage(pageNum);
        askRememberPage(pageNum, chapterTitle);
    }

    function askRememberPage(pageNum, chapterTitle) {
        ensureBookDOM();
        pendingBookmarkPage = pageNum;
        pendingBookmarkTitle = chapterTitle || `Страница ${pageNum}`;
        document.getElementById('bookmarkPromptText').innerText =
            `Раздел «${pendingBookmarkTitle}» (Стр. ${pageNum}). Запомнить эту страницу?`;
        document.getElementById('bookmarkPromptOverlay').classList.add('active');
        sessionStorage.setItem('GORNITSA_BOOK_PROMPT', JSON.stringify({ page: pageNum, title: pendingBookmarkTitle }));
    }

    function confirmRememberPage(shouldSave) {
        const ov = document.getElementById('bookmarkPromptOverlay');
        if (ov) ov.classList.remove('active');
        sessionStorage.removeItem('GORNITSA_BOOK_PROMPT');
        if (shouldSave && pendingBookmarkPage) {
            try {
                localStorage.setItem(BOOKMARK_KEY, JSON.stringify({
                    page: pendingBookmarkPage,
                    title: pendingBookmarkTitle
                }));
            } catch (e) {}
            updateBookmarkUI();
        }
        pendingBookmarkPage = null;
    }

    // Экспортируем публичный интерфейс книги для вызова из избы (горницы)
    window.openMagicBook = openMagicBook;
    window.closeMagicBook = closeMagicBook;
    window.renderBookPage = renderBookPage;
    window.openSeparateTOC = openSeparateTOC;
    window.askRememberPage = askRememberPage;
    window.jumpToBookPageWithPrompt = jumpToBookPageWithPrompt;
})();