#!/usr/bin/env node
// Validates Obsidian Community Theme manifest invariants.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = join(root, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

const errors = [];
const semver = /^\d+\.\d+\.\d+$/;

for (const key of ['name', 'version', 'minAppVersion', 'author', 'authorUrl']) {
  if (typeof manifest[key] !== 'string' || !manifest[key].trim()) {
    errors.push(`manifest.json: "${key}" must be a non-empty string`);
  }
}

if (typeof manifest.version === 'string' && !semver.test(manifest.version)) {
  errors.push(`manifest.json: "version" ("${manifest.version}") must be semver (x.y.z)`);
}

if (typeof manifest.minAppVersion === 'string' && !semver.test(manifest.minAppVersion)) {
  errors.push(`manifest.json: "minAppVersion" ("${manifest.minAppVersion}") must be semver (x.y.z)`);
}

if (typeof manifest.authorUrl === 'string' && !/^https:\/\//.test(manifest.authorUrl)) {
  errors.push(`manifest.json: "authorUrl" ("${manifest.authorUrl}") must be an https:// URL`);
}

if (errors.length) {
  console.error('Manifest check failed:\n  ' + errors.join('\n  '));
  process.exit(1);
}

console.log(`Manifest OK: ${manifest.name} v${manifest.version} (minAppVersion ${manifest.minAppVersion})`);
