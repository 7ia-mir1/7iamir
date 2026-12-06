/* === УПРАВЛЕНИЕ ОКНАМИ ЧАТОВ И ВОССТАНОВЛЕНИЕ СОСТОЯНИЯ (index-chat-windows.js) === */
function setOnlineChatWindowed(windowed) {
    const box = document.querySelector('.online-chat-modal-box');
    const toggleBtn = document.getElementById('onlineChatToggleBtn');
    const moveBtn = document.getElementById('onlineChatMoveBtn');
    if (!box || !toggleBtn || !moveBtn) return;

    box.style.left = '';
    box.style.top = '';
    box.style.width = '';
    box.style.height = '';
    box.classList.toggle('windowed', windowed);
    if (document.getElementById('onlineChatModalOverlay').classList.contains('active')) {
        sessionStorage.setItem('GORNITSA_CHAT_WINDOWED', String(windowed));
    }

    const icon = toggleBtn.querySelector('.online-chat-control-icon');
    const tooltip = toggleBtn.querySelector('.online-chat-control-tooltip');
    const label = windowed ? 'Развернуть' : 'Сжать';
    if (icon) icon.textContent = windowed ? '⤢' : '⤡';
    if (tooltip) tooltip.textContent = label;
    toggleBtn.setAttribute('aria-label', label);

    const moveTooltip = moveBtn.querySelector('.online-chat-control-tooltip');
    const moveLabel = windowed ? 'Перемещать' : 'Перемещать (сначала нажмите Сжать)';
    if (moveTooltip) moveTooltip.textContent = moveLabel;
    moveBtn.setAttribute('aria-label', moveLabel);
    moveBtn.setAttribute('aria-disabled', String(!windowed));

    if (windowed) {
        const rect = box.getBoundingClientRect();
        box.style.left = `${Math.min(76, Math.max(0, window.innerWidth - rect.width))}px`;
        box.style.top = `${Math.min(76, Math.max(0, window.innerHeight - rect.height))}px`;
    }
}

function openOnlineChatModal(targetRoom) {
    const ov = document.getElementById('onlineChatModalOverlay');
    const ifr = document.getElementById('onlineChatIframe');
    sessionStorage.setItem('GORNITSA_LAST_LOC', currentLoc);
    setOnlineChatWindowed(false);
    if (ifr && (!ifr.getAttribute('src') || ifr.getAttribute('src') === '')) {
        ifr.setAttribute('src', 'chat_7ia_mir.html');
    }
    if (ov) {
        ov.classList.add('active');
        sessionStorage.setItem('GORNITSA_CHAT_OPEN', '1');
        sessionStorage.setItem('GORNITSA_CHAT_WINDOWED', 'false');
    }
    if (targetRoom && ifr) {
        const sendRoom = () => {
            try {
                ifr.contentWindow.postMessage({ type: 'OPEN_CHAT_ROOM', room: targetRoom }, window.location.origin);
            } catch (e) {}
        };
        sendRoom();
        setTimeout(sendRoom, 350);
    }
}

function closeOnlineChatModal() {
    const ov = document.getElementById('onlineChatModalOverlay');
    setOnlineChatWindowed(false);
    if (ov) {
        ov.classList.remove('active');
        sessionStorage.removeItem('GORNITSA_CHAT_OPEN');
        sessionStorage.removeItem('GORNITSA_CHAT_WINDOWED');
    }
}

(function setupOnlineChatWindowControls() {
    const box = document.querySelector('.online-chat-modal-box');
    const moveBtn = document.getElementById('onlineChatMoveBtn');
    const toggleBtn = document.getElementById('onlineChatToggleBtn');
    const iframe = document.getElementById('onlineChatIframe');
    if (!box || !moveBtn || !toggleBtn || !iframe) return;

    let interaction = null;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

    function beginInteraction(event, nextInteraction) {
        if (event.button !== 0 || interaction) return;
        interaction = nextInteraction;
        interaction.pointerId = event.pointerId;
        iframe.style.pointerEvents = 'none';
        box.classList.toggle('is-moving', nextInteraction.type === 'move');
        box.classList.toggle('is-resizing', nextInteraction.type === 'resize');
        if (event.currentTarget.setPointerCapture) {
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
    }

    function beginMove(event) {
        if (!box.classList.contains('windowed')) return;
        const rect = box.getBoundingClientRect();
        beginInteraction(event, {
            type: 'move',
            offsetX: event.clientX - rect.left,
            offsetY: event.clientY - rect.top
        });
    }

    function beginResize(event) {
        if (!box.classList.contains('windowed')) return;
        const rect = box.getBoundingClientRect();
        beginInteraction(event, {
            type: 'resize',
            edge: event.currentTarget.dataset.edge,
            startX: event.clientX,
            startY: event.clientY,
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom
        });
    }

    function continueInteraction(event) {
        if (!interaction || event.pointerId !== interaction.pointerId) return;
        if (interaction.type === 'move') {
            const rect = box.getBoundingClientRect();
            const left = clamp(event.clientX - interaction.offsetX, 0, window.innerWidth - rect.width);
            const top = clamp(event.clientY - interaction.offsetY, 0, window.innerHeight - rect.height);
            box.style.left = `${left}px`;
            box.style.top = `${top}px`;
            return;
        }

        const minWidth = Math.min(540, window.innerWidth);
        const minHeight = Math.min(380, window.innerHeight);
        const dx = event.clientX - interaction.startX;
        const dy = event.clientY - interaction.startY;
        let { left, top, right, bottom } = interaction;
        if (interaction.edge.includes('e')) right = clamp(interaction.right + dx, left + minWidth, window.innerWidth);
        if (interaction.edge.includes('w')) left = clamp(interaction.left + dx, 0, right - minWidth);
        if (interaction.edge.includes('s')) bottom = clamp(interaction.bottom + dy, top + minHeight, window.innerHeight);
        if (interaction.edge.includes('n')) top = clamp(interaction.top + dy, 0, bottom - minHeight);

        box.style.left = `${left}px`;
        box.style.top = `${top}px`;
        box.style.width = `${right - left}px`;
        box.style.height = `${bottom - top}px`;
    }

    function endInteraction(event) {
        if (!interaction || (event && typeof event.pointerId === 'number' && event.pointerId !== interaction.pointerId)) return;
        interaction = null;
        iframe.style.pointerEvents = '';
        box.classList.remove('is-moving', 'is-resizing');
    }

    moveBtn.addEventListener('pointerdown', beginMove);
    box.querySelectorAll('.online-chat-resize-handle').forEach((handle) => {
        handle.addEventListener('pointerdown', beginResize);
    });
    document.addEventListener('pointermove', continueInteraction);
    document.addEventListener('pointerup', endInteraction);
    document.addEventListener('pointercancel', endInteraction);
    window.addEventListener('blur', endInteraction);

    toggleBtn.addEventListener('click', () => {
        setOnlineChatWindowed(!box.classList.contains('windowed'));
    });

    window.addEventListener('resize', () => {
        if (!box.classList.contains('windowed')) return;
        const rect = box.getBoundingClientRect();
        box.style.left = `${clamp(rect.left, 0, window.innerWidth - rect.width)}px`;
        box.style.top = `${clamp(rect.top, 0, window.innerHeight - rect.height)}px`;
    });
})();

setOnlineChatWindowed(false);
const chatNavigation = performance.getEntriesByType('navigation')[0];
if (chatNavigation && chatNavigation.type === 'reload' && sessionStorage.getItem('GORNITSA_CHAT_OPEN') === '1') {
    const windowed = sessionStorage.getItem('GORNITSA_CHAT_WINDOWED') === 'true';
    openOnlineChatModal();
    if (windowed) setOnlineChatWindowed(true);
}
window.addEventListener('pageshow', () => {
    if (chatNavigation && chatNavigation.type === 'reload') {
        if (sessionStorage.getItem('GORNITSA_PURSE_OPEN') === '1' && window.GornitsaWallet) {
            window.GornitsaWallet.openTablePurseModal();
        }
        const mediaRaw = sessionStorage.getItem('GORNITSA_MEDIA_WINDOW');
        if (mediaRaw && window.GornitsaMedia) {
            try {
                const mediaState = JSON.parse(mediaRaw);
                if (typeof mediaState.category === 'string' && Number.isInteger(mediaState.index)) {
                    window.GornitsaMedia.openPlayerModal(mediaState.category, mediaState.index);
                }
            } catch (error) {
                console.error('Не удалось восстановить медиаплеер:', error);
            }
        }
        const modalRaw = sessionStorage.getItem('GORNITSA_INDEX_MODAL');
        if (modalRaw) {
            try {
                const modalState = JSON.parse(modalRaw);
                if (modalState.type === 'info') {
                    showModal(modalState.title, modalState.text);
                } else if (modalState.type === 'choice') {
                    const choices = {
                        'choice.title.07': ['izba', 'izba_chess'],
                        'choice.title.12': ['ploshad', 'pl_telega'],
                        'choice.title.19': ['ozero', 'oz_telega'],
                        'choice.title.21': ['yaga', 'yaga_telega_zone']
                    };
                    const choice = choices[modalState.title];
                    const zone = choice && defaultZoneCoords[choice[0]].find(item => item.id === choice[1]);
                    if (zone) zone.action();
                }
            } catch (error) {
                console.error('Не удалось восстановить окно сцены:', error);
            }
        }
        const bookPage = Number(sessionStorage.getItem('GORNITSA_BOOK_PAGE'));
        if (bookPage > 0) {
            const tocOpen = sessionStorage.getItem('GORNITSA_BOOK_TOC') === '1';
            const promptRaw = sessionStorage.getItem('GORNITSA_BOOK_PROMPT');
            openMagicBook().then(async () => {
                renderBookPage(bookPage);
                if (tocOpen) await openSeparateTOC();
                if (promptRaw) {
                    const prompt = JSON.parse(promptRaw);
                    askRememberPage(prompt.page, prompt.title);
                }
            }).catch(error => console.error('Не удалось восстановить книгу:', error));
        }
    }
});

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const ov = document.getElementById('onlineChatModalOverlay');
        if (ov && ov.classList.contains('active')) {
            closeOnlineChatModal();
        }
    }
});

function setBooksChatWindowed(windowed) {
    const box = document.getElementById('booksChatModalBox');
    const toggleBtn = document.getElementById('booksChatToggleBtn');
    const moveBtn = document.getElementById('booksChatMoveBtn');
    if (!box || !toggleBtn || !moveBtn) return;

    box.style.left = '';
    box.style.top = '';
    box.style.width = '';
    box.style.height = '';
    box.classList.toggle('windowed', windowed);

    const icon = toggleBtn.querySelector('.online-chat-control-icon');
    const tooltip = toggleBtn.querySelector('.online-chat-control-tooltip');
    const label = windowed ? 'Развернуть' : 'Сжать';
    if (icon) icon.textContent = windowed ? '⤢' : '⤡';
    if (tooltip) tooltip.textContent = label;
    toggleBtn.setAttribute('aria-label', label);

    const moveTooltip = moveBtn.querySelector('.online-chat-control-tooltip');
    const moveLabel = windowed ? 'Перемещать' : 'Перемещать (сначала нажмите Сжать)';
    if (moveTooltip) moveTooltip.textContent = moveLabel;
    moveBtn.setAttribute('aria-label', moveLabel);
    moveBtn.setAttribute('aria-disabled', String(!windowed));

    if (windowed) {
        const targetW = Math.min(860, Math.round(window.innerWidth * 0.95));
        const targetH = Math.min(760, Math.round(window.innerHeight * 0.90));
        box.style.width = `${targetW}px`;
        box.style.height = `${targetH}px`;
        box.style.left = `${Math.max(0, Math.round((window.innerWidth - targetW) / 2))}px`;
        box.style.top = `${Math.max(0, Math.round((window.innerHeight - targetH) / 2))}px`;
    }
}

function openBooksChatModal() {
    const ov = document.getElementById('booksChatModalOverlay');
    const ifr = document.getElementById('booksChatIframe');
    sessionStorage.setItem('GORNITSA_LAST_LOC', currentLoc);
    if (ifr && (!ifr.getAttribute('src') || ifr.getAttribute('src') === '')) {
        ifr.setAttribute('src', 'books_chat.html');
    }
    if (ov) ov.classList.add('active');
    setBooksChatWindowed(true);
}

function closeBooksChatModal() {
    const ov = document.getElementById('booksChatModalOverlay');
    setBooksChatWindowed(false);
    if (ov) ov.classList.remove('active');
}

(function setupBooksChatControls() {
    const box = document.getElementById('booksChatModalBox');
    const moveBtn = document.getElementById('booksChatMoveBtn');
    const toggleBtn = document.getElementById('booksChatToggleBtn');
    const iframe = document.getElementById('booksChatIframe');
    if (!box || !moveBtn || !toggleBtn || !iframe) return;

    let interaction = null;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));

    function beginInteraction(event, nextInteraction) {
        if (event.button !== 0 || interaction) return;
        interaction = nextInteraction;
        interaction.pointerId = event.pointerId;
        iframe.style.pointerEvents = 'none';
        box.classList.toggle('is-moving', nextInteraction.type === 'move');
        box.classList.toggle('is-resizing', nextInteraction.type === 'resize');
        if (event.currentTarget.setPointerCapture) {
            event.currentTarget.setPointerCapture(event.pointerId);
        }
        event.preventDefault();
    }

    moveBtn.addEventListener('pointerdown', (event) => {
        if (!box.classList.contains('windowed')) return;
        const rect = box.getBoundingClientRect();
        beginInteraction(event, {
            type: 'move',
            offsetX: event.clientX - rect.left,
            offsetY: event.clientY - rect.top
        });
    });

    box.querySelectorAll('.online-chat-resize-handle').forEach((handle) => {
        handle.addEventListener('pointerdown', (event) => {
            if (!box.classList.contains('windowed')) return;
            const rect = box.getBoundingClientRect();
            beginInteraction(event, {
                type: 'resize',
                edge: event.currentTarget.dataset.edge,
                startX: event.clientX,
                startY: event.clientY,
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom
            });
        });
    });

    document.addEventListener('pointermove', (event) => {
        if (!interaction || event.pointerId !== interaction.pointerId) return;
        if (interaction.type === 'move') {
            const rect = box.getBoundingClientRect();
            box.style.left = `${clamp(event.clientX - interaction.offsetX, 0, window.innerWidth - rect.width)}px`;
            box.style.top = `${clamp(event.clientY - interaction.offsetY, 0, window.innerHeight - rect.height)}px`;
            return;
        }
        const minWidth = Math.min(480, window.innerWidth);
        const minHeight = Math.min(340, window.innerHeight);
        const dx = event.clientX - interaction.startX;
        const dy = event.clientY - interaction.startY;
        let { left, top, right, bottom } = interaction;
        if (interaction.edge.includes('e')) right = clamp(interaction.right + dx, left + minWidth, window.innerWidth);
        if (interaction.edge.includes('w')) left = clamp(interaction.left + dx, 0, right - minWidth);
        if (interaction.edge.includes('s')) bottom = clamp(interaction.bottom + dy, top + minHeight, window.innerHeight);
        if (interaction.edge.includes('n')) top = clamp(interaction.top + dy, 0, bottom - minHeight);
        box.style.left = `${left}px`;
        box.style.top = `${top}px`;
        box.style.width = `${right - left}px`;
        box.style.height = `${bottom - top}px`;
    });

    const endInteraction = (event) => {
        if (!interaction || (event && typeof event.pointerId === 'number' && event.pointerId !== interaction.pointerId)) return;
        interaction = null;
        iframe.style.pointerEvents = '';
        box.classList.remove('is-moving', 'is-resizing');
    };
    document.addEventListener('pointerup', endInteraction);
    document.addEventListener('pointercancel', endInteraction);
    window.addEventListener('blur', endInteraction);

    toggleBtn.addEventListener('click', () => {
        setBooksChatWindowed(!box.classList.contains('windowed'));
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const ov = document.getElementById('booksChatModalOverlay');
            if (ov && ov.classList.contains('active')) closeBooksChatModal();
        }
    });
})();
