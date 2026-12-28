# Yomi Reading

**A Minimal pure white-and-black reading theme for Obsidian** — built as a standalone sub-project of [Yomi Theme](https://theme.yomilab.app).

![Yomi Reading — Dark Mode](./screenshot.png)

![Yomi Reading — Light Mode](./screenshots/light.png)

Designed for long-form reading, essays, clipped articles, and book highlights without visual clutter:

- **Minimal white and black monochrome:** Pure `#FFFFFF` light reading canvas and pure `#000000` dark reading canvas with no competing default chromatic accent; cursor text selection follows Obsidian's native accent color (with a neutral monochrome option).
- **Frosted sidebar + solid reading sheet:** Preserves native macOS frosted glass vibrancy on sidebars and compact single-line `~26px` file tree rows while keeping the main reading sheet 100% solid opaque (plus a `Solid monochrome` sidebar toggle in Style Settings).
- **Minimal bilingual reading layout:** Centered `600px` editorial column (enforced in both Reading View and Live Preview even if Obsidian's Readable Line Length setting is off), native macOS font smoothing (`auto`) for crisp strokes on `#000000`, dedicated `unicode-range` Simplified Chinese font mapping (`PingFang SC` + native `Hiragino Sans GB W6` bold in Sans mode; `Songti SC` in Book Serif mode), `17px` / `1.75` bilingual prose rhythm, Reading View `text-autospace` + strict kinsoku line breaking, whisper-dim dotted link underlines, crisp `1px` hairlines, and borderless `16px` rounded article imagery.
- **Five book-highlight colors:** Yellow, blue, pink, orange, and green aligned with Kindle, Apple Books, and [Yomi Highlights](https://highlights.yomilab.app) — with Soft Wash, Colored Underline, and Monochrome Gray options.
- **Focused Style Settings:** 13 reading-focused controls across 3 clean sections (*Reading Layout*, *Typography*, *Reading Elements & Highlights*).

## Install

### Community Themes (Obsidian)

1. Open **Settings → Appearance → Themes → Manage**.
2. Search for **Yomi Reading** and click **Install and use**.
3. *(Optional)* Install the **Style Settings** community plugin to customize width, line height, sidebar surface/density, fonts, link style, highlights, and selection color.

### Beta / Manual Install (BRAT or Local Sync)

- **BRAT:** Add `yomilab/yomi-theme-obsidian` in the BRAT plugin's *Add Beta Theme* dialog.
- **Local development sync:**

```bash
npm run sync:obsidian
```

Runs `build` + `check`, copies `manifest.json` and `theme.css` into your active Obsidian vault's `.obsidian/themes/Yomi Reading/`, and activates **Yomi Reading** in `appearance.json` (preserving all other appearance settings). Pass `--vault <path>` or `OBSIDIAN_VAULT=<path>` to target a specific vault, or `--no-activate` to copy without switching themes.

## Highlights

`==text==` uses the soft yellow highlight by default. For the other four book-highlight colors, use `<mark class="yomi-hl-blue">` (or `pink`, `orange`, `green`) or map `--yomi-hl-yellow`, `--yomi-hl-blue`, `--yomi-hl-pink`, `--yomi-hl-orange`, `--yomi-hl-green` in the Highlightr plugin.

## Development & Verification

```bash
npm run build   # tokens/palette.json + src/*.css -> theme.css
npm run check   # manifest, WCAG contrast, token hygiene, optical corner clearance, Style Settings YAML
npm test        # build + check
```

Visual preview: open `preview/index.html` in a browser to inspect the compiled `theme.css` in Light (White) and Dark (Black) modes.

No runtime dependencies; Node 18+.

## Repository layout

- `manifest.json` — Obsidian Community Theme metadata (`Yomi Reading`).
- `theme.css` — Generated stylesheet at repo root (never edit by hand).
- `tokens/palette.json` — Single source of truth for Light/Dark colors, typography, and geometry tokens.
- `src/` — Modular CSS sources (`01-typography.css` … `06-modals-and-panes.css`).
- `scripts/build.mjs` & `scripts/check.mjs` — Deterministic generator and automated contrast/geometry/token fitness checks.
- `fixtures/reading-sample.md` — Bilingual Latin + CJK reading fixture for testing inside Obsidian.
- `preview/index.html` — Local Obsidian-DOM visual QA harness loading root `theme.css`.

## License

MIT © yomilab
