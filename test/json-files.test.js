'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const skipDirs = new Set(['.git', 'node_modules']);

function findJsonFiles(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) found.push(...findJsonFiles(path.join(dir, entry.name)));
    } else if (entry.name.endsWith('.json')) {
      found.push(path.join(dir, entry.name));
    }
  }
  return found;
}

const jsonFiles = findJsonFiles(root);

test('repository contains JSON files to check', () => {
  assert.ok(jsonFiles.length > 0);
});

for (const file of jsonFiles) {
  const rel = path.relative(root, file);

  test(`${rel} has no UTF-8 BOM`, () => {
    const bytes = fs.readFileSync(file);
    assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  });

  test(`${rel} is valid JSON`, () => {
    assert.doesNotThrow(() => JSON.parse(fs.readFileSync(file, 'utf8')));
  });
}

test('package.json defines real lint and test scripts', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(typeof pkg.scripts.lint, 'string');
  assert.equal(typeof pkg.scripts.test, 'string');
  assert.doesNotMatch(pkg.scripts.test, /no test specified|\|\| true|exit 0/);
});
