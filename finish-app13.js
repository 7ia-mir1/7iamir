const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DOCX_SRC = path.join(__dirname, 'НОВАЯ КНИГА 2026 - 7 -  ИГРА-2.docx');
const DOCX_CLEAN = path.join(__dirname, 'КНИГА_ДЛЯ_РИДЕРО_ЧИСТАЯ.docx');
const BOOK_JSON = path.join(__dirname, 'content', 'book.json');

// 1. Проверяем хвост исходного DOCX после "Приложение № 13"
if (fs.existsSync(DOCX_SRC)) {
    fs.copyFileSync(DOCX_SRC, '_tmp_tail.zip');
    execSync('powershell -NoProfile -Command "Expand-Archive _tmp_tail.zip _tmp_tail -Force"');
    const xml = fs.readFileSync('_tmp_tail/word/document.xml', 'utf8');
    const pos = xml.indexOf('Приложение № 13');
    if (pos !== -1) {
        const tailText = xml.slice(pos)
            .replace(/<\/w:p>/g, '\n')
            .replace(/<\/w:tc>/g, ' | ')
            .replace(/<[^>]+>/g, '')
            .replace(/\n{2,}/g, '\n')
            .trim();
        console.log('=== ХВОСТ ИСХОДНОГО ФАЙЛА (ПРИЛОЖЕНИЕ № 13) ===');
        console.log(tailText.slice(-1800));
    }
    fs.rmSync('_tmp_tail', { recursive: true, force: true });
    fs.unlinkSync('_tmp_tail.zip');
}

// 2. Полная таблица годов для Приложения № 13
const APP13_ROWS = [
    ['Крыса', '+8 (плюс восемь лет) — Обезьяна', '-4 (минус четыре года), -8 (минус восемь лет) — Обезьяна, Дракон'],
    ['Бык', '+4 (плюс четыре года), +8 (плюс восемь лет) — Змея, Петух', '-0 (минус ноль лет) / Бык'],
    ['Тигр', '+4 (плюс четыре года), +8 (плюс восемь лет) — Лошадь, Собака', '-4 (минус четыре года) — Собака'],
    ['Кот (Кролик)', '+4 (плюс четыре года), +8 (плюс восемь лет) — Коза, Свинья', '-4 (минус четыре года) — Свинья'],
    ['Дракон', '+4 (плюс четыре года), +8 (плюс восемь лет) — Обезьяна, Крыса', '-4 (минус четыре года) — Обезьяна'],
    ['Змея', '+4 (плюс четыре года) — Петух', '-4 (минус четыре года), -8 (минус восемь лет) — Бык, Петух'],
    ['Лошадь', '+4 (плюс четыре года), +8 (плюс восемь лет) — Собака, Тигр', '-4 (минус четыре года), -8 (минус восемь лет) — Тигр, Собака'],
    ['Коза (Овца)', '+4 (плюс четыре года) — Свинья', '-4 (минус четыре года), -8 (минус восемь лет) — Кот, Свинья'],
    ['Обезьяна', '+4 (плюс четыре года), +8 (плюс восемь лет) — Крыса, Дракон', '-4 (минус четыре года), -8 (минус восемь лет) — Дракон, Крыса'],
    ['Петух', '+8 (плюс восемь лет) — Змея', '-4 (минус четыре года), -8 (минус восемь лет) — Змея, Бык'],
    ['Собака', '+4 (плюс четыре года), +8 (плюс восемь лет) — Тигр, Лошадь', '-4 (минус четыре года) — Тигр'],
    ['Свинья (Кабан)', '+4 (плюс четыре года), +8 (плюс восемь лет) — Кот, Коза', '-4 (минус четыре года) — Кот']
];

// Обновляем таблицу в content/book.json (если таблица Приложения № 13 оборвана)
if (fs.existsSync(BOOK_JSON)) {
    const book = JSON.parse(fs.readFileSync(BOOK_JSON, 'utf8'));
    const htmlTable = `<div class="book-table-wrap"><table class="book-table"><tr><th>Ваш год</th><th>Если вы мужчина, то вам подойдёт женщина:</th><th>Если вы женщина, то вам подойдёт мужчина:</th></tr>${
        APP13_ROWS.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')
    }</table></div>`;

    let updated = false;
    book.pages.forEach(p => {
        if (p.h && p.h.includes('Вот таблица годов, но представленная в другом варианте')) {
            p.h = p.h.replace(/<div class="book-table-wrap">[\s\S]*?<\/div>/i, htmlTable);
            updated = true;
        }
    });
    if (updated) {
        fs.writeFileSync(BOOK_JSON, JSON.stringify(book), 'utf8');
        console.log('✔ Таблица Приложения № 13 обновлена в content/book.json');
    }
}