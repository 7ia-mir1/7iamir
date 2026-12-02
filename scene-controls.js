/* === АВТОНОМНЫЙ МОДУЛЬ: ПРАВАЯ ПОЛОСКА (МЕДИА + ЧАТЫ С МОРГАНИЕМ + МАСШТАБ КАРТИНОК) === */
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
                gap: 7px;
                padding: 10px 6px;
                background: rgba(43, 23, 8, 0.92);
                border: 2px solid #d4af37;
                border-right: none;
                border-radius: 12px 0 0 12px;
                box-shadow: -3px 4px 16px rgba(0, 0, 0, 0.6);
            }
            .gsc-btn {
                width: 42px;
                height: 42px;
                border-radius: 9px;
                border: 2px solid #d4af37;
                background: #fffdf7;
                color: #000000;
                font-size: 20px;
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
            .gsc-btn.gsc-zoom-btn {
                width: 36px;
                height: 30px;
                font-size: 18px;
            }
            .gsc-divider {
                width: 28px;
                height: 2px;
                background: rgba(212, 175, 55, 0.55);
                margin: 2px 0;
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
            /* Масштабирование всех окон сайта через ползунок + / - на правой полоске */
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
        `;
        document.head.appendChild(style);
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

    function buildRightStrip() {
        if (document.getElementById('gornitsaRightStrip')) return;

        const strip = document.createElement('div');
        strip.id = 'gornitsaRightStrip';
        strip.className = 'gsc-right-strip';
        strip.innerHTML = `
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
        `;
        document.body.appendChild(strip);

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
    }

    async function pollChatUnread() {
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

    document.addEventListener('DOMContentLoaded', async () => {
        injectStyles();
        buildRightStrip();
        applyZoom();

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
    });
})();
