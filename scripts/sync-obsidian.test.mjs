import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveTargetVaults, syncThemeToVault } from './sync-obsidian.mjs';
import { root } from './build.mjs';

function makeTempDir() {
  return mkdtempSync(join(tmpdir(), 'yomi-reading-sync-test-'));
}

test('resolveTargetVaults prefers open vaults over recent closed vaults', () => {
  const dir = makeTempDir();
  try {
    const openVault = join(dir, 'vault-open');
    const closedVault = join(dir, 'vault-closed');
    mkdirSync(openVault);
    mkdirSync(closedVault);

    const cfgPath = join(dir, 'obsidian.json');
    writeFileSync(
      cfgPath,
      JSON.stringify({
        vaults: {
          a: { path: closedVault, ts: 2000 },
          b: { path: openVault, ts: 1000, open: true },
        },
      })
    );

    assert.deepEqual(resolveTargetVaults({ envVault: null, configPath: cfgPath }), [openVault]);
    assert.deepEqual(
      resolveTargetVaults({ envVault: null, configPath: cfgPath, syncAll: true }).sort(),
      [closedVault, openVault].sort()
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('syncThemeToVault copies manifest + theme.css and activates cssTheme without losing settings', () => {
  const dir = makeTempDir();
  try {
    const vault = join(dir, 'my-vault');
    const obsidianDir = join(vault, '.obsidian');
    mkdirSync(obsidianDir, { recursive: true });
    writeFileSync(
      join(obsidianDir, 'appearance.json'),
      JSON.stringify({ theme: 'obsidian', baseFontSize: 17, cssTheme: 'Minimal', showRibbon: false }, null, 2)
    );

    const result = syncThemeToVault(vault, { repoRoot: root, activate: true });
    assert.equal(result.themeName, 'Yomi Reading');
    assert.equal(result.activationStatus, 'activated');

    const syncedManifest = JSON.parse(readFileSync(join(result.themeDir, 'manifest.json'), 'utf8'));
    assert.equal(syncedManifest.name, 'Yomi Reading');

    const syncedCss = readFileSync(join(result.themeDir, 'theme.css'), 'utf8');
    const sourceCss = readFileSync(join(root, 'theme.css'), 'utf8');
    assert.equal(syncedCss, sourceCss);

    const updatedAppearance = JSON.parse(readFileSync(join(obsidianDir, 'appearance.json'), 'utf8'));
    assert.equal(updatedAppearance.cssTheme, 'Yomi Reading');
    assert.equal(updatedAppearance.baseFontSize, 17);
    assert.equal(updatedAppearance.showRibbon, false);
    assert.equal(updatedAppearance.theme, 'obsidian');

    // Second run reports already-active
    const second = syncThemeToVault(vault, { repoRoot: root, activate: true });
    assert.equal(second.activationStatus, 'already-active');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('syncThemeToVault respects activate: false without modifying appearance.json', () => {
  const dir = makeTempDir();
  try {
    const vault = join(dir, 'my-vault');
    const obsidianDir = join(vault, '.obsidian');
    mkdirSync(obsidianDir, { recursive: true });
    const original = JSON.stringify({ cssTheme: 'Things' }, null, 2);
    writeFileSync(join(obsidianDir, 'appearance.json'), original);

    const result = syncThemeToVault(vault, { repoRoot: root, activate: false });
    assert.equal(result.activationStatus, 'skipped');
    assert.equal(readFileSync(join(obsidianDir, 'appearance.json'), 'utf8'), original);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
