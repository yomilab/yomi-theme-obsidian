#!/usr/bin/env node
// Compiles tokens/palette.json + src/*.css into root theme.css for Obsidian.
// Refuses to emit output if any contrast invariant fails.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const hex2rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const linearize = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminance = (hex) => {
  const [r, g, b] = hex2rgb(hex).map(linearize);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const alphaHex = (hex, opacity) =>
  hex + Math.round(opacity * 255).toString(16).padStart(2, '0').toUpperCase();

export function checkPaletteContrasts(palette) {
  const problems = [];
  const need = (mode, label, fg, bg, min) => {
    const ratio = contrast(fg, bg);
    if (ratio < min) {
      problems.push(`${mode}: ${label} ${ratio.toFixed(2)}:1 < ${min}:1 (${fg} on ${bg})`);
    }
  };

  for (const [mode, m] of Object.entries(palette.modes)) {
    need(mode, 'ink/page', m.ink, m.page, 7.0);
    need(mode, 'ink/well', m.ink, m.well, 7.0);
    need(mode, 'inkSoft/page', m.inkSoft, m.page, 4.5);
    need(mode, 'inkSoft/well', m.inkSoft, m.well, 4.5);
    need(mode, 'inkMuted/page', m.inkMuted, m.page, 3.0);
    need(mode, 'onSolid/solid', m.onSolid, m.solid, 7.0);
    need(mode, 'ink/selection', m.ink, m.selection, 4.5);

    for (const [k, hex] of Object.entries(m.highlight)) {
      need(mode, `ink/highlight.${k}`, m.ink, hex, 4.5);
    }
    for (const [k, hex] of Object.entries(m.syntax)) {
      need(mode, `syntax.${k}/page`, hex, m.page, 4.5);
      need(mode, `syntax.${k}/well`, hex, m.well, 4.5);
    }
  }
  return problems;
}

const STYLE_SETTINGS_HEADER = `/* @settings
name: Yomi Reading
id: yomi-reading
settings:
  - id: yomi-section-layout
    title: Reading Layout
    type: heading
    level: 2
  - id: yomi-width
    title: Column width
    description: Centered reading column width (600px by default).
    type: class-select
    default: yomi-width-article
    options:
      - label: Compact (560px)
        value: yomi-width-compact
      - label: Standard (600px)
        value: yomi-width-article
      - label: Wide (700px)
        value: yomi-width-wide
      - label: Full width
        value: yomi-width-full
  - id: yomi-leading
    title: Line height
    type: class-select
    default: yomi-leading-article
    options:
      - label: Compact (1.55)
        value: yomi-leading-compact
      - label: Comfortable (1.75)
        value: yomi-leading-article
      - label: Airy (1.9)
        value: yomi-leading-airy
  - id: yomi-focus-chrome
    title: Quiet Focus chrome
    description: Gently dims sidebars, ribbon, and status bar until hovered.
    type: class-toggle
    default: false
  - id: yomi-sidebar-surface
    title: Sidebar surface
    description: Uses native macOS frosted glass vibrancy when Obsidian's Translucent window setting is enabled, while keeping the reading pane solid.
    type: class-select
    default: yomi-sidebar-glass
    options:
      - label: Frosted glass (default)
        value: yomi-sidebar-glass
      - label: Solid monochrome
        value: yomi-sidebar-solid
  - id: yomi-sidebar-density
    title: Sidebar item density
    description: Single-line compact rows keep long note lists crisp and scannable.
    type: class-select
    default: yomi-sidebar-compact
    options:
      - label: Compact single-line (default)
        value: yomi-sidebar-compact
      - label: Relaxed wrapped
        value: yomi-sidebar-wrapped
  - id: yomi-props
    title: Properties in Reading View
    type: class-select
    default: yomi-props-quiet
    options:
      - label: Quiet article header
        value: yomi-props-quiet
      - label: Hidden in Reading View
        value: yomi-props-hidden
      - label: Obsidian default
        value: yomi-props-default
  - id: yomi-section-typography
    title: Typography
    type: heading
    level: 2
  - id: yomi-font
    title: Font style
    type: class-select
    default: yomi-font-sans
    options:
      - label: Editorial Sans
        value: yomi-font-sans
      - label: Book Serif
        value: yomi-font-serif
      - label: Obsidian default
        value: yomi-font-obsidian
  - id: yomi-title-center
    title: Center note title
    type: class-toggle
    default: false
  - id: yomi-links
    title: Link underline style
    description: Subtle dotted underline at rest by default; lifts cleanly on hover.
    type: class-select
    default: yomi-links-dotted
    options:
      - label: Whisper dotted (default)
        value: yomi-links-dotted
      - label: Soft hairline
        value: yomi-links-hairline
      - label: Underline on hover only
        value: yomi-links-hover
  - id: yomi-section-elements
    title: Reading Elements & Highlights
    type: heading
    level: 2
  - id: yomi-hl-style
    title: Highlight style
    type: class-select
    default: yomi-hl-wash
    options:
      - label: Soft book wash
        value: yomi-hl-wash
      - label: Colored underline
        value: yomi-hl-underline
      - label: Monochrome gray
        value: yomi-hl-mono
  - id: yomi-media
    title: Image corners
    type: class-select
    default: yomi-media-rounded
    options:
      - label: Rounded (16px)
        value: yomi-media-rounded
      - label: Subtle (8px)
        value: yomi-media-subtle
      - label: Square (0px)
        value: yomi-media-square
  - id: yomi-code-tinted
    title: Soft-tinted code syntax
    description: Off keeps calm monochrome syntax inside code blocks.
    type: class-toggle
    default: false
  - id: yomi-selection
    title: Text selection highlight
    description: Uses Obsidian's Appearance accent color by default (matching Obsidian's native selection), or switch to neutral monochrome.
    type: class-select
    default: yomi-sel-obsidian
    options:
      - label: Obsidian accent color (default)
        value: yomi-sel-obsidian
      - label: Neutral monochrome
        value: yomi-sel-mono
*/`;

function modeVars(m, modeName) {
  const linkUnderline = alphaHex(m.ink, m.linkUnderlineAlpha);
  const linkUnderlineHover = alphaHex(m.ink, m.linkUnderlineHoverAlpha);
  const hoverBg = alphaHex(m.ink, m.hoverAlpha);
  const shadow = alphaHex('#000000', m.shadowAlpha);
  const scrollThumb = alphaHex(m.ink, m.scrollAlpha);
  const scrollActive = alphaHex(m.ink, m.scrollActiveAlpha);
  const glassTint = alphaHex(m.page, m.glassTintAlpha);
  const glassHover = alphaHex(m.ink, m.glassHoverAlpha);
  const glassActive = alphaHex(m.ink, m.glassActiveAlpha);
  const glassDivider = alphaHex(m.ink, m.glassDividerAlpha);
  const glassCollapse = alphaHex(m.ink, m.glassCollapseAlpha);
  const isDark = modeName === 'dark';
  const obsidianSelection = isDark
    ? 'hsla(var(--accent-h), var(--accent-s), var(--accent-l), 0.35)'
    : 'hsla(var(--accent-h), var(--accent-s), var(--accent-l), 0.28)';

  const vars = [
    `--yomi-page: ${m.page};`,
    `--yomi-chrome: ${m.chrome};`,
    `--yomi-well: ${m.well};`,
    `--yomi-well-hover: ${m.wellHover};`,
    `--yomi-rule: ${m.rule};`,
    `--yomi-rule-strong: ${m.ruleStrong};`,
    `--yomi-ink: ${m.ink};`,
    `--yomi-ink-soft: ${m.inkSoft};`,
    `--yomi-ink-muted: ${m.inkMuted};`,
    `--yomi-solid: ${m.solid};`,
    `--yomi-solid-hover: ${m.solidHover};`,
    `--yomi-on-solid: ${m.onSolid};`,
    `--yomi-selection: ${m.selection};`,
    `--yomi-obsidian-selection: ${obsidianSelection};`,
    `--yomi-link-underline: ${linkUnderline};`,
    `--yomi-link-underline-hover: ${linkUnderlineHover};`,
    `--yomi-shadow: ${shadow};`,
    `--yomi-tab-strip: ${m.tabStrip};`,
    `--yomi-glass-tint: ${glassTint};`,
    `--yomi-glass-hover: ${glassHover};`,
    `--yomi-glass-active: ${glassActive};`,
    `--yomi-glass-divider: ${glassDivider};`,
    `--yomi-glass-collapse: ${glassCollapse};`,
    `--workspace-background-translucent: ${glassTint};`,

    /* Five book-highlight colors + monochrome highlight */
    `--yomi-hl-yellow: ${m.highlight.yellow};`,
    `--yomi-hl-blue: ${m.highlight.blue};`,
    `--yomi-hl-pink: ${m.highlight.pink};`,
    `--yomi-hl-orange: ${m.highlight.orange};`,
    `--yomi-hl-green: ${m.highlight.green};`,
    `--yomi-hl-mono: ${m.highlight.mono};`,
    `--yomi-hl-stroke-yellow: ${m.highlightStroke.yellow};`,
    `--yomi-hl-stroke-blue: ${m.highlightStroke.blue};`,
    `--yomi-hl-stroke-pink: ${m.highlightStroke.pink};`,
    `--yomi-hl-stroke-orange: ${m.highlightStroke.orange};`,
    `--yomi-hl-stroke-green: ${m.highlightStroke.green};`,

    /* Optional soft syntax hues (off by default in calm monochrome mode) */
    `--yomi-syn-keyword: ${m.syntax.keyword};`,
    `--yomi-syn-string: ${m.syntax.string};`,
    `--yomi-syn-number: ${m.syntax.number};`,
    `--yomi-syn-function: ${m.syntax.function};`,
    `--yomi-syn-type: ${m.syntax.type};`,
    `--yomi-syn-constant: ${m.syntax.constant};`,

    /* Keep resting chrome monochrome while preserving Obsidian's --accent-h/s/l for optional accent selection */
    `--color-accent: ${m.solid};`,
    `--color-accent-1: ${m.solid};`,
    `--color-accent-2: ${m.solidHover};`,

    /* Obsidian core surface & border mappings */
    `--background-primary: ${m.page};`,
    `--background-primary-alt: ${m.well};`,
    `--background-secondary: ${m.chrome};`,
    `--background-secondary-alt: ${m.well};`,
    `--background-modifier-border: ${m.rule};`,
    `--background-modifier-border-hover: ${m.ruleStrong};`,
    `--background-modifier-border-focus: ${m.ink};`,
    `--background-modifier-hover: ${hoverBg};`,
    `--background-modifier-active-hover: ${m.wellHover};`,
    `--background-modifier-form-field: ${m.well};`,
    `--background-modifier-box-shadow: ${shadow};`,

    /* Obsidian text & interactive mappings */
    `--text-normal: ${m.ink};`,
    `--text-muted: ${m.inkSoft};`,
    `--text-faint: ${m.inkMuted};`,
    `--text-accent: ${m.ink};`,
    `--text-accent-hover: ${m.inkSoft};`,
    `--text-on-accent: ${m.onSolid};`,
    `--text-selection: var(--yomi-obsidian-selection);`,
    `--text-highlight-bg: ${m.highlight.yellow};`,
    `--text-highlight-bg-active: ${m.highlight.orange};`,
    `--caret-color: ${m.ink};`,

    `--interactive-normal: ${m.well};`,
    `--interactive-hover: ${m.wellHover};`,
    `--interactive-accent: ${m.solid};`,
    `--interactive-accent-hover: ${m.solidHover};`,

    /* Links, tags, checkboxes, dividers, tables */
    `--link-color: ${m.ink};`,
    `--link-color-hover: ${m.ink};`,
    `--link-external-color: ${m.ink};`,
    `--link-external-color-hover: ${m.ink};`,
    `--link-unresolved-color: ${m.inkMuted};`,
    `--link-decoration: underline dotted;`,
    `--link-decoration-hover: underline solid;`,
    `--link-decoration-thickness: 1px;`,
    `--link-external-decoration: underline dotted;`,
    `--link-external-decoration-hover: underline solid;`,

    `--blockquote-border-color: ${m.ruleStrong};`,
    `--blockquote-color: ${m.inkSoft};`,
    `--hr-color: ${m.rule};`,
    `--divider-color: ${m.rule};`,
    `--divider-color-hover: ${m.ruleStrong};`,
    `--table-border-color: ${m.rule};`,
    `--tag-color: ${m.inkSoft};`,
    `--tag-color-hover: ${m.ink};`,
    `--tag-background: ${m.well};`,
    `--tag-background-hover: ${m.wellHover};`,
    `--checkbox-color: ${m.solid};`,
    `--checkbox-color-hover: ${m.solidHover};`,
    `--checkbox-marker-color: ${m.onSolid};`,

    /* Calm monochrome code syntax defaults */
    `--code-background: ${m.well};`,
    `--code-normal: ${m.ink};`,
    `--code-comment: ${m.inkMuted};`,
    `--code-keyword: ${m.ink};`,
    `--code-string: ${m.inkSoft};`,
    `--code-value: ${m.inkSoft};`,
    `--code-function: ${m.ink};`,
    `--code-tag: ${m.ink};`,
    `--code-property: ${m.inkSoft};`,
    `--code-important: ${m.ink};`,

    /* Chrome & navigation */
    `--titlebar-background: ${m.chrome};`,
    `--titlebar-background-focused: ${m.chrome};`,
    `--titlebar-text-color: ${m.inkSoft};`,
    `--titlebar-text-color-focused: ${m.ink};`,
    `--ribbon-background: ${m.chrome};`,
    `--ribbon-background-collapsed: ${m.chrome};`,
    `--tab-container-background: ${m.chrome};`,
    `--tab-background-active: ${m.well};`,
    `--tab-text-color: ${m.inkMuted};`,
    `--tab-text-color-active: ${m.ink};`,
    `--tab-text-color-focused-active: ${m.ink};`,
    `--nav-item-color: ${m.inkSoft};`,
    `--nav-item-color-hover: ${m.ink};`,
    `--nav-item-color-active: ${m.ink};`,
    `--nav-item-background-hover: ${m.wellHover};`,
    `--nav-item-background-active: ${m.well};`,
    `--icon-color: ${m.inkMuted};`,
    `--icon-color-hover: ${m.ink};`,
    `--icon-color-active: ${m.ink};`,
    `--icon-color-focused: ${m.ink};`,
    `--scrollbar-thumb-bg: ${scrollThumb};`,
    `--scrollbar-active-thumb-bg: ${scrollActive};`,
    `--callout-default: ${m.inkSoft};`,
  ];

  return vars.map((line) => `  ${line}`).join('\n');
}

export function compileTheme() {
  const palette = JSON.parse(readFileSync(join(root, 'tokens/palette.json'), 'utf8'));
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
  const contrastErrors = checkPaletteContrasts(palette);
  if (contrastErrors.length) {
    throw new Error('Contrast invariants failed:\n  ' + contrastErrors.join('\n  '));
  }

  const srcDir = join(root, 'src');
  const modules = readdirSync(srcDir)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => readFileSync(join(srcDir, f), 'utf8').trim());

  const { typography: t, geometry: g, modes } = palette;
  const header = `/* ${manifest.name} ${manifest.version} — generated from tokens/palette.json + src/*.css.
   Do not edit theme.css by hand; run \`npm run build\`.
   https://github.com/yomilab/yomi-theme-obsidian */`;

  const rootBlock = `:root {
  --yomi-font-sans: ${t.sans};
  --yomi-font-serif: ${t.serif};
  --yomi-font-mono: ${t.mono};
  --yomi-body-size: ${t.bodySize};
  --yomi-serif-body-size: ${t.serifBodySize};
  --yomi-line-height: ${t.lineHeight};
  --yomi-p-spacing: ${t.paragraphSpacing};
  --yomi-measure: ${t.measure};
  --yomi-ui-xs: ${t.uiXs};
  --yomi-ui-sm: ${t.uiSm};
  --yomi-ui-md: ${t.uiMd};
  --yomi-ui-lg: ${t.uiLg};
  --yomi-radius-sm: ${g.radiusSm};
  --yomi-radius-md: ${g.radiusMd};
  --yomi-radius-lg: ${g.radiusLg};
  --yomi-radius-media: ${g.radiusMedia};
  --yomi-media-radius: ${g.radiusMedia};
  --yomi-radius-pill: ${g.radiusPill};
}`;

  const lightBlock = `.theme-light {\n  color-scheme: light;\n${modeVars(modes.light, 'light')}\n}`;
  const darkBlock = `.theme-dark {\n  color-scheme: dark;\n${modeVars(modes.dark, 'dark')}\n}`;

  return [header, STYLE_SETTINGS_HEADER, rootBlock, lightBlock, darkBlock, ...modules].join('\n\n') + '\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const css = compileTheme();
    writeFileSync(join(root, 'theme.css'), css);
    const palette = JSON.parse(readFileSync(join(root, 'tokens/palette.json'), 'utf8'));
    const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
    console.log(`Built ${manifest.name} ${manifest.version} -> theme.css (${css.length} bytes)`);
    for (const [id, m] of Object.entries(palette.modes)) {
      console.log(
        `  ${id.padEnd(5)} ink/page ${contrast(m.ink, m.page).toFixed(1)}:1  soft/page ${contrast(m.inkSoft, m.page).toFixed(1)}:1  soft/well ${contrast(m.inkSoft, m.well).toFixed(1)}:1  solid ${contrast(m.onSolid, m.solid).toFixed(1)}:1`
      );
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
