/* === УНИВЕРСАЛЬНЫЙ ВИЗУАЛЬНЫЙ РЕДАКТОР ТЕКСТА (КАК В WORD) ДЛЯ АДМИНКИ === */
(function () {
    const STYLE_ID = 'adminRichEditorStyles';

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
            .rich-wrap {
                border: 1.5px solid #555555;
                border-radius: 8px;
                background: #ffffff;
                margin-top: 6px;
                margin-bottom: 10px;
                overflow: hidden;
            }
            .rich-toolbar {
                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                align-items: center;
                padding: 7px 10px;
                background: #eef2f6;
                border-bottom: 1px solid #c5cfd9;
                user-select: none;
            }
            .rich-toolbar button.rt-btn {
                min-width: 32px;
                height: 30px;
                padding: 0 8px;
                background: #ffffff !important;
                color: #000000 !important;
                border: 1px solid #9aa5b1 !important;
                border-radius: 5px;
                font-size: 14px;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .rich-toolbar button.rt-btn:hover {
                background: #dce6f2 !important;
            }
            .rich-toolbar select.rt-sel {
                height: 30px;
                padding: 0 6px;
                font-size: 13px !important;
                color: #000000 !important;
                background: #ffffff !important;
                border: 1px solid #9aa5b1 !important;
                border-radius: 5px;
                cursor: pointer;
            }
            .rich-toolbar label.rt-color {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                height: 30px;
                padding: 0 7px;
                background: #ffffff;
                border: 1px solid #9aa5b1;
                border-radius: 5px;
                font-size: 13px;
                color: #000000 !important;
                cursor: pointer;
            }
            .rich-toolbar label.rt-color input[type="color"] {
                width: 22px;
                height: 20px;
                border: none;
                padding: 0;
                background: transparent;
                cursor: pointer;
            }
            .rich-sep {
                width: 1px;
                height: 22px;
                background: #c5cfd9;
                margin: 0 2px;
            }
            .rich-area {
                min-height: 240px;
                max-height: 520px;
                overflow-y: auto;
                padding: 12px 14px;
                font-family: Georgia, "Times New Roman", serif;
                font-size: 16px;
                line-height: 1.55;
                color: #000000;
                background: #ffffff;
                outline: none;
            }
            .rich-area p {
                margin: 0 0 8px 0;
            }
            .rich-area ul, .rich-area ol {
                margin: 6px 0 8px 22px;
            }
        `;
        document.head.appendChild(st);
    }

    function normalizeInitialHtml(raw) {
        const val = String(raw || '').trim();
        if (!val) return '';
        if (/<[a-z][\s\S]*>/i.test(val)) return val;
        return val
            .split(/\n{2,}/)
            .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
            .join('');
    }

    window.enhanceTextareaWithRichEditor = function (textarea) {
        if (!textarea || textarea.dataset.richReady === '1') return;
        injectStyles();
        textarea.dataset.richReady = '1';

        const wrap = document.createElement('div');
        wrap.className = 'rich-wrap';

        const toolbar = document.createElement('div');
        toolbar.className = 'rich-toolbar';
        toolbar.innerHTML = `
            <button type="button" class="rt-btn" data-cmd="bold" title="Жирный"><b>Ж</b></button>
            <button type="button" class="rt-btn" data-cmd="italic" title="Курсив"><i>К</i></button>
            <button type="button" class="rt-btn" data-cmd="underline" title="Подчёркнутый"><u>Ч</u></button>
            <button type="button" class="rt-btn" data-cmd="strikeThrough" title="Зачёркнутый"><s>S</s></button>
            <span class="rich-sep"></span>
            <select class="rt-sel" data-act="fontSize" title="Размер шрифта">
                <option value="3">Обычный</option>
                <option value="2">Мелкий</option>
                <option value="4">Крупный</option>
                <option value="5">Заголовок</option>
                <option value="6">Большой</option>
            </select>
            <label class="rt-color" title="Цвет текста">А <input type="color" data-act="foreColor" value="#000000"></label>
            <label class="rt-color" title="Цвет выделения">Маркер <input type="color" data-act="hiliteColor" value="#fff59d"></label>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="justifyLeft" title="По левому краю">⬅</button>
            <button type="button" class="rt-btn" data-cmd="justifyCenter" title="По центру">↔</button>
            <button type="button" class="rt-btn" data-cmd="justifyRight" title="По правому краю">➡</button>
            <button type="button" class="rt-btn" data-cmd="justifyFull" title="По ширине">☰</button>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="insertUnorderedList" title="Маркированный список">• Список</button>
            <button type="button" class="rt-btn" data-cmd="insertOrderedList" title="Нумерованный список">1. Список</button>
            <button type="button" class="rt-btn" data-act="indentPara" title="Красная строка (отступ)">⇥ Отступ</button>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="removeFormat" title="Очистить оформление">✖ Сброс</button>
            <button type="button" class="rt-btn" data-act="toggleSource" title="Показать/скрыть исходный код"></></button>
        `;

        const area = document.createElement('div');
        area.className = 'rich-area';
        area.contentEditable = 'true';
        area.innerHTML = normalizeInitialHtml(textarea.value);

        const syncToTextarea = () => {
            textarea.value = area.innerHTML;
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
        };

        area.addEventListener('input', syncToTextarea);
        area.addEventListener('blur', syncToTextarea);

        let sourceMode = false;
        toolbar.addEventListener('mousedown', (e) => {
            if (e.target.closest('button')) e.preventDefault();
        });

        toolbar.querySelectorAll('[data-cmd]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (sourceMode) return;
                area.focus();
                document.execCommand(btn.dataset.cmd, false, null);
                syncToTextarea();
            });
        });

        toolbar.querySelectorAll('[data-act]').forEach(el => {
            const act = el.dataset.act;
            if (act === 'fontSize' || act === 'foreColor' || act === 'hiliteColor') {
                el.addEventListener('change', () => {
                    if (sourceMode) return;
                    area.focus();
                    document.execCommand(act, false, el.value);
                    syncToTextarea();
                });
            } else if (act === 'indentPara') {
                el.addEventListener('click', () => {
                    if (sourceMode) return;
                    area.focus();
                    const sel = window.getSelection();
                    let node = sel && sel.anchorNode;
                    while (node && node !== area && node.nodeName !== 'P' && node.nodeName !== 'DIV') {
                        node = node.parentNode;
                    }
                    if (node && node !== area) {
                        node.style.textIndent = node.style.textIndent === '24px' ? '0px' : '24px';
                    } else {
                        document.execCommand('formatBlock', false, 'P');
                    }
                    syncToTextarea();
                });
            } else if (act === 'toggleSource') {
                el.addEventListener('click', () => {
                    sourceMode = !sourceMode;
                    if (sourceMode) {
                        textarea.value = area.innerHTML;
                        area.style.display = 'none';
                        textarea.style.display = 'block';
                    } else {
                        area.innerHTML = normalizeInitialHtml(textarea.value);
                        textarea.style.display = 'none';
                        area.style.display = 'block';
                    }
                });
            }
        });

        textarea.style.display = 'none';
        textarea.parentNode.insertBefore(wrap, textarea);
        wrap.appendChild(toolbar);
        wrap.appendChild(area);
        wrap.appendChild(textarea);
    };

    window.enhanceAllRichEditors = function (rootEl) {
        const scope = rootEl || document;
        scope.querySelectorAll('textarea').forEach(ta => {
            if (ta.dataset.noRich === '1') return;
            if (ta.id && /json|code|css|script/i.test(ta.id)) return;
            window.enhanceTextareaWithRichEditor(ta);
        });
    };

    // Автоматически подключаем визуальный редактор ко всем полям в Волшебной книге и админке
    document.addEventListener('DOMContentLoaded', () => {
        window.enhanceAllRichEditors(document);
        const obs = new MutationObserver((mutations) => {
            mutations.forEach(m => {
                m.addedNodes.forEach(node => {
                    if (node.nodeType === 1) {
                        if (node.tagName === 'TEXTAREA') {
                            window.enhanceTextareaWithRichEditor(node);
                        } else if (node.querySelectorAll) {
                            window.enhanceAllRichEditors(node);
                        }
                    }
                });
            });
        });
        obs.observe(document.body, { childList: true, subtree: true });
    });
})();