# UC RL — Ukrainian Community of Rocket League

Сайт-візитівка української спільноти Rocket League: Discord-сервер, ліга SLPK, івенти та команда.

## Як запустити

Збирати нічого не потрібно. Відкрий `index.html` у браузері або запусти локальний сервер:

```bash
python3 -m http.server 8000
```

## Як оновити вміст

Усі тексти й дані лежать у `js/data.js`:

- `discord.invite` — посилання-запрошення на сервер;
- `discord.categories` — канали сервера за категоріями (як у Discord);
- `discord.guildId` — ID сервера, якщо хочеш показувати, скільки людей онлайн (у сервера має бути увімкнений віджет);
- `team` — склад команди (можна додати `photo` з аватаром);
- `slpk` — опис ліги, формат і етапи сезону;
- `events` — івенти.

## Що всередині

- `index.html` — розмітка головної сторінки
- `wiki.html` — SLPK Wiki: зала слави, підсумки S5, команди й гравці. Дані в `js/wiki-data.js` генеруються командою `python3 tools/build-wiki.py` з експорту Discord-каналів `tools/data/slpk_export.json` (щоб оновити вікі — заміни експорт і перезапусти скрипт); стилі в `css/wiki.css`, логіка в `js/wiki.js`
- `links.html` — сторінка з усіма посиланнями: YouTube, Telegram, Discord, сайти сезонів SLPK і партнери (посилання прописані прямо в розмітці; стилі в `css/links.css`, поведінка в `js/links.js`)
- `css/style.css` — стилі
- `js/emblem.js` — жива емблема: інтро (те саме, що у відео), стикування в навігацію, нахил за курсором, «удар» по м'ячу
- `js/main.js` — рендер даних, запуск інтро, анімації прокрутки
- `img/` — м'яч для емблеми, прев'ю для соцмереж (`og.png`), іконка для iOS
- `vendor/` — GSAP, ScrollTrigger і Lenis (локальні копії, CDN не потрібен)
- `tools/` — скрипти, що генерують емблему, фавікон і прев'ю
- `motion/` — моушн-графіка на Remotion: інтро лого і стінгер-переходи для трансляцій (готові відео в `brand/` і `brand/stingers/`, інструкція для OBS — `motion/README.md`)
- `brand/` — лого, PSD і відео
- `brand/kit/` — бренд-кіт: варіації лого (SVG + PNG), візерунки, вставки для YouTube, Twitch, OBS, Discord, Telegram, Instagram/TikTok, X, аватарки й шпалери
- `brand/design-system/project/` — брендбук (правила лого, кольори, шрифти, графіка, тон, розміри для платформ, токени й компоненти); з нього опубліковано артефакт-брендбук
- `tools/brand-kit/` — генератори бренд-кіту: `logos.js` (лого з контурів шрифтів), `assets.js` (макети й тексти вставок), `kit.css` (спільні стилі)

## Емблема

Емблема на сторінці — вбудований SVG, згенерований з тих самих контурів, що й моушн-відео.
Якщо змінюєш контури в `motion/src/emblem.json`, перегенеруй емблему і фавікон:

```bash
node tools/build-emblem.js
```

Прев'ю для соцмереж і іконку для iOS рендерить `tools/render-brand.js` (потрібен Playwright і локальний сервер на порту 8765).

Інтро показується один раз за сесію браузера; далі його можна повторити кнопкою ▶ на першому екрані.
Для відвідувачів з увімкненим «зменшеним рухом» емблема статична, без інтро.

## Бренд-кіт

Лого й візерунки генеруються з контурів шрифтів і картинок м'яча (потрібні Playwright і Pillow у `motion/.venv`):

```bash
node tools/brand-kit/build-logos.js
```

Вставки для платформ — HTML-макети з `tools/brand-kit/assets.js`, які Playwright фотографує в PNG. Можна рендерити все або лише частину за назвою:

```bash
node tools/brand-kit/render-kit.js youtube
```

Анімована іконка сервера Discord (GIF): `node tools/brand-kit/render-animated.js` — повна емблема, або з аргументом `mark` — спрощений знак.

GIF-нагадування «Обери свої ролі» для Discord: `node tools/brand-kit/render-roles-gif.js` → `brand/kit/discord/roles-reminder.gif` (потрібен ffmpeg). Питання, варіанти й моменти натискань — у `QUESTIONS`; якщо на сервері зміняться питання, онови їх там.

Щоб змінити текст на вставці, відредагуй рядок у `assets.js` і перезапусти рендер. Повний перелік файлів і розмірів — у `brand/design-system/project/06-platforms.md` і `09-files.md`.

## Публікація на GitHub Pages

Settings → Pages → Deploy from a branch → обери гілку й папку `/ (root)`.

Після публікації заміни в `index.html` і `links.html` відносний шлях `img/og.png` у `og:image` на повну адресу
(наприклад, `https://<твій-нік>.github.io/<репозиторій>/img/og.png`): Discord і Telegram показують прев'ю лише з повним посиланням.
