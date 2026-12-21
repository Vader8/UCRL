# Рух і анімації UC RL

Зміст: 1. Підключення · 2. Класи в head · 3. Lenis + ScrollTrigger · 4. Шаблони появи · 5. Прокрутка зі scrub · 6. Інтерактив за курсором · 7. Інтро і жива емблема · 8. Моушн-відео (Remotion) · 9. Перевірка анімацій

## 1. Підключення

Бібліотеки локально в `vendor/` (CDN заблокований): `gsap.min.js` (3.13), `ScrollTrigger.min.js`, `lenis.min.js`. Підключай у кінці `body` перед своїми скриптами. Сторінкам, яким не треба прокрутки зі сценами (наприклад `links.html`), досить одного `gsap.min.js`. Будь-яка нова бібліотека (SplitText, Three.js, Lottie тощо) — тільки після дозволу користувача.

## 2. Класи в `<head>`

```html
<script>
  (function (d) {
    d.classList.add('js');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('motion');
  })(document.documentElement);
</script>
```

`.js` — є JavaScript; `.motion` — можна анімувати. Ефекти й початкові стани прив'язуй до `.motion`, щоб без JS/з reduced motion сторінка була повністю статичною і читабельною. На головній той самий скрипт ще ставить `with-intro`, якщо інтро ще не бачили в цій сесії й URL без якоря.

## 3. Lenis + ScrollTrigger

```js
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
if (window.Lenis && !reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  gsap.registerPlugin(ScrollTrigger);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
```

Якорі прокручуй через `lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) })` і `history.replaceState`. Під час інтро — `lenis.stop()` / `lenis.start()`.

## 4. Шаблони появи

Поява блоків на сторінці:
```js
if (window.gsap && document.documentElement.classList.contains('motion')) {
  gsap.from('[data-rise]', { y: 34, opacity: 0, duration: 1, ease: 'expo.out', stagger: .06, delay: .15, clearProps: 'transform,opacity' });
}
```
`gsap.from` + `clearProps` — щоб після анімації не лишалось інлайн-стилів, і щоб без JS контент нікуди не зникав.

Емблема в шапці сторінки: `gsap.from(el, { scale: .4, rotate: -140, opacity: 0, duration: 1.3, ease: 'expo.out' })`.

«Вихід на поле» (картки команди):
```js
gsap.from('.player', {
  y: 70, rotateX: -40, opacity: 0, transformOrigin: '50% 100%',
  duration: 1.2, ease: 'expo.out', stagger: 0.1,
  scrollTrigger: { trigger: '#lineup', start: 'top 80%', once: true },
  clearProps: 'transform,opacity'
});
```
Батьківський контейнер має `perspective: 1000px`.

Інтерфейсні переходи в CSS: `transition: transform .5–.6s var(--ease)`, кольори .25–.4s `ease`.

## 5. Прокрутка зі scrub

- **Горизонтальна сцена SLPK** (лише ≥861px через `gsap.matchMedia`): трек `x: -dist`, `pin: true`, `scrub: 1.2`, `invalidateOnRefresh: true`; м'яч котиться по рейці (`left: '100%', rotation: 900`), великий заголовок їде `xPercent: -25`, тексти етапів з'являються через `containerAnimation`.
- **Паралакс панелі** Discord: `fromTo({ y: 60, rotate: 4 }, { y: -40, rotate: -1, scrub: 1 })`.
- **Hero:** нижній блок плавно гасне при прокрутці.
- Десктопні ефекти загортай у `mm.add('(min-width: 861px)', …)`, на мобільному давай просту вертикальну версію.
- Після появи/зникнення елементів, що змінюють висоту, викликай `ScrollTrigger.refresh()`.

## 6. Інтерактив за курсором

- Світло на картках: CSS-змінні `--mx/--my` у `pointermove` (див. components.md §5).
- 3D-нахил карток: `rotateY((x-.5)*14deg) rotateX((.5-y)*12deg) translateZ(10px)`, на `pointerleave` повернення з `transition .5s`. Лише для `matchMedia('(hover: hover) and (pointer: fine)')` і без reduced motion.
- Нахил емблеми — через `gsap.quickTo` (плавніше, ніж стиль на кожну подію).
- На тач-пристроях hover-ефекти не повинні бути єдиним способом щось побачити.

## 7. Інтро і жива емблема (головна)

Код — `js/emblem.js` (об'єкт `window.UCEmblem`) і `js/main.js`. Логіка:

1. Інлайн-SVG емблеми переноситься в `body` як фіксований шар `.crest.is-live` і позиціонується над слотом `#crestSlot` у hero.
2. **Інтро ~2.7s** (таймінги збігаються з відео з `motion/`): літери UC RL вилітають по черзі (старт 0.067 + i·0.083s) → м'яч закручується і наближається (0.433→пік 1.433 зі scale 1.08→1 до 1.867) → «камера» відʼїжджає (1.4–2.133) → м'яч гасне до opacity .35 (з 1.467) → малюються кільця (1.667/1.767) → дуги-написи (1.9) → ударна хвиля (2.233) → точки (2.333) → відблиск (2.667). У `fromTo` з затримкою ставити `immediateRender: false`, інакше перший кадр «протікає».
3. Під час інтро прокрутка заблокована, є кнопка «Пропустити інтро» (ховається на 1.8s), пропуск також кліком або Esc. Наприкінці — поява навігації й тексту hero (з 2.0s), прапорець у `sessionStorage`, кнопка ▶ «повторити інтро».
4. **Стикування:** при прокрутці (ScrollTrigger від верху hero на 0.5 висоти екрана, `scrub: .5`) емблема зменшується й летить у слот логотипа навігації; позиція з `power2.inOut`, розмір з `power2.out`, ширина слота в навігації керується змінною `--dock`. Перевіряй, що в кінці дельта між емблемою і `#navLogo` = 0 на всіх розмірах.
5. Клік по емблемі вдома — «удар» (м'яч крутиться +540°, спалах, літери підстрибують, хвиля); у навігації — повернення нагору.

Якщо змінюєш перший екран, не ламай: блокування до `is-intro-ready` (щоб нічого не блимало), шлях без інтро (повторний візит, якір, reduced motion, без JS → статична емблема).

## 8. Моушн-відео (Remotion)

Проєкт у `motion/` (Remotion 4): композиції `UCRLIntro` (чорний фон) і `UCRLIntroGreen` (хромакей для DaVinci), 4s. Рендер у цьому середовищі потребує локального Chromium:

```bash
cd motion
npm run render -- --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npm run render:green -- --browser-executable=…   # версія на зеленому
```

Результат — `motion/out/*.mp4`; готові копії кладуться в `brand/`. (Шлях до headless shell може відрізнятися — знайди `chrome-headless-shell` у `/opt/pw-browsers`.) Шляхи емблеми — `motion/src/emblem.json` (генерується `motion/scripts/gen-emblem.js` з шрифту Unbounded через opentype.js). Останній кадр має збігатися з `brand/A-emblem-final.png`.

**Стінгер-перехід** (`src/Stinger.jsx`, композиції `UCRLStinger` — прозорий фон, `UCRLStingerGreen`, `UCRLStingerPreview` — сцена A → перехід → сцена B): 100 кадрів, точка переходу — кадр 34 (567 мс), з нього екран повністю закритий. Сюжет: м'яч на бусті по діагоналі −30° → слід-«комета» (жовтий край, кремовий, чорний усередині) закриває екран → емблема летить із камери й б'є (кадр 38): хвиля, світло по гекс-підлозі, анаморфний блік, іскри, хроматична аберація → лінія розсікає кадр (48–53) → шари розходяться (54–83), емблема пролітає крізь камеру. Прийоми, які варто зберігати в нових роликах:
- розмиття в русі — `CameraMotionBlur` з `@remotion/motion-blur` (воно складає підкадри через `plus-lighter`, тож альфа-канал не ламається); id градієнтів, масок і clipPath, що змінюються з кадром, роби унікальними для підкадру (`name-${Math.round(f*1000)}`);
- у `<clipPath>` не можна `<g>` — трансформацію став прямо на фігури;
- слабкі градієнти й сяйва (низька альфа) тримай **поза** `CameraMotionBlur`: підкадри з прозорістю 1/N округлюються у 8 бітах нерівномірно по каналах, і на краях жовтого сяйва з'являються червоні кільця. У розмиття клади суцільні фігури, що рухаються;
- звук синтезує `scripts/gen-stinger-audio.py` (NumPy + SciPy + Pedalboard у `motion/.venv`; `npm run audio:setup`, потім `npm run audio:stinger`), таймінги звуку прив'язані до кадрів — міняєш `T`, міняй і константи там;
- **саунд-дизайн:** користувачу не подобається «шиплячий» звук із фільтрованого білого шуму. Будуй звук із тональних шарів (пилки з polyBLEP, синуси з огинаючою висоти, модальний синтез, FM), шум — лише темний (НЧ-фільтр ≤ 2–3 кГц) і тихо; низ тримай під контролем, щоб на ноутбуці звук не був глухим. Перевіряй без слуху: частка енергії вище 4 кГц (< 2 %), спектральний центроїд по етапах, спектрограма; кожен шар з плавним кінцем, щоб не клацало;
- прозорий рендер: WebM `--codec vp9 --image-format png --pixel-format yuva420p` (OBS), ProRes `--codec prores --prores-profile 4444 --pixel-format yuva444p10le` (монтаж);
- перевірка: рендер кадрів `--sequence --scale 0.5 --frames=…` і контактний аркуш через Pillow; у прозорих файлах кадр 0 і останній мають бути повністю прозорі, а кадр точки переходу — повністю непрозорий.

**Нові стінгери** (`src/stingers/`: Hex, Kickoff, Stripes, Replay, Slpk; тривалості й точки переходу — `meta.json`). Користувачу не подобаються комета/шлейф бусту й жовта дуга навколо емблеми — у нових роликах їх немає. Що варто знати:
- розмиття — власний `<Blur>` із `blur.jsx`, а не `CameraMotionBlur`: повна кількість підкадрів із першого кадру, ваги у вигляді м'якого вікна з цілою сумою 255 (рівні ваги 1/N помітно зсувають кольори бренду й альфу). Час усередині — `useF()`, повільні проміжки вимикай через `still`;
- під закритим екраном завжди лежить `<Solid>` — гарантія альфи 255;
- контурний текст Unbounded: `WebkitTextStroke` + `paintOrder: 'stroke fill'` із заливкою кольору тла, інакше видно накладання контурів усередині літер;
- спалах удару — теплий радіальний градієнт у режимі `screen`; білий прямокутник із прозорістю на чорному дає сірий кадр;
- рендер: `npm run render:stingers` — PNG з альфою один раз, далі ffmpeg робить WebM, хромакей, ProRes і демо. Композитинг Chrome однопотоковий, тому скрипт паралелить процесами;
- звук: `scripts/gen-stingers-audio.py` на блоках із `scripts/sound.py`.

## 9. Перевірка анімацій

Скріншоти з таймлайну (Playwright, `waitForTimeout` на ключових секундах: 0.3, 0.9, 1.45, 1.9, 2.3, 3.5) + перевірка стикування + reduced motion (`page.emulateMedia({ reducedMotion: 'reduce' })`) + повторний візит (`sessionStorage.setItem('ucrl-intro','1')` в `addInitScript`). Помилок консолі бути не повинно.
