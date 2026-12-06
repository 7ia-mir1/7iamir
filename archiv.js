/* === АВТОНОМНЫЙ МОДУЛЬ АРХИВА ДИАГНОСТИК (СУНДУК НА ОЗЕРЕ) === */
(function () {
    function getCurrentUserId() {
        return localStorage.getItem('user_id')
            || localStorage.getItem('userId')
            || localStorage.getItem('user_email')
            || 'guest';
    }

    function ensureArchiveModal() {
        let overlay = document.getElementById('diagModalOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'diagModalOverlay';
            overlay.className = 'diag-modal-overlay';
            overlay.innerHTML = `
                <div class="diag-modal-window">
                    <div class="diag-header">
                        <h3 id="diagModalTitle">Сундук — Архив диагностик</h3>
                        <button class="diag-close-btn" id="diagCloseBtn">← Вернуться</button>
                    </div>
                    <div class="diag-body" id="diagModalBody"></div>
                </div>
            `;
            document.body.appendChild(overlay);
            document.getElementById('diagCloseBtn').onclick = () => overlay.classList.remove('open');
        }
        return overlay;
    }

    window.openDiagnostikaSunduk = async function () {
        let priceArchiv = 1;
        try {
            const cfgRes = await fetch('/api/diagnostika/config');
            const cfgData = await cfgRes.json();
            if (cfgData.ok && cfgData.config?.prices?.archiv !== undefined) {
                priceArchiv = Number(cfgData.config.prices.archiv);
            } else if (window.DIAGNOSTIKA_DEFAULT_DATA?.prices?.archiv !== undefined) {
                priceArchiv = Number(window.DIAGNOSTIKA_DEFAULT_DATA.prices.archiv);
            }
        } catch (e) { /* используем цену по умолчанию */ }

        if (priceArchiv > 0 && window.GornitsaWallet && typeof window.GornitsaWallet.payCash === 'function') {
    const res = window.GornitsaWallet.payCash(priceArchiv, 'sunduk_archive', 'Открытие Сундука (Архив диагностик)');
    if (!res.ok) {
        alert(res.msg || `Недостаточно монет для открытия Сундука! Требуется ${priceArchiv} монет.`);
        return;
    }
}

        const overlay = ensureArchiveModal();
        document.getElementById('diagModalTitle').textContent = 'Сундук — Архив ваших диагностик';
        const body = document.getElementById('diagModalBody');
        body.innerHTML = '<p>Загрузка архива...</p>';
        overlay.classList.add('open');

        try {
            const res = await fetch(`/api/diagnostika/archive?user_id=${encodeURIComponent(getCurrentUserId())}`);
            const data = await res.json();
            const items = data.items || [];

            if (items.length === 0) {
                body.innerHTML = '<div class="diag-step-box">Архив пока пуст. Проведите первую диагностику у Лесовичка!</div>';
                return;
            }

            const renderList = () => {
                body.innerHTML = items.map((item, idx) => `
                    <div class="diag-archive-item">
                        <div>
                            <b>${item.created_at}</b> • ${item.viewer_role}<br>
                            <span>${item.person1_label}</span><br>
                            <span>${item.person2_label}</span>
                        </div>
                        <button type="button" class="diag-btn" data-open-arch="${idx}">Открыть отчёт</button>
                    </div>
                `).join('');

                body.querySelectorAll('[data-open-arch]').forEach(btn => {
                    btn.onclick = () => {
                        const it = items[Number(btn.dataset.openArch)];
                        body.innerHTML = `
                            <div style="margin-bottom:12px;">
                                <button type="button" class="diag-btn secondary" id="archBackBtn">← Вернуться к списку архива</button>
                            </div>
                            ${it.report_html}
                        `;
                        document.getElementById('archBackBtn').onclick = renderList;
                    };
                });
            };

            renderList();
        } catch (e) {
            body.innerHTML = '<div class="diag-step-box">Ошибка загрузки архива. Проверьте соединение с сервером.</div>';
        }
    };
})();