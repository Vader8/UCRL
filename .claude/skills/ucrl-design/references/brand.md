# Бренд UC RL: емблема, файли, картинки

## Назви

- **UC RL** — Ukrainian Community of Rocket League / Українська спільнота Rocket League. Пишеться з пробілом: «UC RL».
- **SLPK** — Slow League Pana Karmana, головний турнір спільноти (сезони S3, S4 — архів на slowleague.github.io, S5 — slpk.com.ua).
- Голова спільноти — Карманич (його ім'я в назві ліги).

## Емблема

Кругла печатка, зсередини назовні:
- чорний диск, на ньому 2D-м'яч Rocket League (opacity .35, з внутрішньою тінню/віньєткою — щоб 2D-м'яч не «вистрибував»);
- великі літери **UC / RL** (Unbounded, кремово-білі з тінню);
- чорне внутрішнє кільце, біле і жовте кільця;
- дуги-написи «UKRAINIAN COMMUNITY» (зверху) і «ROCKET LEAGUE» (знизу), між ними точки.

Файли:
- `brand/UCRL-emblem-final.psd`, `brand/A-emblem-final.png` — фінальний еталон від користувача (він доопрацьовував у Photoshop). Будь-яке відтворення звіряй з ним.
- `brand/*-2d*.svg|png|psd`, `B-wordmark`, `C-icon` — ранні варіанти/альтернативи.
- `brand/ucrl-intro.mp4`, `brand/ucrl-intro-greenscreen.mp4` — моушн-інтро.
- `brand/ucrl-stinger.webm` (прозорий, для OBS, точка переходу 567 мс), `brand/ucrl-stinger-greenscreen.mp4`, `brand/ucrl-stinger-preview.mp4` — перший стінгер-перехід (з кометою; для нових матеріалів бери наступні).
- `brand/stingers/` — п'ять стінгерів без комети: hex (800 мс), kickoff (800 мс), stripes (500 мс), replay (700 мс), slpk (800 мс); кожен у `.webm` з альфою і `-greenscreen.mp4`, плюс `stingers-preview.mp4`.
- PSD зберігай через psd-tools; назви шарів латиницею (кирилиця ламає збереження).

На сайті:
- `tools/build-emblem.js` генерує інлайн-SVG у `index.html` (між `<!-- emblem:start -->` і `<!-- emblem:end -->`) і `favicon.svg`. Класи SVG: `em-disc`, `em-ring--yellow/black/white`, `em-shock`, `em-arc`/`em-glyph` (`data-side` t/b), `em-dot`, `em-grey`, `em-ball` > `em-ball__scale` > `em-ball__img` + `em-ball__dark` + віньєтка, `em-letters` (фільтр `emShadow`), `em-sweep`. На ці класи спирається анімація в `js/emblem.js` — перейменовуючи, онови обидва файли.
- Картинки м'яча: `img/ball.webp` (928px), `img/ball-shade.webp` (віньєтка), `img/ball-96.webp` (маленький для рейки SLPK).
- `node tools/render-brand.js` (Playwright) рендерить `img/og.png` 1200×630 і `img/apple-touch-icon.png`. Після публікації сайту `og:image` треба замінити на абсолютну адресу.

## Бренд-кіт і брендбук

- **Брендбук** — джерело в `brand/design-system/project/` (README + розділи `01-logo` … `09-files`, `tokens.json`, `components/`, `assets/<група>/README.md`). Опублікований як Design System артефакт (slug `a1cc9861-b0a6-472c-975a-d4005183ebb4`, вміст під `project/`, індекс `project/design-system.json` пишеться останнім). Санітайзер SVG при завантаженні викидає вбудовані `<image>`, тому кольорова емблема в артефакті — PNG.
- **Лого й візерунки:** `node tools/brand-kit/build-logos.js` → `brand/kit/logo/{emblem,mark,wordmark,lockup,slpk}`, `brand/kit/patterns`. Будівник у `tools/brand-kit/logos.js`: текст → контури через opentype (`tools/brand-kit/fonts/*.ttf`), м'яч із `img/ball*.webp` (кеш у `.cache/`, потрібен Pillow із `motion/.venv`). Варіанти: емблема color/flat/mono, компактний знак (без дуг-написів, від 64 px і менше), вордмарк, горизонтальний і вертикальний локап, лого SLPK.
- **Вставки для платформ:** `node tools/brand-kit/render-kit.js [фільтр]` → `brand/kit/<платформа>/*.png`. Макети й тексти — у `tools/brand-kit/assets.js` (помічники `box/div/emblem/mark/logo/cap/hex/glow/arena/rail/contacts`), спільні стилі артбордів — `tools/brand-kit/kit.css`. Прапорці: `alpha` (прозорий фон), `example` (приклад із заглушками), `draft` (сітка безпечних зон).
- Тексти на вставках, які вигадав Claude, перелічено в `05-voice.md` брендбуку: їх можна міняти.
- Охоронне поле лого (⅙ діаметра) і мінімальні розміри — пропозиції, не затверджені користувачем; Pantone/CMYK ще не визначені.

## Картинки й фото

- Формат WebP, розумний розмір (аватари 320×320, великі ілюстрації до ~1000px), `width/height` в HTML, `loading="lazy"` поза першим екраном.
- Аватари команди — квадрат, обличчя/голова по центру кадру (центруй по рамці голови, а не по всьому зображенню), прозорий фон заливай `#1A1A1A`, нічого не обрізай по краю (шию, вуха).
- Не вигадуй логотипи й фото реальних людей чи організацій: якщо файлу нема — ініціали/текстовий бейдж і прохання до користувача надіслати оригінал.

## Тон візуалу

Кіберспортивна трансляція + фан-клуб: темно, контрастно, жовтий як «буст» у грі. Мотиви гри (м'яч, бустові смуги, гекс-сітка арени, рахунок, «кікофф») — так; клішовані неонові градієнти, скло без причини, стокові 3D-машинки — ні.
