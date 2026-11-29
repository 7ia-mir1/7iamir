// АДМИН-МОДУЛЬ: КАБИНЕТ ДЕТЕКТИВА — ТЕКСТЫ (admin-detektiv.js)
(function () {
    function mountDetektivAdmin() {
        if (document.getElementById('adminDetektivWrap')) return;

        let targetParent = null;
        let insertAfterEl = document.getElementById('adminBeggarWrap');

        if (insertAfterEl && insertAfterEl.parentElement) {
            targetParent = insertAfterEl.parentElement;
        } else {
            const allButtons = Array.from(document.querySelectorAll('button, .accordion-btn, .tab-btn, div'));
            const shopBtn = allButtons.find(el =>
                el.children.length === 0 &&
                el.textContent &&
                el.textContent.includes('Магазин')
            );
            if (shopBtn && shopBtn.parentElement) {
                targetParent = shopBtn.parentElement;
                insertAfterEl = shopBtn;
            } else {
                targetParent =
                    document.querySelector('.admin-container, .container, .panel, main') ||
                    document.body.firstElementChild ||
                    document.body;
            }
        }

        const wrap = document.createElement('div');
        wrap.id = 'adminDetektivWrap';
        wrap.style.cssText = 'width: 100%; margin: 14px 0; box-sizing: border-box;';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.id = 'adminDetektivToggleBtn';
        toggleBtn.innerHTML = '🕵️‍♂️ Кабинет Детектива — тексты';
        toggleBtn.style.cssText = `
            width: 100%;
            box-sizing: border-box;
            padding: 14px 20px;
            background: linear-gradient(180deg, #4b2810 0%, #2b1406 100%);
            color: #ffd700;
            border: 2px solid #c9a227;
            border-radius: 12px;
            font-family: 'Georgia', serif;
            font-size: 18px;
            font-weight: bold;
            text-align: center;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0,0,0,0.35);
            display: block;
        `;

        const panel = document.createElement('div');
        panel.id = 'adminDetektivPanel';
        panel.style.cssText = `
            display: none;
            margin-top: 10px;
            padding: 20px 22px;
            background: #fffdf5;
            color: #000000;
            border: 2px solid #8b5a2b;
            border-radius: 12px;
            font-family: 'Georgia', serif;
            box-sizing: border-box;
        `;

        const inputStyle = `
            width: 100%; box-sizing: border-box; padding: 8px 10px;
            font-size: 15px; font-weight: bold; color: #000000;
            background: #ffffff; border: 2px solid #6e4119; border-radius: 8px;
            font-family: 'Georgia', serif;
        `;
        const labelStyle = `display:block; font-weight:bold; font-size:15px; margin: 12px 0 4px 0; color:#000000;`;

        panel.innerHTML = `
            <label style="${labelStyle}">Главный заголовок кабинета:</label>
            <input id="dt_mainTitle" type="text" style="${inputStyle}">

            <label style="${labelStyle}">Подзаголовок под названием:</label>
            <textarea id="dt_mainSubtitle" rows="2" style="${inputStyle}"></textarea>

            <label style="${labelStyle}">Заголовок зелёного баннера премии:</label>
            <input id="dt_bonusTitle" type="text" style="${inputStyle}">

            <label style="${labelStyle}">Текст зелёного баннера премии:</label>
            <textarea id="dt_bonusText" rows="3" style="${inputStyle}"></textarea>

            <label style="${labelStyle}">Подсказка под загрузкой фото:</label>
            <textarea id="dt_photoHint" rows="2" style="${inputStyle}"></textarea>

            <label style="${labelStyle}">Надпись на кнопке сохранения анкеты:</label>
            <input id="dt_submitBtnText" type="text" style="${inputStyle}">

            <label style="${labelStyle}">Заголовок при повторном визите:</label>
            <input id="dt_secondVisitTitle" type="text" style="${inputStyle}">

            <label style="${labelStyle}">Текст послания при повторном визите:</label>
            <textarea id="dt_secondVisitText" rows="4" style="${inputStyle}"></textarea>

            <label style="${labelStyle}">Сообщение во всплывающем окне после отправки анкеты:</label>
            <textarea id="dt_successAlert" rows="3" style="${inputStyle}"></textarea>

            <div style="margin-top:16px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
                <button type="button" id="dt_saveBtn" style="
                    background:#ffeb3b; color:#000000; border:2px solid #6e4119;
                    border-radius:10px; padding:10px 24px; font-size:16px;
                    font-weight:bold; cursor:pointer;
                ">💾 Сохранить тексты детектива</button>
                <span id="dt_status" style="font-weight:bold; font-size:15px;"></span>
            </div>
        `;

        wrap.appendChild(toggleBtn);
        wrap.appendChild(panel);

        if (insertAfterEl && insertAfterEl.nextSibling) {
            targetParent.insertBefore(wrap, insertAfterEl.nextSibling);
        } else {
            targetParent.appendChild(wrap);
        }

        const fields = [
            'mainTitle', 'mainSubtitle', 'bonusTitle', 'bonusText',
            'photoHint', 'submitBtnText', 'secondVisitTitle',
            'secondVisitText', 'successAlert'
        ];

        let loaded = false;

        async function loadConfig() {
            try {
                const res = await fetch('/api/detektiv', { credentials: 'include' });
                const data = await res.json();
                if (data && data.config) {
                    fields.forEach(k => {
                        const el = document.getElementById('dt_' + k);
                        if (el) el.value = data.config[k];
                    });
                    loaded = true;
                }
            } catch (e) {
                console.error('Ошибка загрузки текстов детектива:', e);
            }
        }

        toggleBtn.onclick = () => {
            const isOpen = panel.style.display === 'block';
            panel.style.display = isOpen ? 'none' : 'block';
            if (!isOpen && !loaded) loadConfig();
        };

        panel.querySelector('#dt_saveBtn').onclick = async () => {
            const statusEl = document.getElementById('dt_status');
            statusEl.textContent = 'Сохранение...';
            statusEl.style.color = '#000000';

            const payload = {};
            fields.forEach(k => {
                const el = document.getElementById('dt_' + k);
                if (el) payload[k] = el.value;
            });

            try {
                const res = await fetch('/api/admin/detektiv', {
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
        document.addEventListener('DOMContentLoaded', () => setTimeout(mountDetektivAdmin, 250));
    } else {
        setTimeout(mountDetektivAdmin, 250);
    }
})();