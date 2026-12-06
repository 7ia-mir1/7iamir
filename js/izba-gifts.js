/* === МОДУЛЬ ПОДАРКОВ В ГОРНИЦЕ (ПОДАРОК №1: ПОЛОВИНКА + ДИАГНОСТИКА, ПОДАРОК №2: МОНЕТЫ) === */
(function () {
    function getBonusData() {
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

    function openWideGiftModal(title, htmlContent) {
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
                <button type="button" id="izbaGiftWideClose" style="background:linear-gradient(180deg,#8b1e0b,#520f04); color:#ffe599; border:1.5px solid #d4af37; border-radius:8px; padding:6px 16px; font-family:Georgia,serif; font-weight:bold; cursor:pointer;">✕ Закрыть</button>
            </div>
            <div>${htmlContent}</div>
        `;

        overlay.appendChild(box);
        document.body.appendChild(overlay);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
        document.getElementById('izbaGiftWideClose').onclick = () => overlay.remove();
    }

    async function openGift1SoulmateModal(data) {
        const birthDate = (data && (data.myBirthDate || data.birthDate || data.self_birth_date))
            || localStorage.getItem('mirasvet_birth_date') || '';
        const gender = (data && data.gender)
            || localStorage.getItem('mirasvet_gender') || 'man';

        if (!birthDate || !window.GornitsaSoulmateEngine) {
            openWideGiftModal(
                '🎁 Подарок 1: Ваша вторая половинка',
                '<p>Укажите вашу дату рождения у Цыганки на Площади, чтобы получить полный расчёт кода второй половинки.</p>'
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
            <div style="text-align:center; margin-top:14px;">
                <button type="button" onclick="window.location.href='detektiv.html'" style="background:linear-gradient(180deg,#2e7d32,#1b5e20); color:#fff; border:2px solid #d4af37; border-radius:10px; padding:10px 22px; font-family:Georgia,serif; font-size:15.5px; font-weight:bold; cursor:pointer;">
                    🕵️‍♂️ Перейти к Детективу на Площади
                </button>
            </div>
        `;
        openWideGiftModal('🎁 Подарок 1: Код вашей второй половинки', bodyHtml);
    }

    function openGift2CoinsModal() {
        const coins = (window.GornitsaSoulmateEngine && window.GornitsaSoulmateEngine.getConfig().welcomeCoins) || 1000;
        const userId = localStorage.getItem('GORNITSA_USER_ID') || 'guest';
        const claimedKey = `GORNITSA_WELCOME_COINS_CLAIMED_${userId}`;
        const alreadyClaimed = localStorage.getItem(claimedKey) === '1' || localStorage.getItem('GORNITSA_WELCOME_COINS_CLAIMED') === '1';

        if (!alreadyClaimed && window.GornitsaWallet) {
            GornitsaWallet.earnToBank(coins, `Приветственный подарок при регистрации (${coins} монет)`);
            localStorage.setItem(claimedKey, '1');
            localStorage.setItem('GORNITSA_WELCOME_COINS_CLAIMED', '1');
        }
        const bankNow = window.GornitsaWallet ? GornitsaWallet.state.bankBalance : coins;
        openWideGiftModal(
            '🎁 Подарок 2: Золотые монеты в Банке',
            `<p>На ваш счёт в Банке зачислен приветственный подарок — <b>${coins} золотых монет</b>!</p>
             <p>Текущий баланс в Банке: <b>${bankNow} монет</b>.</p>
             <p>Вы можете обналичить часть монет в Банке на Площади и положить в мешочек на столе в Горнице.</p>`
        );
    }

    function renderIzbaBonusRibbon(data) {
        if (!data || document.getElementById('izbaBonusRibbonBar')) return;

        const bar = document.createElement('div');
        bar.id = 'izbaBonusRibbonBar';
        bar.style.cssText = `
            position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
            z-index: 9995; display: flex; gap: 10px; align-items: center;
            flex-wrap: wrap; justify-content: center; max-width: 94vw;
            padding: 8px 14px; border-radius: 999px;
            background: linear-gradient(90deg, #4f2c11 0%, #2b1607 50%, #4f2c11 100%);
            border: 2px solid #ffd700;
            box-shadow: 0 8px 28px rgba(0, 0, 0, 0.85);
            font-family: Georgia, serif;
        `;

        const badge = document.createElement('span');
        badge.textContent = '🎀 Ваши подарки:';
        badge.style.cssText = 'color:#ffe699; font-size:13px; font-weight:bold; padding:0 4px;';

        const btn1 = document.createElement('button');
        btn1.type = 'button';
        btn1.textContent = '🎁 1. Код второй половинки';
        btn1.style.cssText = 'background:linear-gradient(to bottom,#8c581c,#4d2d0b); color:#fff6dc; border:1.5px solid #ffd700; border-radius:999px; padding:6px 14px; cursor:pointer; font-family:Georgia,serif; font-size:13px; font-weight:bold;';
        btn1.onclick = () => openGift1SoulmateModal(data);

        const btn2 = document.createElement('button');
        btn2.type = 'button';
        btn2.textContent = '🪙 2. Подарок: монеты в Банк';
        btn2.style.cssText = 'background:linear-gradient(to bottom,#245936,#13331e); color:#eafff0; border:1.5px solid #50fa7b; border-radius:999px; padding:6px 14px; cursor:pointer; font-family:Georgia,serif; font-size:13px; font-weight:bold;';
        btn2.onclick = () => openGift2CoinsModal();

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.textContent = '✕';
        closeBtn.title = 'Скрыть ленточку подарков';
        closeBtn.style.cssText = 'background:rgba(120,20,15,0.85); color:#fff; border:1px solid #ffd700; border-radius:50%; width:26px; height:26px; cursor:pointer; font-size:12px; font-weight:bold;';
        closeBtn.onclick = () => bar.remove();

        bar.appendChild(badge);
        bar.appendChild(btn1);
        bar.appendChild(btn2);
        bar.appendChild(closeBtn);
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
