/**
 * What the notation page says, line by line, and rules that hold for any formula. The formulas of the second part come from
 * the grammar, so almost all of them have dice and modifiers.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { createEngine, obsidiandiceroller, random } from 'diceglot';
import { rollem } from '../src/index.ts';
import { code, engine, faces, total } from './helpers.ts';

const page = readFileSync(new URL('../docs/notation.md', import.meta.url), 'utf8');

type Dice = [sides: number, ...values: number[]][];
/** The text of the page, a formula, its dice, and the total that the text says. A die of three faces shows -1, 0 or 1 as 1, 2 or 3. */
const SAYS: [text: string, formula: string, dice: Dice, total: number][] = [
  ['| Fate dice, from -1 to 1 | `3dF` |', '3dF', [[3, 1, 1, 3]], -1],
  ['`-1d4` and `1d20 + -1`', '-1d4', [[4, 3]], -3],
  ['`-1d4` and `1d20 + -1`', '1d20 + -1', [[20, 7]], 6],
  ['| `k2` or `kh2`, `kl2` | keeps the two highest, or the two lowest |', '4d6k2', [[6, 1, 5, 3, 4]], 9],
  ['| `k2` or `kh2`, `kl2` | keeps the two highest, or the two lowest |', '4d6kh2', [[6, 1, 5, 3, 4]], 9],
  ['| `k2` or `kh2`, `kl2` | keeps the two highest, or the two lowest |', '4d6kl2', [[6, 1, 5, 3, 4]], 4],
  ['| `d2` or `dl2`, `dh2` | drops the two lowest, or the two highest |', '4d6d2', [[6, 1, 5, 3, 4]], 9],
  ['| `d2` or `dl2`, `dh2` | drops the two lowest, or the two highest |', '4d6dl2', [[6, 1, 5, 3, 4]], 9],
  ['| `d2` or `dl2`, `dh2` | drops the two lowest, or the two highest |', '4d6dh2', [[6, 1, 5, 3, 4]], 4],
  ['| `!` | explodes: one more die for each one with the largest face, and for the new ones too |', '2d6!', [[6, 6, 6, 2, 3]], 17],
  ['| `!9` | the same, for a 9 or more |', '1d10!9', [[10, 9, 10, 3]], 22],
  ['| `c9` | highlights a 9 or more. The total does not change |', '2d10c9', [[10, 9, 3]], 12],
  ['`!` comes before the ones that keep and drop: `6d10!k3`', '6d10!k3', [[10, 10, 9, 1, 2, 3, 4, 5]], 24],
  ['`2d8daro` and `3d8taro` roll all the dice again, and add them', '2d8daro', [[8, 4, 4, 2, 3]], 13],
  ['`2d8daro` and `3d8taro` roll all the dice again, and add them', '3d8taro', [[8, 4, 4, 4, 2, 3, 2]], 19],
  ['from two on: `5d8aro`', '5d8aro', [[8, 1, 1, 1, 1, 1, 2, 3, 2, 2, 2]], 16],
  ['`5d6++1` is worth 5 more than `5d6`', '5d6++1', [[6, 1, 2, 3, 4, 5]], 20],
  ['| Something for each die | `5d6++1`, `3d10--2` |', '3d10--2', [[10, 5, 6, 7]], 12],
  ['What is on the right is rolled once, and is the same for all the dice', '2d6++1d4', [[6, 1, 2], [4, 3]], 9],
  ['count the dice that are at a value or above it, and at a value or below it', '7d10>>8', [[10, 8, 7, 9, 1, 10, 2, 3]], 3],
  ['count the dice that are at a value or above it, and at a value or below it', '7d10<<2', [[10, 8, 7, 9, 1, 10, 2, 3]], 2],
  ['`(5d6++1)>>6` compares each die after the 1 is added, with or without the parentheses', '(5d6++1)>>6', [[6, 4, 5, 6, 1, 2]], 2],
  ['`(5d6++1)>>6` compares each die after the 1 is added, with or without the parentheses', '5d6++1>>6', [[6, 4, 5, 6, 1, 2]], 2],
  ['such as `(2d6 + 3d8)>>5`', '(2d6 + 3d8)>>5', [[6, 5, 4], [8, 8, 1, 5]], 3],
  ['**`B4`** counts the 4 or more of four dice of six faces, `G4` the 3 or more, and `W4` the 2 or more', 'B4', [[6, 1, 2, 3, 4]], 1],
  ['**`B4`** counts the 4 or more of four dice of six faces, `G4` the 3 or more, and `W4` the 2 or more', 'G4', [[6, 1, 2, 3, 4]], 2],
  ['**`B4`** counts the 4 or more of four dice of six faces, `G4` the 3 or more, and `W4` the 2 or more', 'W4', [[6, 1, 2, 3, 4]], 3],
  ['With a `!` at the end, the dice explode', 'W2!', [[6, 6, 1, 3]], 2],
  ['A comparison is worth 1 when it is true, and 0 when it is not', '1d20 + 3 >= 12', [[20, 9]], 1],
  ['A comparison is worth 1 when it is true, and 0 when it is not', '1d20 + 3 >= 12', [[20, 8]], 0],
  ['Write `(7d10>>8) + 2`', '(7d10>>8) + 2', [[10, 8, 7, 9, 1, 10, 2, 3]], 5],
  ['a plain `+` or `-` is fine: `5d6++1+2`', '5d6++1+2', [[6, 1, 2, 3, 4, 5]], 22],
  ['Write `5d6 + 1 [fire]`', '5d6 + 1 [fire]', [[6, 1, 2, 3, 4, 5]], 16],
  ['It keeps its fraction: `7 / 2` is 3.5', '7 / 2', [], 3.5],
  ['| The die that a `!` brings | It can explode too |', '1d6!', [[6, 6, 6, 1]], 13],
  ['All of them stay, and all of them leave', '1d6kh2', [[6, 4]], 4],
  ['All of them stay, and all of them leave', '1d6dl2', [[6, 4]], 0],
  ['It goes on until the dice are different', '2d6aro', [[6, 1, 1, 2, 2, 3, 4]], 13],
];

test('each value that the page says is the one of the notation', () => {
  for (const [text, formula, dice, expected] of SAYS) {
    assert.ok(page.includes(text), `the page does not say: ${text}`);
    assert.equal(total(formula, dice), expected, `${formula}: ${text}`);
  }
  assert.ok(page.includes('`4#1d20+2` gives four totals'));
  assert.deepEqual(engine.roll('4#1d20+2', { random: faces([20, 1, 2, 3, 4]) }).totals, [3, 4, 5, 6]);
});

test('each formula that the page says that is refused is refused', () => {
  const refused = page.split('\n## What is refused\n')[1].split('\n## ')[0];
  for (const formula of ['7d10>>8 + 2', '5d6++1*2', '2d6 + 5d6++1', '(5d6 + 1)>>4', '5d6 k3', '5d6 K3', '1 d 20', '1d20 B4', '5d6 [fire] + 1', '4d6 [fire] 2d6 [cold]']) {
    assert.ok(refused.includes(`\`${formula}\``), formula);
    assert.notEqual(code(formula), null, formula);
  }
  for (const formula of ['(1d20 >= 12) * 2', '1D20', '4d6KH3']) {
    assert.ok(page.includes(`\`${formula}\``), formula);
    assert.notEqual(code(formula), null, formula);
  }
  assert.ok(page.includes('| `aro` with one die | It is refused'));
  assert.notEqual(code('1d6aro'), null);
});

test('the error of a formula of another notation says which one reads it', () => {
  const got = createEngine({ notation: [rollem, obsidiandiceroller] }).tryRoll('1d66%');
  assert.equal(!got.ok && got.otherNotation, 'obsidiandiceroller');
});

test('a modifier of a program cannot have the name of one of the notation', () => {
  const triple = { takes: 'nothing', apply: () => undefined } as never;
  for (const name of ['kh', 'ns', 'daro']) assert.throws(() => engine.with({ modifiers: { add: { [name]: triple } } }).tryRoll('1d6'), /as modifiers of the notation|cannot be a modifier name/, name);
});

test('the dice on the two sides of an operator give the highlight', () => {
  const highlight = (formula: string, ...dice: Dice): string | null => engine.roll(formula, { random: faces(...dice) }).highlight;
  assert.equal(highlight('2d4++1d20', [4, 2, 3], [20, 20]), 'max');
  assert.equal(highlight('2d4++1d20', [4, 2, 4], [20, 9]), 'max');
  assert.equal(highlight('2d4++1d20', [4, 2, 3], [20, 9]), null);
});

test('a roll of Burning Wheel shows the dice from the highest to the lowest', () => {
  assert.equal(engine.roll('B4', { random: faces([6, 1, 6, 4, 6]) }).breakdown, '[6*, 6*, 4*, 1]');
});

const draw = random.seeded('rollem', 'mulberry32');
const int = (from: number, to: number): number => from + Math.floor(draw.next() * (to - from + 1));
const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];

function dice(): string {
  const count = int(1, 6);
  const sides = pick([4, 6, 8, 20]);
  if (count > 1 && int(1, 12) === 1) return `${count}d${sides}aro`;
  const explodes = pick(['', '', '!', `!${sides - 1}`]);
  return `${count}d${sides}${explodes}${pick(['', '', `k${int(1, count)}`, `kl${int(1, count)}`, `d${int(1, count)}`, `dh${int(1, count)}`, `c${int(2, sides)}`])}${pick(['', '', '', 'ns'])}`;
}
const pool = (): string => pick([() => `${dice()}>>${int(2, 6)}`, () => `${dice()}<<${int(1, 4)}`, () => `${dice()}++${int(1, 3)}`, () => `(${dice()} + ${dice()})>>${int(2, 6)}`, () => `${dice()}--1>>${int(2, 6)}`])();
const value = (depth: number): string =>
  pick([dice, dice, dice, () => String(int(1, 12)), () => `${int(1, 4)}dF`, () => pick(['B', 'G', 'W']) + int(1, 5) + pick(['', '!']), () => `(${pool()})`, () => (depth > 2 ? 'd20' : `(${sum(depth + 1)})`)])();
function sum(depth = 0): string {
  let text = value(depth);
  for (let left = pick([0, 1, 1, 2]); left > 0; left--) text += pick([' + ', ' - ', ' * ', '+', '-']) + value(depth);
  return text;
}

test('the rules that hold for any formula', async () => {
  const seen = new Set<string>();
  let wrong = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const text = pick([() => pool(), () => sum(), () => sum(), () => `${sum()} / 3`, () => `${sum()} >= 10`, () => `${int(2, 4)}#${sum()}`, () => `${sum()} stealth`])();
    seen.add(text);
    const options = { random: random.seeded(seed, 'mulberry32') };
    assert.equal(code(text, options), null, text);
    const first = engine.roll(text, { random: random.seeded(seed, 'mulberry32') });
    const same = (other: typeof first, what: string): void => assert.deepEqual([other.total, other.totals, other.breakdown, other.highlight], [first.total, first.totals, first.breakdown, first.highlight], `${what}: ${text} (${seed})`);
    same(engine.roll(text, { random: random.sequence(first.draws) }), 'the same numbers give the same roll');
    if (seed % 10 === 0) same(await engine.rollAsync(text, { random: random.seeded(seed, 'mulberry32') }), 'rollAsync gives what roll gives');
    const again = engine.roll(engine.edit(first), { random: random.sequence([]) });
    assert.deepEqual(again.totals, first.totals, `an edit that changes nothing keeps the dice: ${text} (${seed})`);
    // One character less: the error, when there is one, points inside the text.
    const at = int(0, text.length - 1);
    const cut = text.slice(0, at) + text.slice(at + 1);
    const got = engine.tryRoll(cut, options);
    if (got.ok) continue;
    wrong++;
    const { pos } = got.error.vars as { pos?: number };
    assert.ok(pos === undefined || (pos >= 1 && pos <= cut.length + 1), `${cut}: the place is ${pos}`);
  }
  assert.ok(seen.size > 2500 && wrong > 300, `${seen.size} different formulas, and ${wrong} errors`);
});

test('the dice that one modifier keeps are the ones that another drops, and each die is in one of two counts', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const count = int(2, 8);
    const kept = int(1, count - 1);
    const roll = (modifier: string): number => engine.roll(`${count}d6${modifier}`, { random: random.seeded(seed, 'mulberry32') }).total ?? NaN;
    assert.equal(roll(`kh${kept}`) + roll(`dh${kept}`), roll(''), `${count}d6, ${kept}`);
    assert.equal(roll(`kl${kept}`) + roll(`dl${kept}`), roll(''), `${count}d6, ${kept}`);
    assert.equal(roll('>>4') + roll('<<3'), count, `${count}d6`);
    assert.equal(roll('++2'), roll('') + 2 * count, `${count}d6`);
  }
});
