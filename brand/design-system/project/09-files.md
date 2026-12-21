# Файли й генератори

Усе джерело брендбука лежить у репозиторії сайту (vader8/cc-test), тож будь-який файл можна перегенерувати, а не перемальовувати.

| Що | Де |
| --- | --- |
| Еталон емблеми | `brand/UCRL-emblem-final.psd`, `brand/A-emblem-final.png` |
| Геометрія літер і тексту по колу | `motion/src/emblem.json` (генерує `motion/scripts/gen-emblem.js`) |
| Емблема на сайті й favicon | `node tools/build-emblem.js` |
| OG-картинка й apple-touch-icon | `node tools/render-brand.js` |
| Варіації лого й візерунки (SVG + PNG) | `node tools/brand-kit/build-logos.js` → `brand/kit/logo`, `brand/kit/patterns` |
| Вставки для платформ (PNG) | `node tools/brand-kit/render-kit.js [фільтр]` → `brand/kit/<платформа>` |
| Тексти й макети вставок | `tools/brand-kit/assets.js` |
| Шрифти для генераторів | `tools/brand-kit/fonts/*.ttf` (Unbounded, Onest, OFL) |
| Інтро й стінгери | `motion/` (Remotion), `npm run render:*`; готові стінгери — `brand/stingers/` |
| Цей брендбук (джерело) | `brand/design-system/project/` |

Щоб змінити текст на вставці: відредагуй рядок у `tools/brand-kit/assets.js` і запусти, наприклад, `node tools/brand-kit/render-kit.js youtube`. Потрібні Node.js і Playwright із Chromium.
