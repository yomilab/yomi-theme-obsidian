#!/usr/bin/env node
// Builds, validates, and syncs Yomi Reading (manifest.json + theme.css) to the
// active local Obsidian vault(s) so changes are immediately live for verification.
//
// Usage:
//   npm run sync:obsidian                    # build + check + sync + activate on open vault(s)
//   node scripts/sync-obsidian.mjs --vault /path/to/vault
//   node scripts/sync-obsidian.mjs --all     # sync to every registered vault
//   node scripts/sync-obsidian.mjs --no-activate --no-build

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { root } from './build.mjs';

export function defaultObsidianConfigPath(home = homedir(), platform = process.platform) {
  if (platform === 'darwin') {
    return join(home, 'Library', 'Application Support', 'obsidian', 'obsidian.json');
  }
  if (platform === 'win32') {
    return join(process.env.APPDATA || join(home, 'AppData', 'Roaming'), 'obsidian', 'obsidian.json');
  }
  return join(home, '.config', 'obsidian', 'obsidian.json');
}

export function resolveTargetVaults({
  vaultArg = null,
  envVault = process.env.OBSIDIAN_VAULT || null,
  configPath = defaultObsidianConfigPath(),
  syncAll = false,
} = {}) {
  const explicit = vaultArg || envVault;
  if (explicit) {
    if (!existsSync(explicit)) {
      throw new Error(`Obsidian vault path does not exist: ${explicit}`);
    }
    return [explicit];
  }

  if (!existsSync(configPath)) {
    throw new Error(
      `Obsidian config not found at ${configPath}. Pass --vault <path> or set OBSIDIAN_VAULT.`
    );
  }

  const parsed = JSON.parse(readFileSync(configPath, 'utf8'));
  const entries = Object.values(parsed.vaults || {}).filter(
    (v) => v && typeof v.path === 'string' && existsSync(v.path)
  );

  if (!entries.length) {
    throw new Error('No existing Obsidian vaults found in obsidian.json. Pass --vault <path>.');
  }

  if (syncAll) {
    return entries.map((v) => v.path);
  }

  const openVaults = entries.filter((v) => v.open === true);
  if (openVaults.length) {
    return openVaults.map((v) => v.path);
  }

  entries.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return [entries[0].path];
}

function writeAtomic(filePath, content) {
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tmp, content);
  renameSync(tmp, filePath);
}

export function syncThemeToVault(vaultPath, { repoRoot = root, activate = true } = {}) {
  const manifestRaw = readFileSync(join(repoRoot, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  const themeCss = readFileSync(join(repoRoot, 'theme.css'), 'utf8');

  const obsidianDir = join(vaultPath, '.obsidian');
  const themeDir = join(obsidianDir, 'themes', manifest.name);
  mkdirSync(themeDir, { recursive: true });

  writeAtomic(join(themeDir, 'manifest.json'), manifestRaw);
  writeAtomic(join(themeDir, 'theme.css'), themeCss);

  let activationStatus = 'skipped';
  const appearancePath = join(obsidianDir, 'appearance.json');
  let customFontNotice = null;

  if (existsSync(appearancePath)) {
    const appearance = JSON.parse(readFileSync(appearancePath, 'utf8'));
    if (appearance.textFontFamily && appearance.textFontFamily.trim()) {
      customFontNotice = appearance.textFontFamily.trim();
    }
    if (activate) {
      if (appearance.cssTheme === manifest.name) {
        activationStatus = 'already-active';
      } else {
        appearance.cssTheme = manifest.name;
        writeAtomic(appearancePath, JSON.stringify(appearance, null, 2) + '\n');
        activationStatus = 'activated';
      }
    }
  } else if (activate) {
    writeAtomic(appearancePath, JSON.stringify({ cssTheme: manifest.name }, null, 2) + '\n');
    activationStatus = 'activated';
  }

  return {
    vaultPath,
    themeName: manifest.name,
    version: manifest.version,
    themeDir,
    bytes: Buffer.byteLength(themeCss, 'utf8'),
    activationStatus,
    customFontNotice,
  };
}

function parseArgs(argv) {
  const opts = { vaultArg: null, syncAll: false, activate: true, build: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--vault' && argv[i + 1]) {
      opts.vaultArg = argv[++i];
    } else if (a === '--all') {
      opts.syncAll = true;
    } else if (a === '--no-activate') {
      opts.activate = false;
    } else if (a === '--no-build') {
      opts.build = false;
    } else if (a === '--help' || a === '-h') {
      console.log(
        'Usage: node scripts/sync-obsidian.mjs [--vault <path>] [--all] [--no-activate] [--no-build]'
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${a}`);
    }
  }
  return opts;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.build) {
      execFileSync(process.execPath, [join(root, 'scripts/build.mjs')], { stdio: 'inherit' });
      execFileSync(process.execPath, [join(root, 'scripts/check.mjs')], { stdio: 'inherit' });
    }

    const vaults = resolveTargetVaults({ vaultArg: opts.vaultArg, syncAll: opts.syncAll });
    for (const vaultPath of vaults) {
      const res = syncThemeToVault(vaultPath, { repoRoot: root, activate: opts.activate });
      console.log(
        `Synced ${res.themeName} v${res.version} (${res.bytes} bytes) -> ${res.themeDir} [${res.activationStatus}]`
      );
      if (res.customFontNotice) {
        console.log(
          `  Note: vault appearance.json sets textFontFamily ("${res.customFontNotice.slice(0, 48)}${res.customFontNotice.length > 48 ? '...' : ''}"), which overrides Obsidian theme text fonts unless cleared in Appearance -> Font.`
        );
      }
    }
  } catch (err) {
    console.error('Obsidian sync failed:', err.message);
    process.exit(1);
  }
}
