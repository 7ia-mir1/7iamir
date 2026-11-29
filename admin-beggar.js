// АДМИН-МОДУЛЬ: НИЩИЙ НА ПЛОЩАДИ (admin-beggar.js)
(function () {
    function mountBeggarAdmin() {
        if (document.getElementById('adminBeggarSection')) return;

        const section = document.createElement('section');
        section.id = 'adminBeggarSection';
        section.style.cssText = `
            max-width: 960px; margin: 24px auto; padding: 20px 24px;
            background: #fffdf5; color: #000000;
            border: 3px solid #6e4119; border-radius: 14px;
            box-shadow: 0 8px 24px rgba(0,0,0,0.25);
            font-family: 'Georgia', serif;
        `;

        const inputStyle = `
            width: 100%; box-sizing: border-box; padding: 8px 10px;
            font-size: 16px; font-weight: bold; color: #000000;
            background: #ffffff; border: 2px solid #6e4119; border-radius: 8px;
        `;
        const labelStyle = `display:block; font-weight:bold; font-size:15px; margin: 10px 0 4px 0; color:#000000;`;

        section.innerHTML = `
            <h2 style="margin:0 0 14px 0; font-size:22px; color:#5a1807; border-bottom:2px dashed #6e4119; padding-bottom:8px;">
                🪙 Нищий на площади — тексты и монеты
            </h2>

            <label style="${labelStyle}">Заголовок окна нищего:</label>
            <input id="bg_title" type="text" style="${inputStyle}">

            <label style="${labelStyle}">Текст просьбы нищего:</label>
            <textarea id="bg_text" rows="3" style="${inputStyle}"></textarea>

            <label style="${labelStyle}">Текст благодарности (вместо {amount} подставится число монет):</label>
            <input id="bg_thanksText" type="text" style="${inputStyle}">

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-top:14px;">
                <div style="background:#fff3cd; padding:12px; border:2px solid #8b5a2b; border-radius:10px;">
                    <div style="font-weight:bold; margin-bottom:6px;">Кнопка 1 (малое подаяние)</div>
                    <label style="${labelStyle}">Отдать монет:</label>
                    <input id="bg_opt1Give" type="number" min="1" style="${inputStyle}">
                    <label style="${labelStyle}">Награда «За доброту» (+):</label>
                    <input id="bg_opt1Reward" type="number" min="0" style="${inputStyle}">
                </div>

                <div style="background:#fff3cd; padding:12px; border:2px solid #8b5a2b; border-radius:10px;">
                    <div style="font-weight:bold; margin-bottom:6px;">Кнопка 2 (среднее подаяние)</div>
                    <label style="${labelStyle}">Отдать монет:</label>
                    <input id="bg_opt2Give" type="number" min="1" style="${inputStyle}">
                    <label style="${labelStyle}">Награда «За доброту» (+):</label>
                    <input id="bg_opt2Reward" type="number" min="0" style="${inputStyle}">
                </div>

                <div style="background:#fff3cd; padding:12px; border:2px solid #8b5a2b; border-radius:10px;">
                    <div style="font-weight:bold; margin-bottom:6px;">Кнопка 3 (щедрое подаяние)</div>
                    <label style="${labelStyle}">Отдать монет:</label>
                    <input id="bg_opt3Give" type="number" min="1" style="${inputStyle}">
                    <label style="${labelStyle}">Награда «За доброту» (+):</label>
                    <input id="bg_opt3Reward" type="number" min="0" style="${inputStyle}">
                </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-top:12px;">
                <div>
                    <label style="${labelStyle}">Лимит подходов в сутки:</label>
                    <input id="bg_dailyLimit" type="number" min="1" style="${inputStyle}">
                </div>
                <div>
                    <label style="${labelStyle}">Штраф «Самому мало» (−):</label>
                    <input id="bg_penaltyGreedy" type="number" min="0" style="${inputStyle}">
                </div>
                <div>
                    <label style="${labelStyle}">Штраф «Передумал» (−):</label>
                    <input id="bg_penaltyCancel" type="number" min="0" style="${inputStyle}">
                </div>
            </div>

            <div style="margin-top:16px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
                <button id="bg_saveBtn" style="
                    background:#ffeb3b; color:#000000; border:2px solid #6e4119;
                    border-radius:10px; padding:10px 24px; font-size:16px;
                    font-weight:bold; cursor:pointer;
                ">💾 Сохранить настройки нищего</button>
                <span id="bg_status" style="font-weight:bold; font-size:15px;"></span>
            </div>
        `;

        document.body.appendChild(section);

        const fields = [
            'title', 'text', 'thanksText', 'dailyLimit',
            'opt1Give', 'opt1Reward', 'opt2Give', 'opt2Reward', 'opt3Give', 'opt3Reward',
            'penaltyGreedy', 'penaltyCancel'
        ];

        async function loadConfig() {
            try {
                const res = await fetch('/api/beggar', { credentials: 'include' });
                const data = await res.json();
                if (data && data.config) {
                    fields.forEach(k => {
                        const el = document.getElementById('bg_' + k);
                        if (el) el.value = data.config[k];
                    });
                }
            } catch (e) {
                console.error('Ошибка загрузки настроек нищего:', e);
            }
        }

        document.getElementById('bg_saveBtn').onclick = async () => {
            const statusEl = document.getElementById('bg_status');
            statusEl.textContent = 'Сохранение...';
            statusEl.style.color = '#000000';

            const payload = {};
            fields.forEach(k => {
                const el = document.getElementById('bg_' + k);
                if (el) payload[k] = el.value;
            });

            try {
                const res = await fetch('/api/admin/beggar', {
                    method: 'POST',
                    credentials: 'include',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (res.ok && data.ok) {
                    statusEl.textContent = '✔ Сохранено!';
                    statusEl.style.color = '#1b5e20';
                } else {
                    statusEl.textContent = '✖ ' + (data.error || 'Ошибка сохранения');
                    statusEl.style.color = '#8b1e0b';
                }
            } catch (e) {
                statusEl.textContent = '✖ Ошибка сети';
                statusEl.style.color = '#8b1e0b';
            }
        };

        loadConfig();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountBeggarAdmin);
    } else {
        mountBeggarAdmin();
    }
})();