// The documentation is tested: the code of the README gives what it says, the formulas of the notation page are read or
// refused as it says, and the links to files of the package point to something.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as diceglot from 'diceglot';
import { rollem } from '../src/index.ts';
import { code, engine } from './helpers.ts';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(resolve(ROOT, file), 'utf8');
const files = ['README.md', 'CHANGELOG.md', ...readdirSync(resolve(ROOT, 'docs')).map((file) => `docs/${file}`)];
const inCode = (text: string) => [...text.matchAll(/`([^`]+)`/g)].map(([, found]) => found);
const page = read('docs/notation.md');
/** The text of a part of the page, up to the next title. */
const part = (title: string) => page.split(`\n## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
/** The formulas in the second column of a table, or in the first one. */
const column = (text: string, index: number) => text.split('\n').filter((line) => line.startsWith('|')).flatMap((line) => inCode(line.split('|')[index]));

test('the code of the README runs, and gives the values it says', () => {
  const [, block] = /```ts\n([\s\S]*?)```/.exec(read('README.md')) ?? [];
  let checked = 0;
  // The example has no types, so it is JavaScript once the imports are out.
  const body = block.replace(/^import .*$/gm, '').replace(/^(.+?); \/\/ → (.+)$/gm, 'equal($1, $2);');
  const equal = (actual: unknown, expected: unknown) => (checked++, assert.deepEqual(actual, expected));
  new Function('createEngine', 'random', 'rpgdiceroller', 'rollem', 'equal', body)(diceglot.createEngine, diceglot.random, diceglot.rpgdiceroller, rollem, equal);
  assert.equal(checked, 2);
});

test('the formulas at the top of the README are read', () => {
  const formulas = inCode(read('README.md').split('\n\n')[1]);
  assert.equal(formulas.length, 4);
  for (const formula of formulas) assert.equal(code(formula), null, formula);
});

test('the formulas of the notation page are read', () => {
  const formulas = column(part('A formula'), 2);
  assert.ok(formulas.length > 14);
  for (const formula of formulas) assert.equal(code(formula), null, formula);
  const modifiers = column(part('Modifiers'), 1);
  assert.ok(modifiers.length > 8);
  for (const name of modifiers) assert.equal(code(`6d10${name}`), null, name);
  for (const formula of ['6d10!k3', '2d8daro', '3d8taro', '5d8aro', '(5d6++1)>>6', '(2d6 + 3d8)>>5', '(7d10>>8) + 2', '5d6++1+2', '1d20 \\d20 of my brother', '1d1']) {
    assert.ok(page.includes(`\`${formula}\``), formula);
    assert.equal(code(formula), null, formula);
  }
});

test('what the page says that is refused is refused', () => {
  for (const formula of ['7d10>>8 + 2', '5d6++1*2', '2d6 + 5d6++1', '(5d6 + 1)>>4', '5d6 k3', '(1d20 >= 12) * 2']) {
    assert.ok(page.includes(`\`${formula}\``), formula);
    assert.notEqual(code(formula), null, formula);
  }
});

test('the values that the page gives are right', () => {
  assert.equal(engine.roll('7 / 2').total, 3.5);
  assert.equal(engine.roll('4#1d20+2').totals?.length, 4);
});

test('every link to a file, or to a part of a page, points to something', () => {
  for (const file of files) {
    for (const [, target] of read(file).matchAll(/\]\((?!https?:)([^)]+)\)/g)) {
      const [path, anchor] = target.split('#');
      const to = path ? resolve(ROOT, dirname(file), path) : resolve(ROOT, file);
      assert.ok(existsSync(to), `${file}: ${target}`);
      if (anchor) assert.ok([...readFileSync(to, 'utf8').matchAll(/^#+ (.+)$/gm)].some(([, title]) => title.toLowerCase().replace(/ /g, '-') === anchor), `${file}: ${target}`);
    }
  }
});
