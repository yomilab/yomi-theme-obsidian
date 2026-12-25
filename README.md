# Yomi Reading

**A pure white-and-black reading theme for Obsidian** — inspired by X / Twitter Articles, built as a standalone sub-project of [Yomi Theme](https://theme.yomilab.app).

Designed for long-form reading, essays, clipped articles, and book highlights without visual clutter:

- **Pure white and black monochrome:** Seamless `#FFFFFF` light canvas and `#000000` (Lights Out) dark canvas with no competing default chromatic accent.
- **X Articles reading layout:** Centered `600px` editorial column (enforced in both Reading View and Live Preview even if Obsidian's Readable Line Length setting is off), commanding `34px` heavy sans-serif title, exact X Articles `16px` / `27px` (`1.6875`) prose rhythm with `27px` paragraph spacing, monochrome underlined links, crisp `1px` hairlines, and borderless `16px` rounded article imagery.
- **Five book-highlight colors:** Yellow, blue, pink, orange, and green aligned with Kindle, Apple Books, and [Yomi Highlights](https://highlights.yomilab.app) — with Soft Wash, Colored Underline, and Monochrome Gray options.
- **Focused Style Settings:** 10 reading-focused controls across 3 clean sections (*Reading Layout*, *Typography*, *Reading Elements & Highlights*).

## Install

### Live local sync (automatic)

```bash
npm run sync:obsidian
```

Runs `build` + `check`, copies `manifest.json` and `theme.css` into your active Obsidian vault's `.obsidian/themes/Yomi Reading/`, and activates **Yomi Reading** in `appearance.json` (preserving all other appearance settings). Obsidian hot-reloads the updated theme automatically. Pass `--vault <path>` or `OBSIDIAN_VAULT=<path>` to target a specific vault, or `--no-activate` to copy without switching themes.

### Community Themes

Once screenshots and vault QA are finalized, this repository can be submitted directly to Obsidian Community Themes (root `manifest.json` + compiled root `theme.css`).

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
- `src/` — Modular CSS sources (`01-typography.css` … `05-style-settings.css`).
- `scripts/build.mjs` & `scripts/check.mjs` — Deterministic generator and automated contrast/geometry/token fitness checks.
- `fixtures/reading-sample.md` — Bilingual Latin + CJK reading fixture for testing inside Obsidian.
- `preview/index.html` — Local Obsidian-DOM visual QA harness loading root `theme.css`.

## License

MIT © yomilab
