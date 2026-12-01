const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Строго согласованные 10 пунктов правок (запятые и пример Маши и Вани не трогаются)
const TEXT_REPLACEMENTS = [
    // Пункт 1: 14 -> 15 уровней
    ['матрицы 14-ти уровней Диагностики', 'матрицы 15-ти уровней Диагностики'],
    ['14-ти энергетических уровней матрицы Диагностики', '15-ти энергетических уровней матрицы Диагностики'],
    ['МАТРИЦА 14-ТИ УРОВНЕЙ ДИАГНОСТИКИ', 'МАТРИЦА 15-ТИ УРОВНЕЙ ДИАГНОСТИКИ'],

    // Пункт 4: Логические ошибки в нумерации приложений
    ['Смотрите Приложение № 2 (ВЗАИМООТНОШЕНИЯ ГОДОВ РОЖДЕНИЯ)', 'Смотрите Приложение № 9 (ВЗАИМООТНОШЕНИЯ ГОДОВ РОЖДЕНИЯ)'],
    ['Смотрите Приложение № 2 (Взаимоотношения годов рождения)', 'Смотрите Приложение № 9 (ВЗАИМООТНОШЕНИЯ ГОДОВ РОЖДЕНИЯ)'],
    ['4.1. Смотрит женщина', '2.1. Смотрит женщина'],
    ['4.2. Смотрит мужчина', '2.2. Смотрит мужчина'],

    // Пункт 8: Исправление рода в карточках (Ж-М) Приложения № 5
    ['Она несёт вам дружбу и покой. И она не принесёт вам зависимость', 'Он несёт вам дружбу и покой. И он не принесёт вам зависимость'],
    ['Он несёт вам дружбу и покой. И оа не принесёт вам зависимость', 'Он несёт вам дружбу и покой. И он не принесёт вам зависимость']
];

function applyCommonFixes(str) {
    let out = str;
    for (const [bad, good] of TEXT_REPLACEMENTS) {
        out = out.split(bad).join(good);
    }
    return out;
}

// Удаление дубля двух абзацев в конце карточек (Ж-М) Приложения № 5 (Пункт 8)
function removeApp5CardDuplicate(str) {
    const dupBlockRe = /Отношения близкие\s*[–-]\s*на высшем уровне\. Чувствования друг друга очень хорошие\.[\s\S]{50,450}?будет хорошо, когда вы вдвоём\./g;
    // Внутри каждой карточки оставляем только первое вхождение этого блока
    return str.replace(/(\(Ж-М\)[\s\S]*?_{5,})/g, (card) => {
        let seen = false;
        return card.replace(dupBlockRe, (match) => {
            if (!seen) {
                seen = true;
                return match;
            }
            return '';
        });
    });
}

// Удаление дубля строки про Стрельца в п. 5.2 (Пункт 9)
function removeSagittariusDuplicate(str) {
    return str.replace(
        /(Если мужчина:\s*СТРЕЛЕЦ[^\r\n<]*конфликт с\s*женщиной:\s*СТРЕЛЕЦ\.[^\r\n<]*БЛИЗНЕЦЫ[^\r\n<]*(?:<\/p>|<\/w:t><\/w:r><\/w:p>)?)\s*\1/gi,
        '$1'
    );
}

// Извлечение таблиц из XML Word в HTML для переноса в book.json
function extractTablesFromXmlChunk(xmlChunk) {
    const tblMatches = xmlChunk.match(/<w:tbl\b[\s\S]*?<\/w:tbl>/g) || [];
    const htmlTables = [];
    tblMatches.forEach(tblXml => {
        const rows = tblXml.match(/<w:tr\b[\s\S]*?<\/w:tr>/g) || [];
        const htmlRows = rows.map(trXml => {
            const cells = trXml.match(/<w:tc\b[\s\S]*?<\/w:tc>/g) || [];
            const tds = cells.map(tcXml => {
                const paras = tcXml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || [];
                const text = paras.map(pXml => {
                    const texts = pXml.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [];
                    return texts.map(t => t.replace(/<[^>]+>/g, '')).join('');
                }).filter(Boolean).join('<br>');
                return `<td>${text}</td>`;
            }).join('');
            return `<tr>${tds}</tr>`;
        }).filter(r => r !== '<tr></tr>');
        if (htmlRows.length > 0) {
            htmlTables.push(`<div class="book-table-wrap"><table class="book-table">${htmlRows.join('')}</table></div>`);
        }
    });
    return htmlTables;
}

// === 1. ПУНКТ 3: КАРТИНКА ВАНИ С 3-Й ГРУППОЙ КРОВИ ===
const vanyaSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="270" viewBox="0 0 380 270">
  <rect width="380" height="270" rx="8" fill="#ffffff" stroke="#d0d7de" stroke-width="1.5"/>
  <text x="16" y="34" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#24292f">Данные партнёра</text>
  <text x="16" y="72" font-family="Arial, sans-serif" font-size="15" fill="#24292f">Выберите пол:</text>
  <rect x="195" y="48" width="130" height="34" rx="6" fill="#f6f8fa" stroke="#8ab4f8" stroke-width="2"/>
  <text x="212" y="70" font-family="Arial, sans-serif" font-size="15" fill="#24292f">мужчина  ▾</text>
  <text x="16" y="118" font-family="Arial, sans-serif" font-size="15" fill="#24292f">Месяц рождения:</text>
  <rect x="195" y="94" width="155" height="34" rx="6" fill="#eaeef2" stroke="#8ab4f8" stroke-width="1.5"/>
  <text x="212" y="116" font-family="Arial, sans-serif" font-size="15" fill="#24292f">Март</text>
  <text x="16" y="160" font-family="Arial, sans-serif" font-size="15" fill="#24292f">День рождения:</text>
  <rect x="195" y="136" width="85" height="34" rx="6" fill="#eaeef2" stroke="#8ab4f8" stroke-width="1.5"/>
  <text x="212" y="158" font-family="Arial, sans-serif" font-size="15" fill="#24292f">21</text>
  <text x="16" y="198" font-family="Arial, sans-serif" font-size="15" fill="#24292f">Год рождения:</text>
  <rect x="235" y="174" width="115" height="34" rx="6" fill="#eaeef2" stroke="#8ab4f8" stroke-width="1.5"/>
  <text x="252" y="196" font-family="Arial, sans-serif" font-size="15" fill="#24292f">1987</text>
  <text x="16" y="224" font-family="Arial, sans-serif" font-size="19" font-weight="bold" fill="#24292f">Рыбы</text>
  <text x="16" y="254" font-family="Arial, sans-serif" font-size="15" fill="#24292f">Группа крови:</text>
  <rect x="195" y="232" width="172" height="32" rx="6" fill="#f6f8fa" stroke="#8ab4f8" stroke-width="2"/>
  <text x="206" y="253" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0b57d0">ВВ; ВО ( III ) 3 группа ▾</text>
</svg>`;

const siteImgPath = path.join(__dirname, 'images', 'embedded-index-036.webp');
fs.writeFileSync(siteImgPath, vanyaSvg, 'utf8');
console.log('✔ [Сайт] Картинка Вани заменена на 3-ю группу крови.');

// === 2. ОБРАБОТКА DOCX ===
const docxInPath = path.join(__dirname, 'НОВАЯ КНИГА 2026 - 7 -  ИГРА-2.docx');
const docxOutPath = path.join(__dirname, 'КНИГА_ДЛЯ_РИДЕРО_ЧИСТАЯ.docx');
let app5Tables = [];
let app8Tables = [];

if (fs.existsSync(docxInPath)) {
    const tmpDir = path.join(__dirname, '_tmp_book_work');
    const tmpZip = path.join(__dirname, '_tmp_book_work.zip');
    if (fs.existsSync(tmpDir)) fs.rmSync(tmpDir, { recursive: true, force: true });

    fs.copyFileSync(docxInPath, tmpZip);
    execSync(`powershell -NoProfile -Command "Expand-Archive -Path '${tmpZip}' -DestinationPath '${tmpDir}' -Force"`);

    const docXmlPath = path.join(tmpDir, 'word', 'document.xml');
    let xml = fs.readFileSync(docXmlPath, 'utf8');

    xml = applyCommonFixes(xml);
    xml = removeApp5CardDuplicate(xml);
    xml = removeSagittariusDuplicate(xml);

    // Пункт 7: 2001 год -> 2005, 2009
    xml = xml.replace(/(<w:t[^>]*>2001<\/w:t>[\s\S]*?<w:t[^>]*>)2006(<\/w:t>)/, '$12005, 2009$2');

    // Пункт 5: убираем "на стр.....", "стр...", "стр...94" у ссылок на приложения
    xml = xml.replace(/,?\s*на стр[\.\u2026]+/g, '');
    xml = xml.replace(/\s*-\s*стр[\.\u2026]+\d*/g, '');
    xml = xml.replace(/,?\s*стр[\.\u2026]+\d*/g, '');

    // Пункт 10: очистка технического мусора и ручных списков страниц с точками (...46, ...137-175)
    xml = xml.replace(/窗体顶端/g, '');
    xml = xml.replace(/窗体底端/g, '');
    xml = xml.replace(/<td colspan=2\/>/g, '');
    xml = xml.replace(/<td colspan=2\/>/g, '');
    xml = xml.replace(/<w:p\b[\s\S]*?\.\.\.\s*\d+[\s\S]*?<\/w:p>/g, '');

    // Пункт 10: добавляем автособираемое поле оглавления Word (TOC) после титульной строки
    const tocFieldXml = `
      <w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>Содержание</w:t></w:r></w:p>
      <w:p>
        <w:r><w:fldChar w:fldCharType="begin"/></w:r>
        <w:r><w:instrText xml:space="preserve"> TOC \\o "1-3" \\h \\z \\u </w:instrText></w:r>
        <w:r><w:fldChar w:fldCharType="separate"/></w:r>
        <w:r><w:t>Обновите оглавление в Word/WPS (правая кнопка мыши → Обновить поле) или загрузите в Rideró</w:t></w:r>
        <w:r><w:fldChar w:fldCharType="end"/></w:r>
      </w:p>
    `;
    xml = xml.replace(/(<w:body>[\s\S]*?<\/w:p>)/, `$1${tocFieldXml}`);

    // Извлекаем таблицы Приложений № 5 и № 8 для переноса в book.json сайта
    const posApp5 = xml.indexOf('Приложение № 5');
    const posApp6 = posApp5 !== -1 ? xml.indexOf('Приложение № 6', posApp5) : -1;
    const posApp8 = xml.indexOf('Приложение № 8');
    const posApp9 = posApp8 !== -1 ? xml.indexOf('Приложение № 9', posApp8) : -1;

    if (posApp5 !== -1) {
        const chunk5 = posApp6 !== -1 ? xml.slice(posApp5, posApp6) : xml.slice(posApp5);
        app5Tables = extractTablesFromXmlChunk(chunk5);
    }
    if (posApp8 !== -1) {
        const chunk8 = posApp9 !== -1 ? xml.slice(posApp8, posApp9) : xml.slice(posApp8);
        app8Tables = extractTablesFromXmlChunk(chunk8);
    }

    fs.writeFileSync(docXmlPath, xml, 'utf8');

    // Пункт 3: заменяем скриншот 2-й группы крови Вани внутри DOCX (ищем картинку после "Итак, у Вани")
    const vanyaMarker = xml.indexOf('Итак, у Вани');
    if (vanyaMarker !== -1) {
        const afterVanya = xml.slice(vanyaMarker, vanyaMarker + 4000);
        const embedMatch = /r:embed="(rId\d+)"/.exec(afterVanya);
        const relsPath = path.join(tmpDir, 'word', '_rels', 'document.xml.rels');
        if (embedMatch && fs.existsSync(relsPath)) {
            const relsXml = fs.readFileSync(relsPath, 'utf8');
            const targetMatch = new RegExp(`Id="${embedMatch[1]}"[^>]*Target="([^"]+)"`).exec(relsXml);
            if (targetMatch) {
                const mediaFile = path.join(tmpDir, 'word', targetMatch[1]);
                if (fs.existsSync(mediaFile)) {
                    // Генерируем PNG через PowerShell System.Drawing, чтобы Word/Rideró отобразили 3-ю группу
                    const psPngScript = `
                        Add-Type -AssemblyName System.Drawing
                        $bmp = New-Object System.Drawing.Bitmap(380, 270)
                        $g = [System.Drawing.Graphics]::FromImage($bmp)
                        $g.Clear([System.Drawing.Color]::White)
                        $fTitle = New-Object System.Drawing.Font("Arial", 16, [System.Drawing.FontStyle]::Bold)
                        $fNorm = New-Object System.Drawing.Font("Arial", 11)
                        $fBlue = New-Object System.Drawing.Font("Arial", 10, [System.Drawing.FontStyle]::Bold)
                        $bBlack = [System.Drawing.Brushes]::Black
                        $bBlue = [System.Drawing.Brushes]::DarkBlue
                        $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::CornflowerBlue, 2)
                        $g.DrawString("Данные партнёра", $fTitle, $bBlack, 12, 12)
                        $g.DrawString("Выберите пол:  мужчина", $fNorm, $bBlack, 12, 52)
                        $g.DrawString("Месяц рождения:  Март", $fNorm, $bBlack, 12, 86)
                        $g.DrawString("День рождения:  21", $fNorm, $bBlack, 12, 120)
                        $g.DrawString("Год рождения:  1987", $fNorm, $bBlack, 12, 154)
                        $g.DrawString("Рыбы", $fTitle, $bBlack, 12, 186)
                        $g.DrawString("Группа крови:", $fNorm, $bBlack, 12, 226)
                        $g.DrawRectangle($pen, 155, 220, 205, 28)
                        $g.DrawString("ВВ; ВО ( III ) 3 группа", $fBlue, $bBlue, 162, 226)
                        $bmp.Save("${mediaFile.replace(/\\/g, '\\\\')}", [System.Drawing.Imaging.ImageFormat]::Png)
                        $g.Dispose(); $bmp.Dispose()
                    `;
                    execSync(`powershell -NoProfile -Command "${psPngScript.replace(/\r?\n/g, '; ')}"`);
                    console.log('✔ [DOCX] Картинка Вани внутри Word заменена на 3-ю группу крови.');
                }
            }
        }
    }

    if (fs.existsSync(docxOutPath)) fs.unlinkSync(docxOutPath);
    execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${tmpDir}\\*' -DestinationPath '${tmpZip}' -Force"`);
    fs.renameSync(tmpZip, docxOutPath);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log('✔ [DOCX] Создан исправленный файл:', docxOutPath);
}

// === 3. ОБРАБОТКА CONTENT/BOOK.JSON (САЙТ) ===
const bookJsonPath = path.join(__dirname, 'content', 'book.json');
if (fs.existsSync(bookJsonPath)) {
    const book = JSON.parse(fs.readFileSync(bookJsonPath, 'utf8'));
    let cursor5 = 0;
    let cursor8 = 0;
    const emptyTableRe = /<div class="book-table-wrap"><table class="book-table">(?:<tr>(?:<t[dh]><\/t[dh]>)+<\/tr>)+<\/table><\/div>/i;

    book.pages.forEach(page => {
        let h = applyCommonFixes(page.h || '');
        page.t = applyCommonFixes(page.t || '');

        h = removeApp5CardDuplicate(h);
        h = removeSagittariusDuplicate(h);

        // Пункт 7: 2001 год -> 2005, 2009
        h = h.replace(/(<td>2001<\/td><td>)2006(<\/td>)/, '$12005, 2009$2');

        // Заполняем таблицы Приложения № 5 (стр. 115–122) и № 8 (стр. 129–132) из DOCX
        if (page.p >= 115 && page.p <= 122 && app5Tables.length > 0 && emptyTableRe.test(h)) {
            const perPage5 = Math.max(1, Math.ceil(app5Tables.length / 8));
            const slice5 = app5Tables.slice(cursor5, cursor5 + perPage5);
            cursor5 += perPage5;
            if (slice5.length > 0) h = h.replace(emptyTableRe, slice5.join('\n'));
        }
        if (page.p >= 129 && page.p <= 132 && app8Tables.length > 0 && emptyTableRe.test(h)) {
            const perPage8 = Math.max(1, Math.ceil(app8Tables.length / 4));
            const slice8 = app8Tables.slice(cursor8, cursor8 + perPage8);
            cursor8 += perPage8;
            if (slice8.length > 0) h = h.replace(emptyTableRe, slice8.join('\n'));
        }

        page.h = h;
    });

    if (Array.isArray(book.toc)) {
        book.toc.forEach(item => {
            item.t = applyCommonFixes(item.t || '');
        });
    }

    fs.writeFileSync(bookJsonPath, JSON.stringify(book), 'utf8');
    console.log('✔ [Сайт] Обновлён файл content/book.json');
}