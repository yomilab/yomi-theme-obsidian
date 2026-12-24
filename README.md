# Yomi for Obsidian

**A reading-first Obsidian theme** — part of the [Yomi Theme](https://theme.yomilab.app) family.

Built for people who read long notes, essays, clipped articles, and book highlights in Obsidian. Instead of porting a dark code palette, Yomi for Obsidian is designed Obsidian-first around:

- **Quiet book-like surfaces** in curated light and dark reading tones where chrome recedes behind the page.
- **Editorial typography** with balanced Latin and CJK reading presets, calm heading hierarchy, and comfortable optical measure.
- **Five book-highlight colors** (yellow, blue, pink, orange, green) aligned with Kindle, Apple Books, and [Yomi Highlights](https://highlights.yomilab.app).
- **Focused Style Settings controls** for paper tone, typography preset, reading width, chrome quietness, and highlight style.

## Status

`0.1.0` — Initial standalone project scaffold. The reading-first design grammar is being finalized before generating `theme.css`.

## Repository layout

- `manifest.json` — Obsidian Community Theme metadata (required at repo root).
- `theme.css` — Compiled theme stylesheet (to be generated from modular sources once the design grammar is locked).
- `fixtures/reading-sample.md` — Comprehensive reading fixture note (prose, CJK, headings, quotes, callouts, footnotes, five highlights, tables, code, properties) for visual QA in Obsidian.
- `scripts/check-manifest.mjs` — Manifest validation check (`npm test`).

## Development

```bash
npm test
```

No runtime dependencies; Node 18+.

## Publishing to Obsidian Community Themes

Obsidian's community theme directory expects `manifest.json`, `theme.css`, and a screenshot at the repository root. Once `theme.css` passes contrast, geometry, and visual checks across Light and Dark modes, this repository can be published directly to `obsidianmd/obsidian-releases`.

## License

MIT © yomilab
