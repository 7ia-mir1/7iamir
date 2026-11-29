// МОДУЛЬ: НИЩИЙ НА ПЛОЩАДИ (beggar.js)
(function (window) {
    let beggarConfig = {
        title: "Нищий на площади",
        text: "Подайте Христа ради копеечку страннику на пропитание... Доброе дело сторицей вернётся!",
        dailyLimit: 2,
        opt1Give: 1, opt1Reward: 6,
        opt2Give: 5, opt2Reward: 16,
        opt3Give: 10, opt3Reward: 40,
        penaltyGreedy: 10,
        penaltyCancel: 5,
        thanksText: "Вы отдали нищему {amount} монет. Ваша доброта вознаграждена."
    };

    async function loadBeggarConfig() {
        try {
            const res = await fetch('/api/beggar', { cache: 'no-store' });
            const data = await res.json();
            if (data && data.ok && data.config) {
                beggarConfig = Object.assign({}, beggarConfig, data.config);
            }
        } catch {}
    }

    function getTodayKey() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function getStorageKey() {
        const uid = localStorage.getItem('GORNITSA_USER_ID') || 'guest';
        return `GORNITSA_BEGGAR_V1_${uid}`;
    }

    function getTodayCount() {
        try {
            const raw = localStorage.getItem(getStorageKey());
            if (!raw) return 0;
            const data = JSON.parse(raw);
            return data.date === getTodayKey() ? Number(data.count || 0) : 0;
        } catch {
            return 0;
        }
    }

    function incrementTodayCount() {
        const count = getTodayCount() + 1;
        localStorage.setItem(getStorageKey(), JSON.stringify({
            date: getTodayKey(),
            count: count
        }));
        return count;
    }

    function applyGreedPenalty(amount) {
        const w = window.GornitsaWallet;
        if (!w || amount <= 0) return;
        w.init();
        if (w.state.walletTaken && w.state.cashBalance >= amount) {
            w.state.cashBalance -= amount;
            w.addTransaction('cash_spend', amount, 'Штраф за жадность');
            w.save();
        } else {
            w.deductFromBank(amount, 'Штраф за жадность');
        }
    }

    function giveToBeggar(giveAmount, rewardAmount) {
        const w = window.GornitsaWallet;
        if (!w) return { ok: false, msg: 'Кошелёк не найден.' };
        w.init();

        const reportLabel = `${giveAmount} ${giveAmount === 1 ? 'монета отдана' : 'монет отдано'} нищему`;
        const payRes = w.payCash(giveAmount, 'beggar', reportLabel);
        if (!payRes.ok) {
            return { ok: false, msg: payRes.msg };
        }

        if (rewardAmount > 0) {
            w.earnToBank(rewardAmount, 'За доброту');
        }
        incrementTodayCount();

        const msg = (beggarConfig.thanksText || 'Вы отдали нищему {amount} монет. Ваша доброта вознаграждена.')
            .replace(/\{amount\}/g, String(giveAmount));
        return { ok: true, msg };
    }

    function closeBeggarModal() {
        const el = document.getElementById('gornitsaBeggarModal');
        if (el) el.remove();
    }

    async function openBeggarModal() {
        await loadBeggarConfig();
        closeBeggarModal();

        const cfg = beggarConfig;
        const usedToday = getTodayCount();

        const overlay = document.createElement('div');
        overlay.id = 'gornitsaBeggarModal';
        overlay.style.cssText = `
            position: fixed; inset: 0; z-index: 9999;
            background: rgba(12, 6, 2, 0.84);
            display: flex; align-items: center; justify-content: center;
            font-family: 'Georgia', serif;
        `;

        const box = document.createElement('div');
        box.style.cssText = `
            width: min(480px, 92vw);
            background: radial-gradient(circle, #fff8e7 0%, #e8cfa0 100%);
            border: 4px solid #6e4119;
            outline: 2px solid #d4af37;
            border-radius: 16px;
            padding: 24px 26px;
            color: #000000;
            text-align: center;
            box-shadow: 0 18px 50px rgba(0,0,0,0.9);
        `;

        const btnStylePrimary = `
            flex: 1; background: linear-gradient(180deg, #2e7d32 0%, #1b5e20 100%);
            color: #ffffff; border: 2px solid #d4af37; border-radius: 10px;
            padding: 11px 14px; font-family: 'Georgia', serif; font-size: 16px;
            font-weight: bold; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.35);
        `;
        const btnStyleDanger = `
            flex: 1; background: linear-gradient(180deg, #8b1e0b 0%, #520f04 100%);
            color: #ffe599; border: 2px solid #d4af37; border-radius: 10px;
            padding: 11px 14px; font-family: 'Georgia', serif; font-size: 16px;
            font-weight: bold; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.35);
        `;
        const btnStyleCoin = `
            background: #ffeb3b; color: #000000; border: 2px solid #6e4119;
            border-radius: 10px; padding: 10px 14px; font-family: 'Georgia', serif;
            font-size: 16px; font-weight: bold; cursor: pointer;
            box-shadow: 0 3px 8px rgba(0,0,0,0.25);
        `;

        function renderMain() {
            if (usedToday >= cfg.dailyLimit) {
                box.innerHTML = `
                    <h2 style="margin:0 0 12px 0; color:#5a1807; font-size:23px; border-bottom:2px dashed rgba(110,65,25,0.4); padding-bottom:8px;">
                        ${cfg.title}
                    </h2>
                    <p style="font-size:17px; font-weight:bold; line-height:1.5; margin:16px 0;">
                        Сегодня вы уже подходили к нищему (${cfg.dailyLimit} раза в сутки). Приходите завтра!
                    </p>
                    <button id="beggarCloseBtn" style="${btnStylePrimary} width:100%;">Вернуться на площадь</button>
                `;
                box.querySelector('#beggarCloseBtn').onclick = closeBeggarModal;
                return;
            }

            box.innerHTML = `
                <h2 style="margin:0 0 12px 0; color:#5a1807; font-size:23px; border-bottom:2px dashed rgba(110,65,25,0.4); padding-bottom:8px;">
                    ${cfg.title}
                </h2>
                <p style="font-size:17px; font-weight:bold; line-height:1.5; margin:14px 0 22px 0; white-space:pre-line;">
                    ${cfg.text}
                </p>
                <div style="display:flex; gap:12px; justify-content:center;">
                    <button id="beggarTakeBtn" style="${btnStylePrimary}">Возьми</button>
                    <button id="beggarGreedyBtn" style="${btnStyleDanger}">Самому мало</button>
                </div>
            `;

            box.querySelector('#beggarTakeBtn').onclick = () => renderChoice();
            box.querySelector('#beggarGreedyBtn').onclick = () => {
                applyGreedPenalty(cfg.penaltyGreedy);
                incrementTodayCount();
                closeBeggarModal();
            };
        }

        function renderChoice(errorMsg) {
            box.innerHTML = `
                <h2 style="margin:0 0 12px 0; color:#5a1807; font-size:22px; border-bottom:2px dashed rgba(110,65,25,0.4); padding-bottom:8px;">
                    Сколько подать нищему?
                </h2>
                ${errorMsg ? `<div style="background:#fff3cd; border:2px solid #8b1e0b; border-radius:10px; padding:10px; margin-bottom:14px; font-size:15px; font-weight:bold; color:#8b1e0b;">${errorMsg}</div>` : ''}
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; margin:16px 0;">
                    <button id="beggarGive1" style="${btnStyleCoin}">${cfg.opt1Give} ${cfg.opt1Give === 1 ? 'монета' : 'монет'}</button>
                    <button id="beggarGive2" style="${btnStyleCoin}">${cfg.opt2Give} ${cfg.opt2Give === 1 ? 'монета' : 'монет'}</button>
                    <button id="beggarGive3" style="${btnStyleCoin}">${cfg.opt3Give} ${cfg.opt3Give === 1 ? 'монета' : 'монет'}</button>
                </div>
                <button id="beggarCancelBtn" style="${btnStyleDanger} width:100%; margin-top:6px;">Передумал</button>
            `;

            const handleGive = (give, reward) => {
                const res = giveToBeggar(give, reward);
                if (!res.ok) {
                    renderChoice(res.msg);
                    return;
                }
                box.innerHTML = `
                    <h2 style="margin:0 0 12px 0; color:#1b5e20; font-size:22px; border-bottom:2px dashed rgba(110,65,25,0.4); padding-bottom:8px;">
                        Спасибо за доброту!
                    </h2>
                    <p style="font-size:17px; font-weight:bold; line-height:1.5; margin:16px 0;">
                        ${res.msg}
                    </p>
                    <button id="beggarDoneBtn" style="${btnStylePrimary} width:100%;">Вернуться на площадь</button>
                `;
                box.querySelector('#beggarDoneBtn').onclick = closeBeggarModal;
            };

            box.querySelector('#beggarGive1').onclick = () => handleGive(cfg.opt1Give, cfg.opt1Reward);
            box.querySelector('#beggarGive2').onclick = () => handleGive(cfg.opt2Give, cfg.opt2Reward);
            box.querySelector('#beggarGive3').onclick = () => handleGive(cfg.opt3Give, cfg.opt3Reward);
            box.querySelector('#beggarCancelBtn').onclick = () => {
                applyGreedPenalty(cfg.penaltyCancel);
                incrementTodayCount();
                closeBeggarModal();
            };
        }

        overlay.appendChild(box);
        document.body.appendChild(overlay);
        renderMain();
    }

    loadBeggarConfig();
    window.openBeggarModal = openBeggarModal;
})(window);