/* === УНИВЕРСАЛЬНЫЙ ВИЗУАЛЬНЫЙ РЕДАКТОР ТЕКСТА (КАК В WORD) ДЛЯ АДМИНКИ === */
(function () {
    const STYLE_ID = 'adminRichEditorStyles';

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
            .rich-wrap {
                border: 2px solid #333333;
                border-radius: 8px;
                background: #ffffff;
                margin-top: 6px;
                margin-bottom: 12px;
                overflow: hidden;
            }
            .rich-toolbar {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                align-items: center;
                padding: 8px 10px;
                background: #e6ecf2;
                border-bottom: 1.5px solid #8c959f;
                user-select: none;
            }
            .rich-toolbar button.rt-btn {
                min-width: 36px;
                height: 34px;
                padding: 0 10px;
                background: #ffffff !important;
                color: #000000 !important;
                border: 1.5px solid #444444 !important;
                border-radius: 6px !important;
                font-family: Arial, sans-serif !important;
                font-size: 14px !important;
                font-weight: bold !important;
                line-height: 1 !important;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 5px;
                box-shadow: 0 1px 2px rgba(0,0,0,0.12);
            }
            .rich-toolbar button.rt-btn * {
                color: #000000 !important;
            }
            .rich-toolbar button.rt-btn svg {
                width: 16px;
                height: 16px;
                stroke: #000000 !important;
                fill: none;
                stroke-width: 2.2;
                flex-shrink: 0;
            }
            .rich-toolbar button.rt-btn:hover {
                background: #d0e1f9 !important;
                border-color: #000000 !important;
            }
            .rich-toolbar select.rt-sel {
                height: 34px;
                padding: 0 8px;
                font-family: Arial, sans-serif !important;
                font-size: 14px !important;
                font-weight: bold !important;
                color: #000000 !important;
                background: #ffffff !important;
                border: 1.5px solid #444444 !important;
                border-radius: 6px !important;
                cursor: pointer;
            }
            .rich-toolbar label.rt-color {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                height: 34px;
                padding: 0 9px;
                background: #ffffff !important;
                border: 1.5px solid #444444 !important;
                border-radius: 6px !important;
                font-family: Arial, sans-serif !important;
                font-size: 14px !important;
                font-weight: bold !important;
                color: #000000 !important;
                cursor: pointer;
            }
            .rich-toolbar label.rt-color input[type="color"] {
                width: 24px;
                height: 22px;
                border: 1px solid #666;
                padding: 0;
                background: transparent;
                cursor: pointer;
            }
            .rich-sep {
                width: 1.5px;
                height: 24px;
                background: #9aa5b1;
                margin: 0 2px;
            }
            .rich-area {
                min-height: 260px;
                max-height: 540px;
                overflow-y: auto;
                padding: 14px 16px;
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
                margin: 6px 0 8px 24px;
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
                <option value="3">Обычный шрифт</option>
                <option value="2">Мелкий</option>
                <option value="4">Крупный</option>
                <option value="5">Заголовок</option>
                <option value="6">Большой</option>
            </select>
            <label class="rt-color" title="Цвет текста"><span>Цвет текста</span> <input type="color" data-act="foreColor" value="#000000"></label>
            <label class="rt-color" title="Цвет маркера"><span>Маркер</span> <input type="color" data-act="hiliteColor" value="#fff59d"></label>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="justifyLeft" title="Выровнять по левому краю">
                <svg viewBox="0 0 16 16"><line x1="2" y1="3" x2="14" y2="3"/><line x1="2" y1="7" x2="10" y2="7"/><line x1="2" y1="11" x2="13" y2="11"/><line x1="2" y1="15" x2="9" y2="15"/></svg>
                <span>Слева</span>
            </button>
            <button type="button" class="rt-btn" data-cmd="justifyCenter" title="Выровнять по центру">
                <svg viewBox="0 0 16 16"><line x1="2" y1="3" x2="14" y2="3"/><line x1="4" y1="7" x2="12" y2="7"/><line x1="3" y1="11" x2="13" y2="11"/><line x1="5" y1="15" x2="11" y2="15"/></svg>
                <span>Центр</span>
            </button>
            <button type="button" class="rt-btn" data-cmd="justifyRight" title="Выровнять по правому краю">
                <svg viewBox="0 0 16 16"><line x1="2" y1="3" x2="14" y2="3"/><line x1="6" y1="7" x2="14" y2="7"/><line x1="3" y1="11" x2="14" y2="11"/><line x1="7" y1="15" x2="14" y2="15"/></svg>
                <span>Справа</span>
            </button>
            <button type="button" class="rt-btn" data-cmd="justifyFull" title="Выровнять по ширине">
                <svg viewBox="0 0 16 16"><line x1="2" y1="3" x2="14" y2="3"/><line x1="2" y1="7" x2="14" y2="7"/><line x1="2" y1="11" x2="14" y2="11"/><line x1="2" y1="15" x2="14" y2="15"/></svg>
                <span>По ширине</span>
            </button>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="insertUnorderedList" title="Маркированный список">
                <svg viewBox="0 0 16 16"><circle cx="2.5" cy="4" r="1.3" fill="#000"/><line x1="6" y1="4" x2="14" y2="4"/><circle cx="2.5" cy="8" r="1.3" fill="#000"/><line x1="6" y1="8" x2="14" y2="8"/><circle cx="2.5" cy="12" r="1.3" fill="#000"/><line x1="6" y1="12" x2="14" y2="12"/></svg>
                <span>Список</span>
            </button>
            <button type="button" class="rt-btn" data-cmd="insertOrderedList" title="Нумерованный список">
                <svg viewBox="0 0 16 16"><line x1="6" y1="4" x2="14" y2="4"/><line x1="6" y1="8" x2="14" y2="8"/><line x1="6" y1="12" x2="14" y2="12"/><line x1="2" y1="3" x2="2" y2="5"/><line x1="1.5" y1="8" x2="3.5" y2="8"/><line x1="1.5" y1="12" x2="3.5" y2="12"/></svg>
                <span>1. Список</span>
            </button>
            <button type="button" class="rt-btn" data-act="indentPara" title="Красная строка (отступ абзаца)">
                <svg viewBox="0 0 16 16"><polyline points="2,5 5,8 2,11"/><line x1="7" y1="4" x2="14" y2="4"/><line x1="7" y1="8" x2="14" y2="8"/><line x1="2" y1="12" x2="14" y2="12"/></svg>
                <span>Красная строка</span>
            </button>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-cmd="removeFormat" title="Очистить оформление">
                <svg viewBox="0 0 16 16"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg>
                <span>Сброс</span>
            </button>
            <button type="button" class="rt-btn" data-act="toggleSource" title="Показать/скрыть HTML-код">
                <span>Код </></span>
            </button>
            <span class="rich-sep"></span>
            <button type="button" class="rt-btn" data-act="insertImage" title="Вставить картинку с автосжатием">
                <span>🖼️ Картинка</span>
            </button>
            <select class="rt-sel" data-act="imgAlign" title="Как текст обтекает картинку">
                <option value="left">Обтекание: слева</option>
                <option value="right">Обтекание: справа</option>
                <option value="center">По центру</option>
            </select>
            <span style="font-size:12px; color:#333; font-family:Arial,sans-serif;">(до 5 МБ, сжимается само)</span>
            <input type="file" accept="image/*" data-act="imgFile" style="display:none;">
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
let savedRange = null;
        const saveSelection = () => {
            const sel = window.getSelection();
            if (sel && sel.rangeCount > 0 && area.contains(sel.anchorNode)) {
                savedRange = sel.getRangeAt(0).cloneRange();
            }
        };
        area.addEventListener('keyup', saveSelection);
        area.addEventListener('mouseup', saveSelection);

        const imgBtn = toolbar.querySelector('[data-act="insertImage"]');
        const imgAlignSel = toolbar.querySelector('[data-act="imgAlign"]');
        const imgFileInp = toolbar.querySelector('[data-act="imgFile"]');

        if (imgBtn && imgFileInp) {
            imgBtn.addEventListener('click', () => {
                if (sourceMode) return;
                saveSelection();
                imgFileInp.value = '';
                imgFileInp.click();
            });

            imgFileInp.addEventListener('change', () => {
                const file = imgFileInp.files && imgFileInp.files[0];
                if (!file) return;
                if (file.size > 5 * 1024 * 1024) {
                    alert('Файл слишком большой! Максимум — 5 МБ.');
                    return;
                }
                const align = imgAlignSel ? imgAlignSel.value : 'left';
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = () => {
                        const maxW = align === 'center' ? 720 : 380;
                        let w = img.width;
                        let h = img.height;
                        if (w > maxW) {
                            h = Math.round(h * (maxW / w));
                            w = maxW;
                        }
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

                        let style = 'display:block; margin:10px auto; max-width:100%; height:auto; border-radius:6px;';
                        if (align === 'left') {
                            style = 'float:left; margin:4px 14px 10px 0; max-width:45%; height:auto; border-radius:6px;';
                        } else if (align === 'right') {
                            style = 'float:right; margin:4px 0 10px 14px; max-width:45%; height:auto; border-radius:6px;';
                        }

                        area.focus();
                        if (savedRange) {
                            const sel = window.getSelection();
                            sel.removeAllRanges();
                            sel.addRange(savedRange);
                        }
                        document.execCommand('insertHTML', false, `<img src="${dataUrl}" style="${style}" alt="">`);
                        syncToTextarea();
                    };
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            });
        }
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