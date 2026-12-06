/* === МОДУЛЬ ПОДАРКОВ В ГОРНИЦЕ (ПОДАРОК №1: ПОЛОВИНКА + ДИАГНОСТИКА, ПОДАРОК №2: МОНЕТЫ) === */
(function () {
    let gift1Viewed = false;
    let gift2Viewed = false;
    let blockOverlayEl = null;

    function getUserClaimSuffix() {
        return localStorage.getItem('GORNITSA_USER_ID') || sessionStorage.getItem('7ia_my_id') || 'guest';
    }

    function isBonusAlreadyCompleted() {
        const uid = getUserClaimSuffix();
        return localStorage.getItem(`GORNITSA_GIFTS_COMPLETED_${uid}`) === '1';
    }

    function markBonusCompleted() {
        const uid = getUserClaimSuffix();
        localStorage.setItem(`GORNITSA_GIFTS_COMPLETED_${uid}`, '1');
        try {
            sessionStorage.removeItem('GORNITSA_FIRST_VISIT_BONUS');
            localStorage.removeItem('GORNITSA_FIRST_VISIT_BONUS');
            const url = new URL(window.location.href);
            if (url.searchParams.has('bonus_gifts')) {
                url.searchParams.delete('bonus_gifts');
                window.history.replaceState({}, '', url.toString());
            }
        } catch (e) {}
    }

    function getBonusData() {
        if (isBonusAlreadyCompleted()) return null;
        try {
            const params = new URLSearchParams(window.location.search);
            const fromUrl = params.get('bonus_gifts') === '1';
            const raw = sessionStorage.getItem('GORNITSA_FIRST_VISIT_BONUS')
                || localStorage.getItem('GORNITSA_FIRST_VISIT_BONUS');
            const parsed = raw ? JSON.parse(raw) : null;
            if (fromUrl || (parsed && parsed.giftsReadyInIzba)) {
                return parsed || { giftsReadyInIzba: true };
            }
        } catch (e) {}
        return null;
    }

    function enableSceneBlockingOverlay() {
        if (blockOverlayEl) return;
        blockOverlayEl = document.createElement('div');
        blockOverlayEl.id = 'izbaGiftsSceneBlockOverlay';
        blockOverlayEl.style.cssText = `
            position: fixed;
            inset: 0;
            z-index: 9992;
            background: rgba(12, 6, 2, 0.28);
            cursor: not-allowed;
        `;
        blockOverlayEl.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const bar = document.getElementById('izbaBonusRibbonBar');
            if (bar) {
                bar.style.transform = 'translateX(-50%) scale(1.04)';
                setTimeout(() => {
                    if (bar) bar.style.transform = 'translateX(-50%) scale(1)';
                }, 180);
            }
        });
        document.body.appendChild(blockOverlayEl);
    }

    function removeSceneBlockingOverlay() {
        if (blockOverlayEl) {
            blockOverlayEl.remove();
            blockOverlayEl = null;
        }
        const existing = document.getElementById('izbaGiftsSceneBlockOverlay');
        if (existing) existing.remove();
    }

    function updateRibbonCompletionState() {
        const btn1 = document.getElementById('izbaGiftBtn1');
        const btn2 = document.getElementById('izbaGiftBtn2');
        const badge = document.getElementById('izbaGiftBadgeText');

        if (btn1 && gift1Viewed) {
            btn1.textContent = '✅ 1. Код второй половинки (просмотрено)';
        }
        if (btn2 && gift2Viewed) {
            btn2.textContent = '✅ 2. Подарок: монеты в Банке (просмотрено)';
        }

        if (gift1Viewed && gift2Viewed) {
            if (badge) {
                badge.textContent = '🎉 Оба подарка получены! Теперь можно войти в Горницу:';
            }
            const bar = document.getElementById('izbaBonusRibbonBar');
            if (bar && !document.getElementById('izbaEnterSiteAfterGiftsBtn')) {
                const enterBtn = document.createElement('button');
                enterBtn.id = 'izbaEnterSiteAfterGiftsBtn';
                enterBtn.type = 'button';
                enterBtn.textContent = '🚪 Войти в Горницу';
                enterBtn.style.cssText = 'background:linear-gradient(to bottom,#d4af37,#9a7411); color:#1c0f06; border:1.5px solid #fff; border-radius:999px; padding:7px 18px; cursor:pointer; font-family:Georgia,serif; font-size:13.5px; font-weight:bold; box-shadow:0 2px 10px rgba(0,0,0,0.5);';
                enterBtn.onclick = () => {
                    markBonusCompleted();
                    removeSceneBlockingOverlay();
                    bar.remove();
                };
                bar.appendChild(enterBtn);
            }
        }
    }

    function openWideGiftModal(title, htmlContent, onClosedCallback) {
        let overlay = document.getElementById('izbaGiftWideOverlay');
        if (overlay) overlay.remove();

        overlay = document.createElement('div');
        overlay.id = 'izbaGiftWideOverlay';
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 10050;
            background: rgba(12, 6, 2, 0.85);
            display: flex; align-items: center; justify-content: center;
            padding: 16px; font-family: Georgia, serif;
        `;

        const box = document.createElement('div');
        box.style.cssText = `
            width: min(760px, 95vw); max-height: 90vh; overflow-y: auto;
            background: radial-gradient(circle, #fffdf7 0%, #f0dbb4 100%);
            border: 4px solid #63233b; outline: 2px solid #d4af37;
            border-radius: 14px; padding: 24px 30px; color: #2b1708;
            box-shadow: 0 18px 50px rgba(0, 0, 0, 0.9);
            line-height: 1.6; font-size: 16px;
        `;

        box.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; border-bottom:2px dashed rgba(99,35,59,0.4); padding-bottom:10px; margin-bottom:14px;">
                <h2 style="margin:0; color:#4a1529; font-size:21px;">${title}</h2>
                <button type="button" id="izbaGiftWideClose" style="background:linear-gradient(180deg,#8b1e0b,#520f04); color:#ffe599; border:1.5px solid #d4af37; border-radius:8px; padding:6px 16px; font-family:Georgia,serif; font-weight:bold; cursor:pointer;">← Вернуться</button>
            </div>
            <div>${htmlContent}</div>
        `;

        function closeThisGiftModal() {
            overlay.remove();
            if (typeof onClosedCallback === 'function') onClosedCallback();
        }

        overlay.appendChild(box);
        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) closeThisGiftModal(); });
        document.getElementById('izbaGiftWideClose').onclick = closeThisGiftModal;
    }

    async function openGift1SoulmateModal(data) {
        const birthDate = (data && (data.myBirthDate || data.birthDate || data.self_birth_date))
            || localStorage.getItem('mirasvet_birth_date') || '';
        const gender = (data && data.gender)
            || localStorage.getItem('mirasvet_gender') || 'man';

        if (!birthDate || !window.GornitsaSoulmateEngine) {
            openWideGiftModal(
                '🎁 Подарок 1: Ваша вторая половинка',
                '<p>Укажите вашу дату рождения у Цыганки на Площади, чтобы получить полный расчёт кода второй половинки.</p>',
                () => {
                    gift1Viewed = true;
                    updateRibbonCompletionState();
                }
            );
            return;
        }

        await window.GornitsaSoulmateEngine.loadConfigFromServer();
        const calc = window.GornitsaSoulmateEngine.calculateSoulmate({ gender, birthDate });
        if (!calc) return;

        const datesStr = calc.formattedDates.length ? calc.formattedDates.join(' / ') : 'уточняется у Детектива';
        const yearsStr = calc.partnerYears.join(', ');
        const datesLine = `${datesStr} (год рождения: ${yearsStr})`;

        let fullDiagHtml = '';
        if (window.buildDiagnostikaReportForPair && calc.candidateDMs.length && calc.partnerYears.length) {
            const [pd, pm] = calc.candidateDMs[0].split('.').map(Number);
            const py = calc.partnerYears[0];
            const p2Iso = `${py}-${String(pm).padStart(2, '0')}-${String(pd).padStart(2, '0')}`;
            const customHeaderHtml = `
                <div style="margin-bottom:14px; padding:12px 16px; background:#f3e9dc; border-radius:8px; border:1px solid #c9b393; color:#000;">
                    <b>Твоё рождение:</b> ${calc.formattedBirthDate}, а половинка твоя пришла в этот мир: <b>${datesLine}</b>.<br>
                    <b>И такие между вами будут отношения в семье:</b>
                </div>
            `;
            const diagRes = await window.buildDiagnostikaReportForPair({
                viewerGender: calc.gender,
                p1Date: calc.birthDate,
                p2Date: p2Iso,
                blood: '1',
                bloodSkipped: false,
                customHeaderHtml
            });
            if (diagRes && diagRes.reportHtml) fullDiagHtml = diagRes.reportHtml;
        }

        const bodyHtml = `
            <p style="margin-top:0;"><b>Рождение твоё:</b> ${calc.formattedBirthDate}</p>
            <p style="font-size:17px; color:#7a1c08; font-weight:bold;">
                А половинка твоя среди рождённых: <span style="color:#1b4d1b;">${datesLine}</span>
            </p>
            <div style="margin:12px 0;">
                ${fullDiagHtml || calc.diagnosticsBreakdown.map(line => `<div style="margin-bottom:5px;">${line}</div>`).join('')}
            </div>
        `;
        openWideGiftModal('🎁 Подарок 1: Код вашей второй половинки', bodyHtml, () => {
            gift1Viewed = true;
            updateRibbonCompletionState();
        });
    }

    function openGift2CoinsModal() {
        const coins = (window.GornitsaSoulmateEngine && window.GornitsaSoulmateEngine.getConfig().welcomeCoins) || 1000;
        const userId = getUserClaimSuffix();
        const claimedKey = `GORNITSA_WELCOME_COINS_CLAIMED_${userId}`;
        const alreadyClaimed = localStorage.getItem(claimedKey) === '1';

        if (window.GornitsaWallet) {
            GornitsaWallet.init();
            if (!alreadyClaimed) {
                // Если кошелёк уже был создан со стартовыми 1000 монет, не удваиваем их, а фиксируем получение подарка
                if (Number(GornitsaWallet.state.bankBalance) < coins) {
                    const diff = coins - Number(GornitsaWallet.state.bankBalance || 0);
                    GornitsaWallet.earnToBank(diff, `Приветственный подарок при регистрации (${coins} монет)`);
                }
                localStorage.setItem(claimedKey, '1');
            }
        }

        openWideGiftModal(
            '🎁 Подарок 2: Золотые монеты в Банке',
            `<p>На ваш счёт в Банке зачислен приветственный подарок — <b>${coins} золотых монет</b>!</p>
             <p>Вы можете обналичить часть монет в Банке на Площади и положить в мешочек на столе в Горнице.</p>`,
            () => {
                gift2Viewed = true;
                updateRibbonCompletionState();
            }
        );
    }

    function renderIzbaBonusRibbon(data) {
        if (!data || document.getElementById('izbaBonusRibbonBar')) return;

        enableSceneBlockingOverlay();

        const bar = document.createElement('div');
        bar.id = 'izbaBonusRibbonBar';
        bar.style.cssText = `
            position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%);
            z-index: 9995; display: flex; gap: 10px; align-items: center;
            flex-wrap: wrap; justify-content: center; max-width: 94vw;
            padding: 10px 18px; border-radius: 999px;
            background: linear-gradient(90deg, #4f2c11 0%, #2b1607 50%, #4f2c11 100%);
            border: 2.5px solid #ffd700;
            box-shadow: 0 8px 28px rgba(0, 0, 0, 0.9);
            font-family: Georgia, serif;
            transition: transform 0.18s ease;
        `;

        const badge = document.createElement('span');
        badge.id = 'izbaGiftBadgeText';
        badge.textContent = '🎀 Откройте оба подарка, чтобы войти в Горницу:';
        badge.style.cssText = 'color:#ffe699; font-size:13.5px; font-weight:bold; padding:0 4px;';

        const btn1 = document.createElement('button');
        btn1.id = 'izbaGiftBtn1';
        btn1.type = 'button';
        btn1.textContent = '🎁 1. Код второй половинки';
        btn1.style.cssText = 'background:linear-gradient(to bottom,#8c581c,#4d2d0b); color:#fff6dc; border:1.5px solid #ffd700; border-radius:999px; padding:7px 15px; cursor:pointer; font-family:Georgia,serif; font-size:13.5px; font-weight:bold;';
        btn1.onclick = () => openGift1SoulmateModal(data);

        const btn2 = document.createElement('button');
        btn2.id = 'izbaGiftBtn2';
        btn2.type = 'button';
        btn2.textContent = '🪙 2. Подарок: монеты в Банк';
        btn2.style.cssText = 'background:linear-gradient(to bottom,#245936,#13331e); color:#eafff0; border:1.5px solid #50fa7b; border-radius:999px; padding:7px 15px; cursor:pointer; font-family:Georgia,serif; font-size:13.5px; font-weight:bold;';
        btn2.onclick = () => openGift2CoinsModal();

        bar.appendChild(badge);
        bar.appendChild(btn1);
        bar.appendChild(btn2);
        document.body.appendChild(bar);
    }

    function init() {
        const bonusData = getBonusData();
        if (bonusData) renderIzbaBonusRibbon(bonusData);
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
