const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Словарь исправлений орфографии, опечаток и слипшихся слов (запятые не затрагиваются)
const REPLACEMENTS = [
    ['Профессор,четвёртый', 'Профессор, четвёртый'],
    ['игры2)', 'игры 2)'],
    ['уверенно:1)', 'уверенно: 1)'],
    ['союзом.3)', 'союзом. 3)'],
    ['играть.На', 'играть. На'],
    ['Диагностики.И', 'Диагностики. И'],
    ['редко.Но', 'редко. Но'],
    ['отношениях.И', 'отношениях. И'],
    ['взаимно.Половинки', 'взаимно. Половинки'],
    ['совпадения.Таким', 'совпадения. Таким'],
    ['ТЕМПЕРАМЕНТОВ друг на друга.Группа', 'ТЕМПЕРАМЕНТОВ друг на друга. Группа'],
    ['одинакова.Не', 'одинакова. Не'],
    ['невозможно.Раса', 'невозможно. Раса'],
    ['Часть 3Диагностика пар(уровень новичка)', 'Часть 3. Диагностика пар (уровень новичка)'],
    ['партнёром:- Маша', 'партнёром: - Маша'],
    ['Зодиакав', 'Зодиака в'],
    ['вданном', 'в данном'],
    ['поэтому, придёться проверить', 'поэтому, придётся проверить'],
    ['придёться', 'придётся'],
    ['в обратную строну', 'в обратную сторону'],
    ['опаздывает придти домой', 'опаздывает прийти домой'],
    ['придти', 'прийти'],
    ['не корректным установкам', 'некорректным установкам'],
    ['не корректны', 'некорректны'],
    ['не зависимо от себя', 'независимо от себя'],
    ['не зависимо от вашего сознания', 'независимо от вашего сознания'],
    ['не зависимо от самих себя', 'независимо от самих себя'],
    ['не редко', 'нередко'],
    ['инстиктивным', 'инстинктивным'],
    ['4 група крови', '4 группа крови'],
    ['Скорпиион', 'Скорпион'],
    ['Очень темпераменты', 'Очень темпераментны'],
    ['стремиться объять', 'стремится объять'],
    ['оа не принесёт', 'она не принесёт'],
    ['стреди вас двоих', 'среди вас двоих'],
    ['воспользуется в своих целях', 'воспользуетесь в своих целях'],
    ['вы теряется и совершаете', 'вы теряетесь и совершаете'],
    ['начинает присутствовать - появляется - третье лицо', 'появляется третье лицо'],
    ['присутствует - появляется - третье лицо', 'появляется третье лицо'],
    ['Приложение № 2 (ВЗАИМООТНОШЕНИЯ ГОДОВ РОЖДЕНИЯ)', 'Приложение № 9 (ВЗАИМООТНОШЕНИЯ ГОДОВ РОЖДЕНИЯ)'],
    ['Приложение № 2 (Взаимоотношения годов рождения)', 'Приложение № 9 (Взаимоотношения годов рождения)'],
    ['4.1. Смотрит женщина', '2.1. Смотрит женщина'],
    ['4.2. Смотрит мужчина', '2.2. Смотрит мужчина']
];

function applyTextFixes(str) {
    let out = str;
    for (const [bad, good] of REPLACEMENTS) {
        if (bad) out = out.split(bad).join(good);
    }
    return out;
}

// Извлечение всех таблиц (<w:tbl>) из куска XML документа Word в HTML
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

// 1. Обновляем картинку анкеты Вани (3-я группа крови вместо 2-й)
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
fs.writeFileSync(path.join(__dirname, 'images', 'embedded-index-036.webp'), vanyaSvg, 'utf8');
console.log('✔ Обновлён скриншот Вани (3-я группа крови).');

// 2. Обрабатываем DOCX и извлекаем таблицы Приложения № 5 и Приложения № 8
const docxName = 'НОВАЯ КНИГА 2026 - 7 -  ИГРА-2.docx';
const docxPath = path.join(__dirname, docxName);
const outDocxPath = path.join(__dirname, 'НОВАЯ КНИГА 2026 - 7 -  ИГРА-2_ИСПРАВЛЕНО.docx');

let app5Tables = [];
let app8Tables = [];

if (fs.existsSync(docxPath)) {
    const tempDir = path.join(__dirname, '_tmp_docx_fix');
    if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });

    const zipCopy = path.join(__dirname, '_tmp_book.zip');
    fs.copyFileSync(docxPath, zipCopy);
    execSync(`powershell -NoProfile -Command "Expand-Archive -Path '${zipCopy}' -DestinationPath '${tempDir}' -Force"`);

    const docXmlPath = path.join(tempDir, 'word', 'document.xml');
    if (fs.existsSync(docXmlPath)) {
        let xml = fs.readFileSync(docXmlPath, 'utf8');
        xml = applyTextFixes(xml);
        xml = xml.replace(/窗体顶端/g, '').replace(/窗体底端/g, '');
        xml = xml.replace(/<td colspan=2\/>/g, '').replace(/<td colspan=2\/>/g, '');
        fs.writeFileSync(docXmlPath, xml, 'utf8');

        // Находим границы Приложения № 5, Приложения № 6, Приложения № 8 и Приложения № 9
        const posApp5 = xml.indexOf('Приложение № 5');
        const posApp6 = posApp5 !== -1 ? xml.indexOf('Приложение № 6', posApp5) : -1;
        const posApp8 = xml.indexOf('Приложение № 8');
        const posApp9 = posApp8 !== -1 ? xml.indexOf('Приложение № 9', posApp8) : -1;

        if (posApp5 !== -1) {
            const chunk5 = posApp6 !== -1 ? xml.slice(posApp5, posApp6) : xml.slice(posApp5);
            app5Tables = extractTablesFromXmlChunk(chunk5);
            console.log(`✔ Извлечено таблиц из Приложения № 5: ${app5Tables.length}`);
        }

        if (posApp8 !== -1) {
            const chunk8 = posApp9 !== -1 ? xml.slice(posApp8, posApp9) : xml.slice(posApp8);
            app8Tables = extractTablesFromXmlChunk(chunk8);
            console.log(`✔ Извлечено таблиц из Приложения № 8: ${app8Tables.length}`);
        }
    }

    if (fs.existsSync(outDocxPath)) fs.unlinkSync(outDocxPath);
    execSync(`powershell -NoProfile -Command "Compress-Archive -Path '${tempDir}\\*' -DestinationPath '${zipCopy}' -Force"`);
    fs.renameSync(zipCopy, outDocxPath);
    fs.rmSync(tempDir, { recursive: true, force: true });
    console.log('✔ Создан исправленный Word-файл:', outDocxPath);
} else {
    console.log('⚠ Не найден файл:', docxName);
}

// 3. Обновляем content/book.json: орфография + таблицы Приложения № 5 (стр. 115–122) и Приложения № 8 (стр. 129–132)
const bookJsonPath = path.join(__dirname, 'content', 'book.json');
if (fs.existsSync(bookJsonPath)) {
    const book = JSON.parse(fs.readFileSync(bookJsonPath, 'utf8'));
    let cursor5 = 0;
    let cursor8 = 0;
    const emptyTableRe = /<div class="book-table-wrap"><table class="book-table">(?:<tr>(?:<t[dh]><\/t[dh]>)+<\/tr>)+<\/table><\/div>/i;

    book.pages.forEach(page => {
        let h = applyTextFixes(page.h || '');
        page.t = applyTextFixes(page.t || '');

        // Убираем дубль строчки про Стрельца
        h = h.replace(/(<p>Если мужчина: СТРЕЛЕЦ[^<]*<\/p>)\s*\1/gi, '$1');

        // Заполняем Приложение № 5 (стр. 115–122)
        if (page.p >= 115 && page.p <= 122 && app5Tables.length > 0 && emptyTableRe.test(h)) {
            const perPage5 = Math.max(1, Math.ceil(app5Tables.length / 8));
            const slice5 = app5Tables.slice(cursor5, cursor5 + perPage5);
            cursor5 += perPage5;
            if (slice5.length > 0) {
                h = h.replace(emptyTableRe, slice5.join('\n'));
            }
        }

        // Заполняем Приложение № 8 (стр. 129–132)
        if (page.p >= 129 && page.p <= 132 && app8Tables.length > 0 && emptyTableRe.test(h)) {
            const perPage8 = Math.max(1, Math.ceil(app8Tables.length / 4));
            const slice8 = app8Tables.slice(cursor8, cursor8 + perPage8);
            cursor8 += perPage8;
            if (slice8.length > 0) {
                h = h.replace(emptyTableRe, slice8.join('\n'));
            }
        }

        page.h = h;
    });

    if (Array.isArray(book.toc)) {
        book.toc.forEach(item => {
            item.t = applyTextFixes(item.t || '');
        });
    }

    fs.writeFileSync(bookJsonPath, JSON.stringify(book), 'utf8');
    console.log('✔ Исправлен и заполнен таблицами Приложений № 5 и № 8 файл:', bookJsonPath);
}