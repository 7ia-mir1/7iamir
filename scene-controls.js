/* === АВТОНОМНЫЙ МОДУЛЬ: ПРАВАЯ ПОЛОСКА (КРОМЕ ПЕРВОЙ КАРТИНКИ) + НИЖНЯЯ ПОЛОСКА (СПРАВА НАЛЕВО) + ПЕРЕМЕЩЕНИЕ ОКОН + МАСШТАБ КАРТИНОК === */
(function () {
    const STORAGE_ZOOM_KEY = 'GORNITSA_SCENE_ZOOM_V1';
    const MIN_ZOOM = 0.6;
    const MAX_ZOOM = 2.0;
    const STEP_ZOOM = 0.15;

    let currentZoom = parseFloat(localStorage.getItem(STORAGE_ZOOM_KEY)) || 1;
    currentZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, currentZoom));
    window.GORNITSA_SCENE_ZOOM = currentZoom;

    let myUserId = '';
    const latestTs = { books: 0, private: 0, public: 0 };

    function isIndexPage() {
        const p = (window.location.pathname || '/').toLowerCase();
        return p === '/' || p.endsWith('/index.html') || p === 'index.html';
    }

    function isFirstPictureIzba() {
        if (!isIndexPage()) return false;
        const urlLoc = new URLSearchParams(window.location.search).get('loc') ||
            new URLSearchParams(window.location.search).get('location');
        const activeLoc = (typeof window.currentLoc === 'string' && window.currentLoc) ||
            urlLoc ||
            sessionStorage.getItem('GORNITSA_LAST_LOC');
        return !activeLoc || activeLoc === 'izba';
    }

    function updateRightStripVisibility() {
        const hide = isFirstPictureIzba();
        const strip = document.getElementById('gornitsaRightStrip');
        if (strip) strip.style.display = hide ? 'none' : 'flex';
        const bottomStrip = document.getElementById('gornitsaBottomRightStrip');
        if (bottomStrip) bottomStrip.style.display = hide ? 'none' : 'flex';
    }

    function injectStyles() {
        if (document.getElementById('gornitsaSceneControlsCss')) return;
        const style = document.createElement('style');
        style.id = 'gornitsaSceneControlsCss';
        style.textContent = `
            .gsc-right-strip {
                position: fixed;
                right: 0;
                top: 50%;
                transform: translateY(-50%);
                z-index: 9990;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 6px;
                padding: 8px 6px;
                background: rgba(43, 23, 8, 0.92);
                border: 2px solid #d4af37;
                border-right: none;
                border-radius: 12px 0 0 12px;
                box-shadow: -3px 4px 16px rgba(0, 0, 0, 0.6);
            }
            .gsc-bottom-strip {
                position: fixed;
                right: 62px;
                bottom: 10px;
                z-index: 9990;
                display: flex;
                flex-direction: row-reverse;
                align-items: center;
                gap: 8px;
                padding: 6px 8px;
                background: rgba(43, 23, 8, 0.92);
                border: 2px solid #d4af37;
                border-radius: 12px;
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.65);
            }
            .gsc-btn {
                width: 40px;
                height: 40px;
                border-radius: 9px;
                border: 2px solid #d4af37;
                background: #fffdf7;
                color: #000000;
                font-size: 19px;
                font-weight: bold;
                line-height: 1;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.15s ease, background 0.15s ease;
                padding: 0;
            }
            .gsc-btn:hover {
                background: #ffe599;
                transform: scale(1.08);
            }
            .gsc-btn.gsc-share-btn {
                width: 86px;
                max-width: 86px;
                height: 40px;
                padding: 0 4px;
                background: linear-gradient(180deg, #ff8c00 0%, #ea580c 100%);
                color: #ffffff;
                border: 2px solid #ffd700;
                font-family: Arial, sans-serif;
                font-size: 12px;
                font-weight: bold;
                white-space: nowrap;
                overflow: hidden;
                text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
                box-shadow: 0 3px 10px rgba(234, 88, 12, 0.5);
            }
            .gsc-btn.gsc-share-btn:hover {
                background: linear-gradient(180deg, #ffa01a 0%, #f97316 100%);
                transform: scale(1.05);
            }
            .gsc-share-toast {
                position: fixed;
                right: 62px;
                bottom: 68px;
                z-index: 10150;
                background: #2b1708;
                color: #ffd700;
                border: 2px solid #ff8c00;
                border-radius: 10px;
                padding: 10px 16px;
                font-family: 'Georgia', serif;
                font-size: 14.5px;
                font-weight: bold;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.75);
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.25s ease;
            }
            .gsc-share-toast.show {
                opacity: 1;
            }
            .gsc-share-backdrop {
                position: fixed;
                inset: 0;
                z-index: 10110;
                background: rgba(0, 0, 0, 0.65);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .gsc-share-backdrop.open {
                display: flex;
            }
            .gsc-share-modal {
                width: 100%;
                max-width: 440px;
                background: #fffdf7;
                color: #000000;
                border: 3px solid #d4af37;
                border-radius: 14px;
                padding: 16px;
                box-shadow: 0 12px 32px rgba(0, 0, 0, 0.85);
                font-family: Arial, sans-serif;
            }
            .gsc-share-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 10px;
                border-bottom: 2px solid #eab308;
                padding-bottom: 8px;
            }
            .gsc-share-title {
                font-size: 17px;
                font-weight: bold;
                color: #000000;
                margin: 0;
            }
            .gsc-share-close {
                width: 34px;
                height: 34px;
                border-radius: 8px;
                border: 2px solid #000000;
                background: #fde047;
                color: #000000;
                font-size: 18px;
                font-weight: bold;
                cursor: pointer;
            }
            .gsc-share-url {
                width: 100%;
                box-sizing: border-box;
                padding: 8px 10px;
                border: 2px solid #000000;
                border-radius: 8px;
                background: #fef9c3;
                color: #000000;
                font-size: 13px;
                font-weight: bold;
                margin-bottom: 12px;
            }
            .gsc-share-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 8px;
                margin-bottom: 10px;
            }
            .gsc-net-btn {
                padding: 10px;
                border-radius: 9px;
                border: 2px solid #000000;
                background: #fef08a;
                color: #000000;
                font-size: 14px;
                font-weight: bold;
                cursor: pointer;
                text-align: left;
            }
            .gsc-net-btn:hover {
                background: #facc15;
            }
            .gsc-share-actions {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
            }
            .gsc-action-btn {
                flex: 1;
                min-width: 130px;
                padding: 10px;
                border-radius: 9px;
                border: 2px solid #000000;
                background: #ffffff;
                color: #000000;
                font-size: 13px;
                font-weight: bold;
                cursor: pointer;
            }
            .gsc-action-btn:hover {
                background: #fde047;
            }
            .gsc-btn.gsc-exit-btn {
                background: #ffe4e1;
                border-color: #e05252;
            }
            .gsc-btn.gsc-exit-btn:hover {
                background: #ffc9c2;
            }
            .gsc-btn.gsc-settings-btn {
                background: #fef3c7;
                border-color: #f59e0b;
            }
            .gsc-btn.gsc-zoom-btn {
                width: 36px;
                height: 28px;
                font-size: 17px;
            }
            .gsc-divider {
                width: 28px;
                height: 2px;
                background: rgba(212, 175, 55, 0.55);
                margin: 1px 0;
            }
            .gsc-zoom-label {
                font-family: Arial, sans-serif;
                font-size: 11px;
                font-weight: bold;
                color: #ffe599;
                user-select: none;
                cursor: pointer;
            }
            @keyframes gscGreenBlink {
                0%, 45%, 100% {
                    background: #fffdf7;
                    border-color: #d4af37;
                    box-shadow: none;
                }
                50%, 90% {
                    background: #22c55e;
                    border-color: #14532d;
                    box-shadow: 0 0 14px #22c55e, inset 0 0 6px #bbf7d0;
                }
            }
            .gsc-btn.gsc-unread-blink {
                animation: gscGreenBlink 2s infinite !important;
            }
            .modal.active,
            .lib-catalog-window,
            .magic-book-window,
            .toc-separate-window,
            .bookmark-prompt-box,
            .online-chat-modal-box.windowed,
            .shop-window,
            .diag-modal-window,
            #gornitsaMediaWin,
            #gornitsaBgMusicBar {
                zoom: var(--gsc-win-zoom, 1);
            }
            .lib-catalog-header,
            .toc-header,
            .shop-header,
            .diag-header,
            .modal.active > h2,
            .bookmark-prompt-box > h3,
            #gornitsaMediaWin > div:first-child,
            #gornitsaBgMusicBar {
                cursor: move;
            }
            .gsc-dragging-win {
                user-select: none !important;
            }
            #gscImgZoomBar {
                position: fixed;
                z-index: 10099;
                display: none;
                align-items: center;
                gap: 4px;
                padding: 4px 6px;
                background: rgba(43, 23, 8, 0.92);
                border: 1.5px solid #d4af37;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.65);
                pointer-events: auto;
            }
            #gscImgZoomBar button {
                width: 26px;
                height: 26px;
                border-radius: 6px;
                border: 1px solid #d4af37;
                background: #fffdf7;
                color: #000000;
                font-size: 16px;
                font-weight: bold;
                line-height: 1;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 0;
            }
            #gscImgZoomBar button:hover {
                background: #ffe599;
            }
            #gscImgZoomBar .gsc-img-zoom-reset {
                width: auto;
                padding: 0 6px;
                font-family: Arial, sans-serif;
                font-size: 11px;
            }
        `;
        document.head.appendChild(style);
    }

    function showShareToast(msg) {
        let toast = document.getElementById('gscShareToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'gscShareToast';
            toast.className = 'gsc-share-toast';
            document.body.appendChild(toast);
        }
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toast._hideTimer);
        toast._hideTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    function getSharePayload() {
        const baseUrl = window.location.origin || 'https://mirasvet.com';
        let shareUrl = baseUrl;
        try {
            const refCode = window.GornitsaWallet && window.GornitsaWallet.state && window.GornitsaWallet.state.refCode;
            if (refCode) {
                shareUrl = `${baseUrl}/?ref=${encodeURIComponent(refCode)}`;
            }
        } catch (e) {}

        return {
            title: 'МИРАСВЕТ — Сказочная страна и поиск второй половинки',
            text: 'Приглашаю тебя в сказочную страну МИРАСВЕТ! Заходи по ссылке:',
            url: shareUrl
        };
    }

    async function copyTextFallback(text) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch (e) {}
        return false;
    }

    function openCustomShareMenu() {
        const data = getSharePayload();
        const encUrl = encodeURIComponent(data.url);
        const encText = encodeURIComponent(`${data.text} ${data.url}`);

        const networks = [
            { name: 'ВКонтакте', href: `https://vk.com/share.php?url=${encUrl}&title=${encodeURIComponent(data.title)}` },
            { name: 'Одноклассники', href: `https://connect.ok.ru/offer?url=${encUrl}&title=${encodeURIComponent(data.title)}` },
            { name: 'Telegram', href: `https://t.me/share/url?url=${encUrl}&text=${encodeURIComponent(data.text)}` },
            { name: 'WhatsApp', href: `https://wa.me/?text=${encText}` },
            { name: 'Viber', href: `viber://forward?text=${encText}` },
            { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}` },
            { name: 'X (Twitter)', href: `https://twitter.com/intent/tweet?url=${encUrl}&text=${encodeURIComponent(data.text)}` },
            { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}` },
            { name: 'Pinterest', href: `https://pinterest.com/pin/create/button/?url=${encUrl}&description=${encodeURIComponent(data.text)}` },
            { name: 'Instagram', copyAndOpen: 'https://www.instagram.com/' },
            { name: 'TikTok', copyAndOpen: 'https://www.tiktok.com/' }
        ];

        let backdrop = document.getElementById('gscShareBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'gscShareBackdrop';
            backdrop.className = 'gsc-share-backdrop';
            backdrop.innerHTML = `
                <div class="gsc-share-modal" role="dialog" aria-modal="true">
                    <div class="gsc-share-head">
                        <h3 class="gsc-share-title">Поделиться ссылкой МИРАСВЕТ</h3>
                        <button type="button" class="gsc-share-close" id="gscShareCloseBtn" title="Закрыть">✕</button>
                    </div>
                    <input type="text" class="gsc-share-url" id="gscShareUrlInput" readonly />
                    <div class="gsc-share-grid" id="gscShareGrid"></div>
                    <div class="gsc-share-actions">
                        <button type="button" class="gsc-action-btn" id="gscCopyLinkBtn">📋 Копировать ссылку</button>
                        <button type="button" class="gsc-action-btn" id="gscSystemShareBtn">📲 Меню устройства</button>
                    </div>
                </div>
            `;
            document.body.appendChild(backdrop);

            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) backdrop.classList.remove('open');
            });
            document.getElementById('gscShareCloseBtn').onclick = () => backdrop.classList.remove('open');
        }

        const urlInput = document.getElementById('gscShareUrlInput');
        urlInput.value = data.url;

        const grid = document.getElementById('gscShareGrid');
        grid.innerHTML = '';

        networks.forEach((net) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gsc-net-btn';
            btn.textContent = net.name;
            btn.onclick = async () => {
                if (net.copyAndOpen) {
                    const copied = await copyTextFallback(`${data.text} ${data.url}`);
                    showShareToast(
                        copied
                            ? `✔ Текст и ссылка скопированы для ${net.name}. Вставьте их в приложении.`
                            : `Открываю ${net.name}...`
                    );
                    window.open(net.copyAndOpen, '_blank', 'noopener,noreferrer');
                } else {
                    window.open(net.href, '_blank', 'noopener,noreferrer');
                }
            };
            grid.appendChild(btn);
        });

        document.getElementById('gscCopyLinkBtn').onclick = async () => {
            const ok = await copyTextFallback(data.url);
            if (ok) {
                showShareToast('✔ Ссылка скопирована! Отправьте её друзьям.');
            } else {
                window.prompt('Скопируйте ссылку, чтобы поделиться с друзьями:', data.url);
            }
        };

        document.getElementById('gscSystemShareBtn').onclick = async () => {
            if (navigator.share) {
                try {
                    await navigator.share(data);
                } catch (e) {
                    if (e && e.name !== 'AbortError') showShareToast('Системное меню недоступно в этом браузере.');
                }
            } else {
                showShareToast('Системное меню не поддерживается. Используйте кнопки соцсетей выше.');
            }
        };

        backdrop.classList.add('open');
    }

    function applyZoom() {
        window.GORNITSA_SCENE_ZOOM = currentZoom;
        document.documentElement.style.setProperty('--gsc-win-zoom', String(currentZoom));
        localStorage.setItem(STORAGE_ZOOM_KEY, String(currentZoom));
        const lbl = document.getElementById('gscZoomLabel');
        if (lbl) lbl.textContent = `${Math.round(currentZoom * 100)}%`;
    }

    function openMiniMedia(catKey) {
        if (window.GornitsaMedia && typeof window.GornitsaMedia.startBackgroundMusic === 'function') {
            window.GornitsaMedia.startBackgroundMusic(catKey);
        } else {
            alert('Модуль медиатеки (media.js) не загружен.');
        }
    }

    function seenKey(type) {
        return `gsc_seen_${myUserId || 'guest'}_${type}`;
    }

    function markSeen(type) {
        const ts = Math.max(Date.now(), latestTs[type] || 0);
        localStorage.setItem(seenKey(type), String(ts));
        const btnMap = {
            books: 'gscChatBooksBtn',
            private: 'gscChatPrivateBtn',
            public: 'gscChatPublicBtn'
        };
        const btn = document.getElementById(btnMap[type]);
        if (btn) btn.classList.remove('gsc-unread-blink');
    }

    function openChatRoom(roomType) {
        if (window.GornitsaWorldSettings && window.GornitsaWorldSettings.isInvisible()) {
            window.GornitsaWorldSettings.showInvisibleChatWarning();
            return;
        }
        markSeen(roomType);
        if (roomType === 'books') {
            if (typeof window.openBooksChatModal === 'function') {
                window.openBooksChatModal();
            } else {
                window.location.href = 'books_chat.html';
            }
            return;
        }
        if (typeof window.openOnlineChatModal === 'function') {
            window.openOnlineChatModal(roomType);
        } else {
            window.location.href = 'chat_7ia_mir.html';
        }
    }

    function buildBottomRightStrip() {
        if (document.getElementById('gornitsaBottomRightStrip')) return;

        const bottomStrip = document.createElement('div');
        bottomStrip.id = 'gornitsaBottomRightStrip';
        bottomStrip.className = 'gsc-bottom-strip';
        bottomStrip.innerHTML = `
            <button type="button" class="gsc-btn gsc-share-btn" id="gscShareBtn" title="Поделиться ссылкой на сайт с друзьями">Поделиться</button>
        `;
        document.body.appendChild(bottomStrip);

        document.getElementById('gscShareBtn').onclick = openCustomShareMenu;
    }

    function buildRightStrip() {
        if (document.getElementById('gornitsaRightStrip')) return;

        const strip = document.createElement('div');
        strip.id = 'gornitsaRightStrip';
        strip.className = 'gsc-right-strip';
        strip.innerHTML = `
            <button type="button" class="gsc-btn gsc-exit-btn" id="gscExitSiteBtn" title="Выйти из сайта">🚪</button>
            <div class="gsc-divider"></div>
            <button type="button" class="gsc-btn" id="gscMusicBtn" title="Музыка / Граммофон">🎼</button>
            <button type="button" class="gsc-btn" id="gscSongsBtn" title="Песни / Кот Баюн">🎤</button>
            <button type="button" class="gsc-btn" id="gscClipsBtn" title="Клипы / Волшебное зеркало">🎞️</button>
            <div class="gsc-divider"></div>
            <button type="button" class="gsc-btn" id="gscChatBooksBtn" title="Чат Читальни: Обсуждение книг">📚</button>
            <button type="button" class="gsc-btn" id="gscChatPrivateBtn" title="Личный чат (от ИД, Верховного, Полиции)">✉️</button>
            <button type="button" class="gsc-btn" id="gscChatPublicBtn" title="Общий чат">💬</button>
            <div class="gsc-divider"></div>
            <button type="button" class="gsc-btn gsc-zoom-btn" id="gscZoomInBtn" title="Увеличить картинки и окна сайта">+</button>
            <span class="gsc-zoom-label" id="gscZoomLabel" title="Сбросить масштаб до 100%">${Math.round(currentZoom * 100)}%</span>
            <button type="button" class="gsc-btn gsc-zoom-btn" id="gscZoomOutBtn" title="Уменьшить картинки и окна сайта">−</button>
            <div class="gsc-divider"></div>
            <button type="button" class="gsc-btn gsc-settings-btn" id="gscSettingsBtn" title="Настройки (почта, пароль, режим невидимки)">⚙️</button>
        `;
        document.body.appendChild(strip);

        document.getElementById('gscExitSiteBtn').onclick = () => {
            if (window.GornitsaWorldSettings && typeof window.GornitsaWorldSettings.openExitModal === 'function') {
                window.GornitsaWorldSettings.openExitModal();
            }
        };

        document.getElementById('gscSettingsBtn').onclick = () => {
            if (window.GornitsaWorldSettings && typeof window.GornitsaWorldSettings.openSettingsModal === 'function') {
                window.GornitsaWorldSettings.openSettingsModal();
            }
        };

        document.getElementById('gscMusicBtn').onclick = () => openMiniMedia('gramophone');
        document.getElementById('gscSongsBtn').onclick = () => openMiniMedia('bayun');
        document.getElementById('gscClipsBtn').onclick = () => openMiniMedia('mirror');

        document.getElementById('gscChatBooksBtn').onclick = () => openChatRoom('books');
        document.getElementById('gscChatPrivateBtn').onclick = () => openChatRoom('private');
        document.getElementById('gscChatPublicBtn').onclick = () => openChatRoom('public');

        document.getElementById('gscZoomInBtn').onclick = () => {
            currentZoom = Math.min(MAX_ZOOM, +(currentZoom + STEP_ZOOM).toFixed(2));
            applyZoom();
        };
        document.getElementById('gscZoomOutBtn').onclick = () => {
            currentZoom = Math.max(MIN_ZOOM, +(currentZoom - STEP_ZOOM).toFixed(2));
            applyZoom();
        };
        document.getElementById('gscZoomLabel').onclick = () => {
            currentZoom = 1;
            applyZoom();
        };

        buildBottomRightStrip();
        updateRightStripVisibility();
    }

    async function pollChatUnread() {
        if (window.GornitsaWorldSettings && window.GornitsaWorldSettings.isInvisible()) {
            ['gscChatBooksBtn', 'gscChatPrivateBtn', 'gscChatPublicBtn'].forEach(id => {
                const btn = document.getElementById(id);
                if (btn) btn.classList.remove('gsc-unread-blink');
            });
            return;
        }
        const chatOv = document.getElementById('onlineChatModalOverlay');
        const booksOv = document.getElementById('booksChatModalOverlay');
        if ((chatOv && chatOv.classList.contains('active')) || (booksOv && booksOv.classList.contains('active'))) return;
        try {
            const res = await fetch('/api/chat?limit=60', { cache: 'no-store', credentials: 'same-origin' });
            if (!res.ok) return;
            const data = await res.json();
            const list = Array.isArray(data.messages) ? data.messages : [];
            let maxBooks = 0, maxPrivate = 0, maxPublic = 0;

            for (const m of list) {
                const sender = String(m.sender_id || '');
                if (myUserId && sender === myUserId) continue;
                const ts = Number(m.created_at || 0) * 1000;
                const ch = m.channel || '';
                const tgt = String(m.target_id || '');
                if (ch === 'books' || tgt === 'BOOKS') {
                    if (ts > maxBooks) maxBooks = ts;
                } else if (ch === 'public' || tgt === 'ALL') {
                    if (ts > maxPublic) maxPublic = ts;
                } else {
                    if (ts > maxPrivate) maxPrivate = ts;
                }
            }

            latestTs.books = maxBooks;
            latestTs.private = maxPrivate;
            latestTs.public = maxPublic;

            const updateBlink = (type, btnId, maxTs) => {
                const btn = document.getElementById(btnId);
                if (!btn) return;
                const seen = Number(localStorage.getItem(seenKey(type)) || 0);
                btn.classList.toggle('gsc-unread-blink', maxTs > seen);
            };

            updateBlink('books', 'gscChatBooksBtn', maxBooks);
            updateBlink('private', 'gscChatPrivateBtn', maxPrivate);
            updateBlink('public', 'gscChatPublicBtn', maxPublic);
        } catch (e) {}
    }

    const DRAGGABLE_WINDOWS = [
        '.modal.active',
        '.lib-catalog-window',
        '.magic-book-window',
        '.toc-separate-window',
        '.bookmark-prompt-box',
        '.shop-window',
        '.diag-modal-window',
        '#gornitsaMediaWin',
        '#gornitsaBgMusicBar'
    ].join(', ');

    const INTERACTIVE_SELECTOR = 'button, input, textarea, select, option, a, label, audio, video, iframe, [contenteditable]';

    function initUniversalWindowDragging() {
        let dragState = null;

        document.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            if (e.target.closest(INTERACTIVE_SELECTOR)) return;

            const win = e.target.closest(DRAGGABLE_WINDOWS);
            if (!win) return;

            if (document.fullscreenElement) return;
            const rect = win.getBoundingClientRect();
            const isFullScreen = rect.width >= window.innerWidth - 16 && rect.height >= window.innerHeight - 16;
            if (isFullScreen) return;

            const isBgBar = win.id === 'gornitsaBgMusicBar';
            const inHeader = Boolean(e.target.closest(
                '.lib-catalog-header, .toc-header, .shop-header, .diag-header, h2, h3'
            )) || (e.clientY - rect.top <= 64);

            if (!isBgBar && !inHeader) return;

            const zoomVal = parseFloat(getComputedStyle(win).zoom) || 1;

            win.style.position = 'fixed';
            win.style.margin = '0';
            win.style.transform = 'none';
            win.style.right = 'auto';
            win.style.bottom = 'auto';
            win.style.left = (rect.left / zoomVal) + 'px';
            win.style.top = (rect.top / zoomVal) + 'px';

            win.classList.add('gsc-dragging-win');

            dragState = {
                win,
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                origLeft: rect.left,
                origTop: rect.top,
                width: rect.width,
                height: rect.height,
                zoomVal
            };

            e.preventDefault();
        }, true);

        document.addEventListener('pointermove', (e) => {
            if (!dragState || e.pointerId !== dragState.pointerId) return;
            const dx = e.clientX - dragState.startX;
            const dy = e.clientY - dragState.startY;

            const minLeft = -dragState.width + 80;
            const maxLeft = window.innerWidth - 80;
            const minTop = 0;
            const maxTop = window.innerHeight - 48;

            const nextLeft = Math.min(Math.max(dragState.origLeft + dx, minLeft), maxLeft);
            const nextTop = Math.min(Math.max(dragState.origTop + dy, minTop), maxTop);

            dragState.win.style.left = (nextLeft / dragState.zoomVal) + 'px';
            dragState.win.style.top = (nextTop / dragState.zoomVal) + 'px';
        });

        const endDrag = (e) => {
            if (!dragState) return;
            if (e && typeof e.pointerId === 'number' && e.pointerId !== dragState.pointerId) return;
            dragState.win.classList.remove('gsc-dragging-win');
            dragState = null;
        };

        document.addEventListener('pointerup', endDrag);
        document.addEventListener('pointercancel', endDrag);
        window.addEventListener('blur', endDrag);
    }

    function initInlineImageZoom() {
        let bar = document.getElementById('gscImgZoomBar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'gscImgZoomBar';
            bar.innerHTML = `
                <button type="button" id="gscImgPlusBtn" title="Увеличить картинку">+</button>
                <button type="button" id="gscImgResetBtn" class="gsc-img-zoom-reset" title="Вернуть исходный размер">100%</button>
                <button type="button" id="gscImgMinusBtn" title="Уменьшить картинку">−</button>
            `;
            document.body.appendChild(bar);
        }

        let activeImg = null;
        let hideTimer = null;

        function positionBar(img) {
            if (!img || !document.body.contains(img)) {
                bar.style.display = 'none';
                return;
            }
            const rect = img.getBoundingClientRect();
            if (rect.width < 40 || rect.height < 40) {
                bar.style.display = 'none';
                return;
            }
            const scale = parseFloat(img.dataset.gscScale || '1');
            const resetBtn = document.getElementById('gscImgResetBtn');
            if (resetBtn) resetBtn.textContent = `${Math.round(scale * 100)}%`;

            bar.style.display = 'flex';
            const bw = bar.offsetWidth || 105;
            const left = Math.min(window.innerWidth - bw - 6, Math.max(6, rect.right - bw - 6));
            const top = Math.min(window.innerHeight - 40, Math.max(6, rect.top + 6));
            bar.style.left = left + 'px';
            bar.style.top = top + 'px';
        }

        function applyImgScale(img, newScale) {
            if (!img) return;
            const clamped = Math.min(2.5, Math.max(0.3, +newScale.toFixed(2)));
            if (!img.dataset.gscBaseWidth) {
                const rect = img.getBoundingClientRect();
                const baseW = rect.width || img.naturalWidth || 200;
                img.dataset.gscBaseWidth = String(baseW);
                img.dataset.gscOrigMaxWidth = img.style.maxWidth || '';
                img.dataset.gscOrigWidth = img.style.width || '';
                img.dataset.gscOrigHeight = img.style.height || '';
            }
            img.dataset.gscScale = String(clamped);
            if (clamped === 1) {
                img.style.width = img.dataset.gscOrigWidth;
                img.style.height = img.dataset.gscOrigHeight;
                img.style.maxWidth = img.dataset.gscOrigMaxWidth;
            } else {
                const baseW = parseFloat(img.dataset.gscBaseWidth) || 200;
                img.style.maxWidth = 'none';
                img.style.width = Math.round(baseW * clamped) + 'px';
                img.style.height = 'auto';
            }
            positionBar(img);
        }

        document.getElementById('gscImgPlusBtn').onclick = (e) => {
            e.stopPropagation();
            if (!activeImg) return;
            const cur = parseFloat(activeImg.dataset.gscScale || '1');
            applyImgScale(activeImg, cur + 0.15);
        };

        document.getElementById('gscImgMinusBtn').onclick = (e) => {
            e.stopPropagation();
            if (!activeImg) return;
            const cur = parseFloat(activeImg.dataset.gscScale || '1');
            applyImgScale(activeImg, cur - 0.15);
        };

        document.getElementById('gscImgResetBtn').onclick = (e) => {
            e.stopPropagation();
            if (!activeImg) return;
            applyImgScale(activeImg, 1);
        };

        bar.addEventListener('mouseenter', () => {
            if (hideTimer) clearTimeout(hideTimer);
        });

        bar.addEventListener('mouseleave', () => {
            hideTimer = setTimeout(() => {
                bar.style.display = 'none';
                activeImg = null;
            }, 250);
        });

        document.addEventListener('mouseover', (e) => {
            const img = e.target && e.target.tagName === 'IMG' ? e.target : null;
            if (!img) return;
            if (img.closest('#gornitsaRightStrip') || img.closest('#gornitsaBottomRightStrip')) return;
            const rect = img.getBoundingClientRect();
            if (rect.width < 60 || rect.height < 60) return;

            if (hideTimer) clearTimeout(hideTimer);
            activeImg = img;
            positionBar(img);
        });

        document.addEventListener('mouseout', (e) => {
            if (!activeImg || e.target !== activeImg) return;
            const rel = e.relatedTarget;
            if (rel && (bar.contains(rel) || rel === bar)) return;
            hideTimer = setTimeout(() => {
                bar.style.display = 'none';
                activeImg = null;
            }, 250);
        });

        window.addEventListener('scroll', () => {
            if (activeImg && bar.style.display === 'flex') positionBar(activeImg);
        }, true);
    }

    // Вспомогательная функция для добавления новых кнопок в нижнюю панель (будут расти справа налево)
    window.GornitsaSceneControls = {
        addBottomButton: function ({ id, html, title, className, onClick }) {
            const bottomStrip = document.getElementById('gornitsaBottomRightStrip');
            if (!bottomStrip) return null;
            if (id && document.getElementById(id)) return document.getElementById(id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gsc-btn' + (className ? ' ' + className : '');
            if (id) btn.id = id;
            if (title) btn.title = title;
            btn.innerHTML = html || '';
            if (typeof onClick === 'function') btn.onclick = onClick;
            bottomStrip.appendChild(btn);
            return btn;
        }
    };

    async function initRightStrip() {
        injectStyles();
        initInlineImageZoom();

        const isEmbedded = (window.self !== window.top);
        const isAdminPage = /admin\.html/i.test(window.location.pathname || '');
        if (isEmbedded || isAdminPage) {
            return;
        }

        buildRightStrip();
        applyZoom();
        initUniversalWindowDragging();

        if (isIndexPage()) {
            setInterval(updateRightStripVisibility, 300);
        }

        if (window.GornitsaAuth && window.GornitsaAuth.ready) {
            try {
                const u = await window.GornitsaAuth.ready;
                if (u && u.id) myUserId = String(u.id);
            } catch (e) {}
        }
        if (!myUserId) {
            myUserId = localStorage.getItem('GORNITSA_USER_ID') || '';
        }

        pollChatUnread();
        setInterval(pollChatUnread, 4000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initRightStrip);
    } else {
        initRightStrip();
    }
})();