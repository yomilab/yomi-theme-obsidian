#!/usr/bin/env node
// Automated fitness function for Yomi Reading:
// 1. Validates manifest.json (Obsidian Community Theme invariants)
// 2. Verifies WCAG contrast invariants across Light & Dark palettes
// 3. Verifies theme.css is up to date with tokens/palette.json + src/*.css
// 4. Enforces single-source tokens (no raw hex/rgb/hsl literals in src/*.css)
// 5. Enforces optical corner clearance (p >= ceil(0.293 * R + 4.2)) & bans pill radii on multi-row containers
// 6. Enforces single-owner nested-framing resets (callout pre, blockquote callout, embedded notes)
// 7. Validates embedded Style Settings @settings metadata

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { checkPaletteContrasts, compileTheme, root } from './build.mjs';

const failures = [];
const pass = (label) => console.log(`  PASS  ${label}`);
const fail = (label) => failures.push(label);

// 1. Manifest check
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const palette = JSON.parse(readFileSync(join(root, 'tokens/palette.json'), 'utf8'));
const semver = /^\d+\.\d+\.\d+$/;

for (const key of ['name', 'version', 'minAppVersion', 'author', 'authorUrl']) {
  if (typeof manifest[key] !== 'string' || !manifest[key].trim()) {
    fail(`manifest.json: "${key}" must be a non-empty string`);
  }
}
if (!semver.test(manifest.version)) fail(`manifest.json: invalid semver version "${manifest.version}"`);
if (!semver.test(manifest.minAppVersion)) fail(`manifest.json: invalid semver minAppVersion "${manifest.minAppVersion}"`);
if (!/^https:\/\//.test(manifest.authorUrl)) fail(`manifest.json: authorUrl must use https://`);
if (manifest.version !== palette.version) fail(`version mismatch: manifest.json (${manifest.version}) != palette.json (${palette.version})`);
if (!failures.length) pass(`manifest.json (${manifest.name} v${manifest.version}, minAppVersion ${manifest.minAppVersion})`);

// 2. Contrast gate
const contrastProblems = checkPaletteContrasts(palette);
if (contrastProblems.length) {
  for (const p of contrastProblems) fail(`contrast: ${p}`);
} else {
  pass('WCAG contrast invariants (Light + Dark: ink >= 7:1, soft >= 4.5:1, muted >= 3:1, highlights >= 4.5:1, solid >= 7:1)');
}

// 3. Build freshness
const expectedCss = compileTheme();
let actualCss = '';
try {
  actualCss = readFileSync(join(root, 'theme.css'), 'utf8');
} catch {
  fail('theme.css does not exist — run `npm run build`');
}
if (actualCss && actualCss !== expectedCss) {
  fail('theme.css is out of date with tokens/palette.json or src/*.css — run `npm run build`');
} else if (actualCss) {
  pass('theme.css matches deterministic build output');
}

// 4. Single-source token lint (no raw colors in src/*.css)
const srcDir = join(root, 'src');
const srcFiles = readdirSync(srcDir).filter((f) => f.endsWith('.css')).sort();
const rawColorRe = /(#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(|\bhsla?\s*\()/g;
let tokenViolations = 0;
for (const file of srcFiles) {
  const text = readFileSync(join(srcDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const matches = text.match(rawColorRe);
  if (matches) {
    tokenViolations += matches.length;
    fail(`src/${file}: raw color literal(s) found (${[...new Set(matches)].join(', ')}); use --yomi-* tokens`);
  }
}
if (tokenViolations === 0) pass('single-source token lint (0 raw color literals in src/*.css)');

// 5. Optical corner clearance & multi-row capsule ban
const radiusTokenPx = {
  'var(--yomi-radius-sm)': parseFloat(palette.geometry.radiusSm),
  'var(--yomi-radius-md)': parseFloat(palette.geometry.radiusMd),
  'var(--yomi-radius-lg)': parseFloat(palette.geometry.radiusLg),
  'var(--yomi-radius-media)': parseFloat(palette.geometry.radiusMedia),
  'var(--yomi-media-radius)': parseFloat(palette.geometry.radiusMedia),
  'var(--yomi-radius-pill)': parseFloat(palette.geometry.radiusPill),
};

const parsePx = (val) => {
  const trimmed = val.trim();
  if (trimmed in radiusTokenPx) return radiusTokenPx[trimmed];
  const m = trimmed.match(/^(\d+(?:\.\d+)?)px$/);
  return m ? parseFloat(m[1]) : null;
};

const minPaddingPx = (val) => {
  const parts = val.trim().split(/\s+/).map(parsePx).filter((n) => n !== null);
  return parts.length ? Math.min(...parts) : null;
};

const multiRowSelectors = [
  '.callout',
  '.markdown-rendered pre',
  '.modal',
  '.prompt',
  '.menu',
  '.suggestion-container',
  '.nav-file-title',
  '.nav-folder-title',
  '.tree-item-self',
  '.markdown-embed',
  '.suggestion-item',
];

let geometryViolations = 0;
const ruleRe = /([^{}]+)\{([^{}]+)\}/g;
for (const file of srcFiles) {
  const text = readFileSync(join(srcDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, rawSel, body] of text.matchAll(ruleRe)) {
    const sel = rawSel.trim().replace(/\s+/g, ' ');
    const rMatch = body.match(/border-radius\s*:\s*([^;]+);/);
    if (!rMatch) continue;
    const radius = parsePx(rMatch[1]);
    if (radius === null) continue;

    // Ban capsule/pill radius on multi-row containers
    if (radius >= 99) {
      const hitMultiRow = multiRowSelectors.some((s) => sel.includes(s));
      if (hitMultiRow) {
        geometryViolations++;
        fail(`src/${file}: capsule radius (${radius}px) forbidden on multi-row container "${sel}"`);
      }
      continue;
    }

    // Check optical corner clearance when explicit padding is present on a rounded container
    const pMatch = body.match(/(?:^|;)\s*padding\s*:\s*([^;]+);/);
    if (pMatch && radius >= 6) {
      const minPad = minPaddingPx(pMatch[1]);
      const required = Math.ceil(0.293 * radius + 4.2);
      if (minPad !== null && minPad < required) {
        // Ignore single-line horizontal controls (tabs/buttons/inputs with explicit height <= 40px or top/bottom 4-6px)
        const isCompactSingleLine =
          sel.includes('workspace-tab-header') ||
          sel.includes('input[') ||
          sel.includes('select.dropdown') ||
          sel.includes('menu-item') ||
          sel.includes('nav-file-title') ||
          sel.includes('nav-folder-title') ||
          sel.includes('tree-item-self');
        if (!isCompactSingleLine) {
          geometryViolations++;
          fail(`src/${file}: "${sel}" padding (${minPad}px) < optical clearance ${required}px for radius ${radius}px`);
        }
      }
    }
  }
}
if (geometryViolations === 0) pass('optical corner clearance & multi-row capsule ban');

// 6. Single-owner nested-framing lint
const readingElementsCss = readFileSync(join(srcDir, '03-reading-elements.css'), 'utf8');
for (const requiredSelector of ['.markdown-rendered .callout pre', 'blockquote .callout', '.markdown-embed .markdown-embed-content']) {
  if (!readingElementsCss.includes(requiredSelector)) {
    fail(`src/03-reading-elements.css: missing single-owner nested reset for "${requiredSelector}"`);
  }
}
const basePreIdx = readingElementsCss.indexOf('.markdown-rendered pre {');
const nestedPreIdx = readingElementsCss.indexOf('.markdown-rendered .callout pre');
if (basePreIdx !== -1 && nestedPreIdx !== -1 && nestedPreIdx < basePreIdx) {
  fail('src/03-reading-elements.css: nested .callout pre reset must appear after base .markdown-rendered pre rule');
}
if (!failures.some((f) => f.includes('nested'))) {
  pass('single-owner nested-framing resets present & ordered after base rules');
}

// 7. Style Settings YAML header validation
const settingsMatch = actualCss.match(/\/\*\s*@settings([\s\S]*?)\*\//);
if (!settingsMatch) {
  fail('theme.css: missing /* @settings ... */ Style Settings block');
} else {
  const yaml = settingsMatch[1];
  const hasName = new RegExp(`^name:\\s*${manifest.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm').test(yaml);
  const hasId = /^id:\s*yomi-reading\s*$/m.test(yaml);
  const ids = [...yaml.matchAll(/^\s*-\s+id:\s*([a-z0-9-]+)\s*$/gm)].map((m) => m[1]);
  const types = [...yaml.matchAll(/^\s+type:\s*([a-z-]+)\s*$/gm)].map((m) => m[1]);
  const validTypes = new Set(['heading', 'class-toggle', 'class-select']);

  if (!hasName) fail('Style Settings: name must match manifest.json name');
  if (!hasId) fail('Style Settings: id must be yomi-reading');
  if (ids.length < 10) fail(`Style Settings: expected >= 10 entries, found ${ids.length}`);
  if (new Set(ids).size !== ids.length) fail('Style Settings: duplicate setting ids found');
  for (const t of types) {
    if (!validTypes.has(t)) fail(`Style Settings: unexpected type "${t}"`);
  }
  for (const stableVal of ['yomi-width-article', 'yomi-leading-article', 'yomi-font-sans']) {
    if (!yaml.includes(`value: ${stableVal}`)) {
      fail(`Style Settings: stable option value "${stableVal}" must remain present so saved user settings never render a blank dropdown`);
    }
  }
  if (!failures.some((f) => f.startsWith('Style Settings:'))) {
    pass(`Style Settings metadata valid (${ids.length} entries, 0 duplicate ids, stable option values preserved)`);
  }
}

// 8. Minimal reading baseline & frosted sidebar split invariants
if (palette.typography.measure !== '600px') {
  fail(`Minimal baseline: typography.measure expected "600px", got "${palette.typography.measure}"`);
}
if (palette.typography.bodySize !== '17px') {
  fail(`Minimal baseline: typography.bodySize expected "17px", got "${palette.typography.bodySize}"`);
}
if (palette.typography.lineHeight !== 1.75) {
  fail(`Minimal baseline: typography.lineHeight expected 1.75 (~30px @ 17px), got ${palette.typography.lineHeight}`);
}
if (!actualCss.includes('body:not(.yomi-width-full) .markdown-preview-view .markdown-preview-sizer') ||
    !actualCss.includes('body:not(.yomi-width-full) .markdown-source-view.mod-cm6 .cm-sizer')) {
  fail('Minimal baseline: reading column width must apply unconditionally to Reading View and Live Preview even when readableLineLength is off');
}
if (!actualCss.includes('body.is-translucent .workspace-split.mod-root') || !actualCss.includes('--workspace-background-translucent:')) {
  fail('Minimal baseline: must keep main reading pane (.mod-root) opaque while preserving native macOS translucency on sidebars');
}
if (actualCss.includes('body.is-translucent .workspace-split.mod-left-split')) {
  fail('Minimal baseline: do not force opaque fill onto body.is-translucent .workspace-split.mod-left-split (kills frosted glass sidebar)');
}
if (!actualCss.includes('body:not(.yomi-font-obsidian)')) {
  fail('Minimal baseline: must enforce Minimal sans font stack unless user picks Obsidian default');
}
if (!failures.some((f) => f.startsWith('Minimal baseline:'))) {
  pass('Minimal reading baseline & frosted-sidebar split invariants (600px solid reading sheet + native translucent sidebar + 17px/1.75 bilingual typography)');
}

// 9. Quiet link underline invariants (dim rest opacity, dotted style, Live Preview coverage)
for (const [mode, m] of Object.entries(palette.modes)) {
  if (typeof m.linkUnderlineAlpha !== 'number' || m.linkUnderlineAlpha > 0.32) {
    fail(`Link underline (${mode}): linkUnderlineAlpha must be <= 0.32 for quiet rest emphasis, got ${m.linkUnderlineAlpha}`);
  }
}
if (!actualCss.includes('text-decoration-style: dotted;') || !actualCss.includes('.cm-s-obsidian .cm-underline')) {
  fail('Link underline: expected dotted underline style covering both Reading View and Live Preview (.cm-underline)');
}
if (!failures.some((f) => f.startsWith('Link underline'))) {
  pass('quiet link underline invariants (dim <= 0.32 alpha, dotted default style, Live Preview .cm-underline covered)');
}

// 10. Unified whole-app surface invariants
const requiredAppSelectors = [
  '.workspace-tab-header-inner-close-button',
  '.copy-code-button',
  '.modal.mod-settings',
  '.vertical-tab-header',
  '.search-result-file-matches',
  '.popover.hover-popover',
  '.notice',
  '.tooltip',
];
const missingApp = requiredAppSelectors.filter((sel) => !actualCss.includes(sel));
if (missingApp.length) {
  fail(`Unified app surfaces: missing styling for ${missingApp.join(', ')}`);
} else {
  pass(`unified whole-app interface surfaces (${requiredAppSelectors.length}/${requiredAppSelectors.length} present)`);
}

// 11. Text selection highlight invariants (Obsidian native accent HSL default + monochrome option)
if (!actualCss.includes('--yomi-obsidian-selection: hsla(var(--accent-h)') ||
    !actualCss.includes('--text-selection: var(--yomi-obsidian-selection);') ||
    !actualCss.includes('.cm-selectionLayer .cm-selectionBackground') ||
    actualCss.includes('color-mix(in srgb, Highlight')) {
  fail('Text selection: expected Obsidian native accent HSL default (not broken Electron Highlight color-mix) and CM6 selectionLayer coverage');
} else {
  pass('text selection highlight invariants (Obsidian native accent HSL default + CM6 selectionLayer covered)');
}

// 12. Obsidian 1.16 Settings, dropdown, button, and search-input native clearance invariants
if (!actualCss.includes('--dropdown-padding-end: 34px;') || !actualCss.includes('--dropdown-icon-background: transparent;')) {
  fail('Settings/Controls UI: must configure native --dropdown-padding-end (>= 34px) and transparent --dropdown-icon-background so dropdown text never overlaps the chevron');
}
if (!actualCss.includes('--setting-items-divider-width: 0px;') || !actualCss.includes('--input-padding:')) {
  fail('Settings/Controls UI: must configure native Obsidian 1.16 --setting-items-divider-width and --input-padding tokens');
}
if (/\.setting-item\s*\{[^}]*padding:\s*16px\s+0\s*;/.test(actualCss)) {
  fail('Settings UI: .setting-item must never zero horizontal padding on rounded setting cards');
}
if (!actualCss.includes('.setting-items > .setting-item')) {
  fail('Settings UI: missing single-owner grouped reset for .setting-items > .setting-item');
}
// Whole-class lint: forbid raw padding overrides on Obsidian icon-bearing controls & sidebar tree rows
const forbiddenPaddingTargets = [
  'select.dropdown',
  '.dropdown',
  '.combobox-button',
  "input[type='search']",
  "input[type='text']",
  "input[type='date']",
  "input[type='number']",
  '.search-input-container input',
  '.nav-file-title',
  '.nav-folder-title',
  '.tree-item-self',
];
for (const file of srcFiles) {
  const text = readFileSync(join(srcDir, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, rawSel, body] of text.matchAll(ruleRe)) {
    const sel = rawSel.trim().replace(/\s+/g, ' ');
    if (!/(?:^|;)\s*padding(?:-(?:inline|left|right|top|bottom|block)(?:-(?:start|end))?)?\s*:/.test(body)) continue;
    for (const target of forbiddenPaddingTargets) {
      if (sel.includes(target)) {
        fail(`Controls UI (src/${file}): never set raw padding on "${sel}" (clobbers Obsidian native icon/chevron/clear-button clearance; use --input-padding / --dropdown-padding-* tokens instead)`);
      }
    }
  }
}
if (!failures.some((f) => f.startsWith('Settings') || f.startsWith('Controls UI'))) {
  pass('Obsidian 1.16 native control & Settings clearance invariants (0 raw padding clobbers on dropdowns/comboboxes/search/inputs)');
}

// 13. Typography & CJK craft invariants (unified SC fonts, native smoothing, autospace, kinsoku, UI type scale)
if (!actualCss.includes('text-wrap: pretty;')) {
  fail('Typography craft: expected text-wrap: pretty on headings and prose');
}
if (!actualCss.includes('--yomi-serif-body-size: 18px;') || !actualCss.includes('--yomi-ui-xs: 11px;')) {
  fail('Typography craft: expected serif x-height compensation (18px) and tokenized micro UI type scale');
}
if (!actualCss.includes("font-family: 'Yomi CJK Sans';") || !actualCss.includes("font-family: 'Yomi CJK Serif';")) {
  fail('Typography craft: expected dedicated unicode-range @font-face rules for Yomi CJK Sans and Yomi CJK Serif');
}
if (actualCss.includes('-webkit-font-smoothing: antialiased')) {
  fail('Typography craft: avoid -webkit-font-smoothing: antialiased which thins Chinese PingFang SC strokes on dark canvas');
}
if (!actualCss.includes('text-autospace: normal;') || !actualCss.includes('text-autospace: no-autospace;') || !actualCss.includes('line-break: strict;')) {
  fail('Typography craft: expected Reading View text-autospace: normal, editor no-autospace guard, and line-break: strict');
}
if (!failures.some((f) => f.startsWith('Typography craft:'))) {
  pass('typography & CJK craft invariants (Yomi CJK Sans/Serif unicode-range, native smoothing, Reading View autospace + CM6 guard, line-break: strict, 11–14px UI scale)');
}

// 14. Third-party brand-free naming check (keep Yomi Reading free of X / Twitter / Chirp brand labels)
const brandPattern = /\b(?:x\s+articles?|twitter|chirp|lights\s+out)\b/i;
for (const rel of ['theme.css', 'tokens/palette.json', 'README.md', 'package.json', 'preview/index.html']) {
  const content = readFileSync(join(root, rel), 'utf8');
  const m = content.match(brandPattern);
  if (m) {
    fail(`Brand hygiene (${rel}): unexpected third-party brand reference "${m[0]}" — use "Minimal" or Yomi Reading naming instead`);
  }
}
if (!failures.some((f) => f.startsWith('Brand hygiene'))) {
  pass('brand hygiene (0 third-party X / Twitter / Chirp references in theme, tokens, README, or preview)');
}

if (failures.length) {
  console.error('\nChecks failed:\n  - ' + failures.join('\n  - '));
  process.exit(1);
}

console.log('\nAll Yomi Reading checks passed.');
