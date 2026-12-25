# Changelog

All notable changes to Yomi Reading are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

### Fixed

- Fixed Obsidian 1.16 Settings & search-field UI bugs caught in live screenshot inspection (`src/02-chrome.css`, `src/06-modals-and-panes.css`, `scripts/check.mjs`):
  - Restored `padding-inline-start: 34px` / `padding-inline-end: 30px` on `.search-input-container input` so the magnifying-glass icon never overlaps `"Search settings..."` (or Global Search / Hotkeys / Plugin search inputs).
  - Replaced zero-horizontal-padding `.setting-item { padding: 16px 0 }` with full `16px 20px` optical corner clearance and single-owner card framing for standalone plugin `.setting-item` cards and flat grouped rows inside Obsidian 1.16's `.setting-items` containers (plus flat `.style-settings-container`).
  - Elevated inputs and dropdowns inside `.setting-item` cards onto `var(--yomi-page)` with crisp `var(--yomi-rule-strong)` borders and concentric `6px` radii, aligned Settings headings flush left, increased sidebar bottom breathing room, and refined OFF/ON `.checkbox-container` toggle knob contrast in Dark and Light modes.
- Fixed gray text-selection highlight in Obsidian on macOS: Chromium/Electron does not resolve macOS `AppleHighlightColor` reliably inside `color-mix(in srgb, Highlight ...)`, so switched default `--text-selection` directly to Obsidian's native accent selection formula (`hsla(var(--accent-h), var(--accent-s), var(--accent-l), 0.28)` Light / `0.35` Dark), removed monochrome `accent-color` from `body`, and covered CodeMirror 6's `.cm-selectionLayer .cm-selectionBackground` selector with full specificity.

### Changed

- Optimized and polished Chinese & bilingual CJK typography to match and refine X Articles' reading clarity (`tokens/palette.json`, `src/01-typography.css`, `src/05-style-settings.css`, `scripts/build.mjs`, `scripts/check.mjs`):
  - **Native macOS font smoothing:** Replaced `-webkit-font-smoothing: antialiased` / `grayscale` with `-webkit-font-smoothing: auto` so `PingFang SC` Chinese strokes no longer thin out or lose bold contrast on `#000000` dark canvas (matching X Articles).
  - **Dedicated Simplified Chinese `unicode-range` font mapping (`Yomi CJK Sans` & `Yomi CJK Serif`):** Mapped CJK Ideographs and punctuation explicitly to `PingFang SC` (`Regular` / `Medium` / `Semibold`) + true native `Hiragino Sans GB W6` bold (`700–900`) in Sans mode and `Songti SC` (`Regular` / `Bold`) in Book Serif mode—eliminating Japanese glyph leakage (`门`/`直`/`骨`) under Obsidian's `lang="en"` and eliminating blurry faux-bold synthesis while keeping English on native `SF Pro` / `Chirp`.
  - **Bilingual reading scale & rhythm:** Upgraded default prose metrics to `17px` / `1.75` (`~30px` line box, `~35` Hanzi per `600px` line) with `1.55em` paragraph spacing and `18px` / `1.8` in Book Serif mode; updated width-coupled leading (`Wide 1.8` / `Full 1.85`) and Style Settings line-height presets (`1.55` / `1.75` / `1.9`).
  - **CJK-safe headings & line wrapping:** Opened heading line-heights (`H1 1.28`, `H2 1.34`, `H3 1.38`), softened negative tracking (`-0.012em` / `-0.008em` / `-0.004em`), set explicit deterministic sizing on `.inline-title` and `h1`–`h6`, and switched headings from `text-wrap: balance` to `text-wrap: pretty` so Chromium never splits 2-character Chinese words in half.
  - **Automatic CJK–Latin optical spacing & kinsoku rules:** Enabled `text-autospace: normal` and `hanging-punctuation: allow-end` on read-only Reading View while explicitly guarding `.cm-editor`, `[contenteditable='true']`, `pre`, and `code` with `text-autospace: no-autospace` to preserve CodeMirror 6 caret/IME precision, plus `line-break: strict` across reading and editing views.
  - Expanded `scripts/check.mjs` Check #13 with CJK font mapping, native smoothing, autospace/editor-guard, and kinsoku invariants.
- Applied six editorial typography and proximity refinements (inspired by Cuvii's typography notes) while keeping the measured X Articles `600px` / `16px` / `27px` (`1.6875`) reading baseline untouched (`tokens/palette.json`, `scripts/build.mjs`, `scripts/check.mjs`, `src/01-typography.css`, `src/02-chrome.css`, `src/03-reading-elements.css`, `src/05-style-settings.css`, `src/06-modals-and-panes.css`):
  - **Balanced headings & orphan-free prose:** Added `text-wrap: balance` on `.inline-title` and `h1`–`h6` and `text-wrap: pretty` on `p`, `li`, `blockquote`, and `.callout-content p`.
  - **Proximity over redundant dividers:** Removed internal `border-top` hairlines between grouped `.setting-items > .setting-item` rows, widened section-heading top spacing (`26px` top / `10px` bottom), and removed the redundant top border on `.status-bar`.
  - **Book Serif x-height compensation & quieter inline code:** Added `--yomi-serif-body-size: 17.5px` (`tokens/palette.json`) applied when `Book Serif` is active so serif x-height matches the default sans weight optically, and made inline `<code>` borderless (`border: none`, `padding: 0.12em 0.42em`) for smoother typographic color inside paragraphs.
  - **Display leading, uppercase tracking & width-coupled leading:** Tightened `--inline-title-line-height` and `--h1-line-height` to `1.16` (`-0.028em` tracking), `H2` to `1.24`, and `H3` to `1.32`; opened `.vertical-tab-header-group-title` tracking from `0.06em` to `0.085em`; and automatically paired `Wide (700px)` with `1.72` leading and `Full` with `1.75` leading (overridable by explicit line-height presets).
  - **Tokenized micro-step UI type scale & descender-safe line-heights:** Introduced `--yomi-ui-xs/sm/md/lg` (`11px` / `12px` / `13px` / `14px`) with `>= 1.4` line-height across tabs, nav items, buttons, status bar, Settings rows, and context menus.
  - **Quieter `H4–H6` & inset blockquotes:** Lowered `--h4-size` to `1rem` / weight `600` grouped tightly to its following paragraph (`margin: 1.65em 0 0.35em`), and inset blockquotes on both sides (`padding: 0.15em 1em 0.15em 1.25em`) at `0.95em`.
  - Added automated typography craft regression check (#13) in `scripts/check.mjs` (13 checks + 3 sync unit tests).
- Updated cursor text-selection highlight (`--text-selection`, `::selection`, `.cm-selectionBackground`) to follow the OS system `Highlight` color by default (`color-mix(in srgb, Highlight 65%/36%, transparent)` for readable ink contrast in both Light and Dark modes), preserved Obsidian's `--accent-h/s/l` variables so selecting **Obsidian accent color** in Style Settings (`yomi-selection`) uses Obsidian's native accent selection wash, and kept **Neutral monochrome** as an optional third mode.
- Unified and refined the full Obsidian app interface and reading content UI (`src/01-typography.css`, `src/02-chrome.css`, `src/03-reading-elements.css`, `src/06-modals-and-panes.css`):
  - **Whole-app chrome:** hover-revealed tab close buttons, seamless quiet view headers, muted ribbon & sidebar actions, ultra-thin minimal scrollbars, tabular status bar counters, and clean monochrome buttons/toggles/inputs.
  - **Unified overlays & panes:** seamless pure white/black Settings modal with hairline vertical split (no heavy gray slab), concentric Command Palette / Quick Switcher & Context Menus, flat editorial Search & Backlinks rows (zero card-in-card nesting), single-owner Hover Preview popovers, and minimalist monochrome Notices & Tooltips.
  - **Content UI polish:** quiet heading/list collapse indicators, hover-revealed copy-code buttons and Properties `+ Add property` actions, peer-parity Properties tag pills, completed task dimming + strikethrough, inline code hairlines, Live Preview table parity, and calm end-of-note backlinks/footnotes.
  - Added whole-app surface assertions in `scripts/check.mjs` (10 checks + 3 unit tests) and expanded `preview/index.html` with Settings modal, Command Palette, and Backlinks QA views.
- Softened prose link underlines in both Reading View and Live Preview (`.cm-underline`): reduced rest opacity from `55%` to `24%` (Light) / `26%` (Dark), switched the default style to a whisper-quiet `1px dotted` underline (`0.28em` offset, `text-decoration-skip-ink: auto`) that transitions cleanly to a `65%` solid underline on hover, and expanded Style Settings **Link underline style** to `Whisper dotted` (default), `Soft hairline`, and `Underline on hover only`.
- Calibrated **Yomi Reading** v0.1.0 content typography, layout width, and background directly against X Articles screenshots:
  - Enforced the `600px` centered column across Reading View and Live Preview unconditionally (even when Obsidian's `readableLineLength` setting is disabled), relaxing only when `Full width` is picked in Style Settings.
  - Overrode `body.is-translucent` and workspace view containers to preserve exact opaque `#000000` (Dark) and `#FFFFFF` (Light) backgrounds even when macOS translucency is enabled.
  - Applied X Articles' clean sans stack (`Chirp` / `-apple-system` / `SF Pro Text` / `Helvetica Neue` + CJK sans) and exact measured `16px` body size, `1.6875` (`27px`) line-height, and `1.6875em` (`27px`) paragraph spacing by default (overriding legacy vault `appearance.json` custom fonts unless `Obsidian default` is selected in Style Settings).
  - Added automated X Articles parity regression assertions in `scripts/check.mjs`.

### Added

- Added automated post-task Obsidian vault sync (`npm run sync:obsidian` / `scripts/sync-obsidian.mjs` + `scripts/sync-obsidian.test.mjs`): builds and validates `theme.css`, resolves the active Obsidian vault from `obsidian.json` (or `--vault` / `OBSIDIAN_VAULT`), atomically syncs `manifest.json` and `theme.css` to `.obsidian/themes/Yomi Reading/`, and activates `"cssTheme": "Yomi Reading"` in `appearance.json` while preserving all existing settings.
- Built **Yomi Reading** `v0.1.0` (`manifest.json`, `tokens/palette.json`, modular `src/01-typography.css`–`src/05-style-settings.css`, compiled root `theme.css`, `scripts/build.mjs`, `scripts/check.mjs`, and `preview/index.html`).
  - Pure `#FFFFFF` light and `#000000` (Lights Out) dark monochrome palette inspired by X / Twitter Articles, with zero competing default chromatic accent.
  - Centered `640px` reading column, bold grotesque H1 title, monochrome underlined links, borderless `16px` rounded article media, quiet article-header properties strip, book-style horizontal-rule tables, single-owner monochrome callouts, and calm Live Preview syntax dimming.
  - Five book-highlight colors (yellow, blue, pink, orange, green) plus monochrome gray and colored-underline modes via 10 focused Style Settings controls.
  - Automated `npm test` checks enforcing WCAG contrast ratios, single-source CSS tokens, optical corner clearance, single-owner nested framing, and Style Settings YAML integrity.
- Initial standalone repository scaffold (`manifest.json`, `package.json`, `README.md`, `LICENSE`, `fixtures/reading-sample.md`).
