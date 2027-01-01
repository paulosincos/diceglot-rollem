// The expected totals are worked out by hand, from what the public documentation of Rollem says.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createEngine, random, rpgdiceroller } from 'diceglot';
import { rollem } from '../src/index.ts';
import { code, engine, faces, total } from './helpers.ts';

type Dice = [number, ...number[]][];
type Case = [formula: string, dice: Dice, total: number];
const all = (cases: Case[]) => {
  for (const [formula, dice, expected] of cases) assert.equal(total(formula, dice), expected, formula);
};
const roll = (formula: string, ...dice: Dice) => engine.roll(formula, { random: faces(...dice) });
const error = (formula: string) => {
  const result = engine.tryRoll(formula);
  return result.ok ? '' : result.error.text;
};

test('calculations, with the usual precedence', () => {
  all([
    ['2d8 + 1d6 + 3', [[8, 2, 7], [6, 4]], 16],
    ['2d8-1d6', [[8, 2, 7], [6, 4]], 5],
    ['50+50', [], 100],
    ['2 + 3 * 4', [], 14],
    ['(2 + 3) * 4', [], 20],
    ['10 - 3 - 2', [], 5],
    ['7 / 2', [], 3.5],
    ['d12', [[12, 9]], 9],
    ['0d6 + 2', [], 2],
  ]);
  assert.equal(code('1 / 0'), 'divZero');
});

test('the dice show from the highest to the lowest, and `ns` leaves them as they fell', () => {
  assert.equal(roll('4d6', [6, 2, 5, 1, 4]).text, '4d6 = [5, 4, 2, 1] = 12');
  assert.equal(roll('4d6ns', [6, 2, 5, 1, 4]).text, '4d6ns = [2, 5, 1, 4] = 12');
  assert.equal(roll('2d6!ns', [6, 2, 6, 3]).text, '2d6!ns = [2, 6!, 3] = 11');
  assert.equal(roll('4d6nsd1', [6, 2, 5, 1, 4]).text, '4d6nsd1 = [2, 5, 1d, 4] = 11');
});

test('explosions', () => {
  all([
    ['2d6!', [[6, 6, 3], [6, 6], [6, 2]], 17],
    ['1d6!', [[6, 5]], 5],
    // The number is the lowest value that explodes.
    ['2d6!5', [[6, 5, 1], [6, 6], [6, 2]], 14],
    ['d10!9', [[10, 9, 4]], 13],
    ['3d6!k2', [[6, 6, 3, 1], [6, 5]], 11],
    ['3d6!d1', [[6, 6, 3, 1], [6, 5]], 14],
  ]);
});

test('keep and drop', () => {
  all([
    ['4d6d1', [[6, 2, 5, 1, 4]], 11],
    ['4d6dl2', [[6, 2, 5, 1, 4]], 9],
    ['4d6dh1', [[6, 2, 5, 1, 4]], 7],
    ['4d6k3', [[6, 2, 5, 1, 4]], 11],
    ['4d6kh1', [[6, 2, 5, 1, 4]], 5],
    ['4d6kl2', [[6, 2, 5, 1, 4]], 3],
    ['d20k1', [[20, 7]], 7],
    ['2d6d5', [[6, 2, 5]], 0],
    ['2d6k5', [[6, 2, 5]], 7],
  ]);
});

test('per-die addition and subtraction', () => {
  all([
    ['4d6++2', [[6, 2, 5, 1, 4]], 20],
    ['4d6--1', [[6, 2, 5, 1, 4]], 8],
    ['4d6 ++ 2 -- 1', [[6, 2, 5, 1, 4]], 16],
    ['4d6++2+3', [[6, 2, 5, 1, 4]], 23],
    ['4d6--1 - 3 * 2', [[6, 2, 5, 1, 4]], 2],
    // Only the dice that are kept.
    ['4d6d1++2', [[6, 2, 5, 1, 4]], 17],
    ['2d6!++1', [[6, 6, 3], [6, 2]], 14],
    // Dice on the right are rolled once.
    ['3d6++1d4', [[6, 2, 5, 1], [4, 3]], 17],
    ['3d6--(1d4 - 1)', [[6, 2, 5, 1], [4, 3]], 2],
    ['(2d6 + 1d8)++1', [[6, 2, 5], [8, 7]], 17],
    ['(4d6++1) * 2', [[6, 2, 5, 1, 4]], 32],
    ['4dF++1', [[3, 1, 2, 3, 3]], 5],
  ]);
});

test('counts of the dice at a value or above, and at a value or below', () => {
  all([
    ['6d6>>4', [[6, 1, 2, 3, 4, 5, 6]], 3],
    ['6d6 << 2', [[6, 1, 2, 3, 4, 5, 6]], 2],
    ['4d6d1>>2', [[6, 2, 5, 1, 4]], 3],
    ['4d6kl2>>2', [[6, 2, 5, 1, 4]], 1],
    ['2d6!>>3', [[6, 6, 3], [6, 6], [6, 2]], 3],
    ['4d6>>1d6', [[6, 2, 5, 1, 4], [6, 4]], 2],
    ['4dF>>1', [[3, 1, 2, 3, 3]], 2],
    ['(4d6>>4) + 2', [[6, 2, 5, 1, 4]], 4],
    ['4d6>>4>=2', [[6, 2, 5, 1, 4]], 1],
  ]);
  // The engine marks the successes.
  assert.equal(roll('4d6>>4', [6, 2, 5, 1, 4]).text, '4d6>>4 = [5*, 4*, 2, 1] = 2');
});

test('a count sees what was added to each die, also through parentheses', () => {
  const dice: Dice = [[6, 2, 5, 1, 4]];
  all([
    ['4d6++2>>5', dice, 2],
    ['(4d6++2)>>4', dice, 3],
    ['((4d6)++2)>>4', dice, 3],
    ['(4d6++2)++1>>5', dice, 3],
    ['4d6--1<<1', dice, 2],
    ['(4d6)>>4', dice, 2],
    ['(2d6 + 2d6)>>4', dice, 2],
    ['((2d6 + 2d6)++1)>>5', dice, 2],
    ['(4d6d1++3)>>5', dice, 3],
    ['(2d6daro)>>3', [[6, 3, 3], [6, 5, 2]], 3],
  ]);
});

test('Burning Wheel', () => {
  all([
    ['B5', [[6, 1, 4, 5, 3, 6]], 3],
    ['G5', [[6, 1, 4, 5, 3, 6]], 4],
    ['W5', [[6, 1, 4, 2, 3, 6]], 4],
    ['B3!', [[6, 6, 2, 4], [6, 6], [6, 1]], 3],
    ['B3 + 1', [[6, 6, 2, 4]], 3],
  ]);
  // It is the same as what it is short for.
  for (const [short, long] of [['B4', '4d6>>4'], ['G4!', '4d6!>>3'], ['W4', '4d6>>2']]) {
    for (let seed = 0; seed < 20; seed++) assert.equal(engine.roll(short, { random: random.seeded(seed) }).total, engine.roll(long, { random: random.seeded(seed) }).total, short);
  }
});

test('Fate dice', () => {
  all([
    ['4dF', [[3, 1, 3, 3, 2]], 1],
    ['dF', [[3, 1]], -1],
    ['4dF + 2', [[3, 1, 1, 2, 2]], 0],
    ['4dFk2', [[3, 1, 3, 3, 2]], 2],
    ['2dF!', [[3, 3, 1], [3, 2]], 0],
  ]);
});

test('dice that all show the same are rolled again, and added', () => {
  all([
    ['2d6daro', [[6, 3, 5]], 8],
    ['2d6daro', [[6, 3, 3], [6, 4, 4], [6, 5, 2]], 21],
    ['3d6taro', [[6, 3, 3, 5]], 11],
    ['3d6taro', [[6, 3, 3, 3], [6, 1, 1, 2]], 13],
    ['4d6aro', [[6, 2, 2, 2, 2], [6, 1, 1, 1, 6]], 17],
    ['2d6aro', [[6, 2, 2], [6, 1, 6]], 11],
    ['2dFdaro', [[3, 3, 3], [3, 1, 2]], 1],
    ['2d6daro + 3', [[6, 3, 5]], 11],
    ['2d6daro++1', [[6, 3, 3], [6, 5, 2]], 17],
  ]);
  assert.equal(roll('3d6taro', [6, 1, 5, 3]).text, '3d6taro = [5, 3, 1]taro = 9');
  assert.equal(roll('3d6tarons', [6, 1, 5, 3]).text, '3d6tarons = [1, 5, 3]tarons = 9');
  assert.deepEqual([code('3d6daro'), error('3d6daro')], ['diceExactly', '"daro" at position 4 is for 2 dice, such as 2d6daro.']);
  assert.deepEqual([code('2d6taro'), error('2d6taro')], ['diceExactly', '"taro" at position 4 is for 3 dice, such as 3d6taro.']);
  assert.deepEqual([code('d6aro'), error('d6aro')], ['diceAtLeast', '"aro" at position 3 is for 2 dice or more, such as 4d6aro.']);
});

test('a critical range changes only the highlight', () => {
  assert.equal(roll('1d20c18', [20, 18]).highlight, 'max');
  assert.equal(roll('1d20c18', [20, 17]).highlight, null);
  assert.equal(roll('1d20', [20, 18]).highlight, null);
  assert.equal(roll('1d20', [20, 20]).highlight, 'max');
  assert.equal(total('2d20c18 + 1', [[20, 18, 3]]), 22);
  for (const formula of ['4d6c5k1', '4d6d1c5', '4d6c5c6']) assert.equal(code(formula), 'repeatedModifier', formula);
});

test('comparisons give 1 or 0, and are the last operator', () => {
  all([
    ['1d20 + 4 >= 14', [[20, 10]], 1],
    ['1d20 + 4 >= 14', [[20, 9]], 0],
    ['1d6 > 3', [[6, 3]], 0],
    ['1d6 < 3', [[6, 2]], 1],
    ['1d6 <= 3', [[6, 3]], 1],
    ['1d6 = 3', [[6, 3]], 1],
    ['9 >= (3 * 4)', [], 0],
    ['3 < 1d6 + 1', [[6, 3]], 1],
  ]);
  for (const formula of ['1 < 2 < 3', '1d6 = 3 >= 1', '(1d6 > 3) * 2', '(1d6 > 3)', '4d6>>(1 = 1)']) assert.equal(code(formula), 'comparisonLast', formula);
  assert.equal(error('1 < 2 < 3'), '"<" at position 7: a formula has one comparison, and it comes last, outside of any parentheses.');
});

test('the same expression, many times', () => {
  const stats = roll('3#4d6d1', [6, 2, 5, 1, 4], [6, 6, 6, 6, 1], [6, 1, 1, 2, 1]);
  assert.deepEqual(stats.totals, [11, 18, 4]);
  assert.equal(roll('2#1d20+5 to hit', [20, 4, 9]).text, '2#1d20+5 = 2#[4]+5; [9]+5 = 9, 14 (to hit)');
  assert.deepEqual(roll('2 # 1d20 >= 10', [20, 4, 19]).totals, [0, 1]);
  assert.equal(roll('1#1d6', [6, 4]).total, 4);
  assert.equal(engine.roll('100#1d6', { random: random.seeded(1) }).totals?.length, 100);
  assert.equal(error('101#1d6'), 'The number before "#" goes from 1 to 100; it is 101.');
  assert.match(error('0#1d6'), /goes from 1 to 100; it is 0/);
  assert.equal(code('2#3#1d6'), 'unexpected');
  assert.equal(code('(2#1d6)'), 'unexpected');
  // The program can ask for fewer.
  assert.equal(code('6#1d6', { limits: { results: 5 } }), 'timesRange');
});

test('the text at the end is a comment', () => {
  const outcome = roll('4d6 against the king', [6, 2, 5, 1, 4]);
  assert.equal(outcome.total, 12);
  assert.equal(outcome.comment, 'against the king');
  assert.equal(roll('4d6 \\d6 is my die', [6, 2, 5, 1, 4]).comment, 'd6 is my die');
});

test('a part that a space took away is not a comment (Safeguard SRL2)', () => {
  for (const formula of ['4d6 k3', '4d6 d1', '4d6 ns', '4d6 !', '1d20 2d6', '1d20 dF', '2d6 daro', '1d20 c19 hit']) assert.equal(code(formula), 'textLooksLikeDice', formula);
  for (const formula of ['1d20 dagger', '1d20 3 goblins', '1d20 \\k3', '1d20 nstuff', '1d20 cleave', '1d20 around', '1d20 élan']) assert.equal(code(formula), null, formula);
  // After a label in brackets, as other notations have, the rest of the formula would be lost with it.
  for (const formula of ['4d6 [fire] + 1', '4d6 [fire]+1', '4d6 [fire] - 1d8 [cold]', '4d6 [a] [b] * (2 + 1)', '4d6 [fire] >= 12', '4d6 [fire] + dF', '4d6 + 2 [] + B4']) assert.equal(code(formula), 'textLooksLikeDice', formula);
  for (const formula of ['4d6 [fire]', '4d6 + 1 [fire]', '4d6 [fire] and more', '4d6 [fire] - my sword', '4d6 [fire', '4d6 \\[fire] + 1', '4d6 [fire] \\+ 1']) assert.equal(code(formula), null, formula);
  assert.match(error('4d6 [fire] + 1'), /^"\+ 1" at position 12 is after a space/);
  assert.equal(total('4d6 + 1 [fire]', [[6, 1, 2, 3, 4]]), 11);
});

test('a formula that can have two results needs parentheses (Safeguard SRL3)', () => {
  for (const formula of ['4d6++2*3', '4d6++2/3', '2d6+2d6++1', '2*2d6++1', '2d6 - 2d6--1', '2d6++1+2d6++1', '4d6>>5+1', '4d6>>5*2', '1+4d6>>5', '2d6+2d6>>5', '4d6>>5>>2', '4d6>>5++1', '4d6++1>>5-1', '(1+4d6>>5)']) {
    assert.equal(code(formula), 'twoResults', formula);
  }
  for (const formula of ['5++2', '5>>2', '(4d6+1)>>2', '(2d6-2d6)>>2', '(2d6*2)++1', '(4d6>>2)>>1', 'B5++1', '(2d6++1 + 1)>>2']) {
    assert.equal(code(formula), 'onlyDiceBefore', formula);
  }
  assert.match(error('4d6++2*3'), /as in \(4d6\+\+1\) \* 2\.$/);
  assert.match(error('4d6>>5+1'), /as in \(4d6>>5\) \+ 2\.$/);
  assert.match(error('5++2'), /can only have dice, as in 4d6\+\+2 or \(2d6 \+ 1d8\)\+\+2\.$/);
  for (const formula of ['4d6d1!', '4d6!!', '4d6d1k2', '4d6nsns', '4d6k1!5']) assert.equal(code(formula), 'repeatedModifier', formula);
});

test('an average works for sums, and is refused for counts and comparisons', () => {
  const average = (formula: string) => engine.rollTotal(formula, { average: true });
  assert.equal(average('2d6 + 1'), 8);
  assert.equal(average('4d6++2'), 22);
  // What rolls more dice is left out, as in the engine.
  for (const formula of ['2d6!', '2d6daro']) assert.equal(average(formula), 7, formula);
  for (const formula of ['4d6>>4', '(4d6)>>4', '4d6++1<<4', 'B5', '1d20>=10', '2d6=7']) assert.equal(code(formula, { average: true }), 'noAverage', formula);
});

test('the program can add modifiers', () => {
  const double = { takes: 'nothing', required: false, groups: false, average: false, apply: (dice: { score(points: (value: number) => number): void }) => dice.score((value) => value * 2) } as const;
  const modifiers = { add: { double } };
  assert.equal(total('2d6double', [[6, 1, 5]], { modifiers }), 12);
  assert.equal(total('3d6k2double', [[6, 1, 5, 2]], { modifiers }), 14);

  const seen: unknown[] = [];
  const top = { takes: 'number', required: false, groups: false, average: false, apply: (_: unknown, { number }: { number: number | null }) => void seen.push(number) } as const;
  const hit = { takes: 'target', required: false, groups: false, average: false, apply: (_: unknown, { test }: { test: ((value: number) => boolean) | null }) => void seen.push(test?.(4) ?? null) } as const;
  const given = { modifiers: { add: { top, hit } } };
  for (const formula of ['1d6top3', '1d6top', '1d6hit>3', '1d6hit4', '1d6hit<=3', '1d6hit']) assert.equal(code(formula, given), null, formula);
  assert.deepEqual(seen, [3, null, true, true, false, null]);
  assert.equal(code('1d6hit>', given), 'endsEarly');
});

test('a wrong formula says what is wrong', () => {
  const wrong: Record<string, string> = {
    '': 'empty',
    '   ': 'empty',
    '4d6 +': 'endsEarly',
    '4d6 >>': 'endsEarly',
    '4d6++': 'endsEarly',
    '3#': 'endsEarly',
    '1d': 'missingFaces',
    '1d0': 'noFaces',
    '1dx': 'unexpected',
    '1.5d6': 'wholeDice',
    '1.5': 'unexpected',
    '(1d6': 'missingClose',
    '1d6)': 'unmatchedClose',
    ')': 'unmatchedClose',
    '4d6x': 'unknownModifier',
    '4d6K3': 'unknownModifier',
    '4d6kx3': 'unknownModifier',
    '4d6k': 'conditionNumber',
    '4d6d': 'conditionNumber',
    '4d6c': 'conditionNumber',
    '2d6daro!': 'unexpected',
    '2d6darok1': 'unexpected',
    B: 'unexpected',
    B5x: 'unexpected',
    b5: 'unexpected',
    '2(3)': 'unexpected',
    strength: 'unexpected',
    '99999999999999999999': 'tooLarge',
  };
  for (const [formula, expected] of Object.entries(wrong)) assert.equal(code(formula), expected, formula);
});

test('what never ends stops at the limits of the roll (Safeguard SRL1)', () => {
  for (const formula of ['1d1!', '4d6!1', '2d1daro', '3d1taro', 'B200000!', '100#100d6']) assert.equal(code(formula), 'tooManyDice', formula);
});

test('a long text and a deep one are refused (Safeguards S5, S6 and S21)', () => {
  assert.equal(code('1'.repeat(1_000_000)), 'tooLong');
  assert.equal(code('('.repeat(110) + '1' + ')'.repeat(110)), 'tooDeep');
  assert.equal(code('('.repeat(110) + '4d6' + ')'.repeat(110) + '>>1'), 'tooDeep');
  assert.equal(code('1d6' + '++1'.repeat(300)), null);
});

test('a roll can be edited, and the dice that fell stay', () => {
  const cases: [string, Dice][] = [
    ['4d6++2 + 1d8', [[6, 2, 5, 1, 4], [8, 7]]],
    ['(4d6++2)>>5', [[6, 2, 5, 1, 4]]],
    ['4d6>>4', [[6, 2, 5, 1, 4]]],
    ['B4', [[6, 2, 5, 1, 4]]],
    ['2d6daro + 1', [[6, 3, 3], [6, 5, 2]]],
    ['3#1d6+1', [[6, 1, 2, 3]]],
    ['1d20+4>=14', [[20, 12]]],
  ];
  for (const [formula, dice] of cases) {
    const before = roll(formula, ...dice);
    const again = engine.roll(engine.edit(before), { random: random.sequence([]) });
    assert.deepEqual(again.totals, before.totals, formula);
  }
});

test('no text throws anything but the error of a formula', () => {
  const next = random.seeded(7);
  const pieces = ['d', '6', '2', '1d8', '4d6', '4dF', 'k3', 'd1', 'dh', '!', '!5', 'ns', 'c5', 'daro', 'aro', 'B4', 'G3!', '#', '3#', '++', '--', '>>', '<<', '>=', '=', '<', '+', '-', '*', '/', '(', ')', ' ', '.', '\\', '$'];
  let rolled = 0;
  for (let i = 0; i < 60_000; i++) {
    const formula = Array.from({ length: 1 + (i % 9) }, () => pieces[Math.floor(next.next() * pieces.length)]).join('');
    // `tryRoll` gives a failure for a wrong formula, and throws for a mistake of the notation.
    if (engine.tryRoll(formula, { random: next, limits: { dice: 200 } }).ok) rolled++;
  }
  assert.ok(rolled > 1000, `only ${rolled} formulas were rolled`);
});

test('a count in parentheses can be on the right of any operator', () => {
  assert.equal(total('2*(4d6>>5)', [[6, 5, 6, 1, 2]]), 4);
  assert.equal(total('2-(4d6>>5)', [[6, 5, 6, 1, 2]]), 0);
});

test('an unknown modifier is named whole', () => {
  const result = engine.tryRoll('4d6khx');
  assert.deepEqual(!result.ok && result.error.vars, { name: 'khx', pos: 4 });
});

test('a formula of exactly the limit of characters is read', () => {
  assert.deepEqual([code('2d6', { limits: { length: 3 } }), code('2d6', { limits: { length: 2 } })], [null, 'tooLong']);
});

test('the trace keeps the parentheses around the dice of a count', () => {
  const { trace } = engine.roll('(2d6) >> 4', { random: faces([6, 5, 1]) });
  assert.ok(trace?.kind === 'call' && trace.args[0].evaluations[0].kind === 'paren');
});

test('a piece of a roll with capital letters, apart, of Burning Wheel or after a label is not a comment (Safeguard SRL2)', () => {
  for (const formula of ['5d6 K3', '5d6 Kh3', '1 d 20', '1d20 D20', '1d20 2 d F', '1d20 B4', '1d20 W6!', '1d20 w6', '4d6 [fire] 2d6 [cold]', '4d6 [fire] k3', '4d6 [fire] [big] + 1']) assert.equal(code(formula), 'textLooksLikeDice', formula);
  for (const formula of ['1d20 \\B4', '1d20 D&D', '1d20 Dark fire', '1d20 def', '1d20 d flat', '4d6 [fire]', '4d6 [fire] on 2 orcs', '1d20 Good 3']) assert.equal(code(formula), null, formula);
  const wrong = engine.tryRoll('4d6 [fire] 2d6 [cold]');
  assert.deepEqual(!wrong.ok && wrong.error.vars, { text: '2d6', pos: 12 });
});

test('a sign is read before a value, and two equal ones are still an operator of each die', () => {
  assert.equal(total('1d20+-1', [[20, 7]]), 6);
  assert.equal(total('-1d4', [[4, 3]]), -3);
  assert.equal(total('1d20 - -1', [[20, 7]]), 8);
  assert.equal(total('-(1d4 + 2) * 2', [[4, 3]]), -10);
  assert.deepEqual(engine.roll('2#-1').totals, [-1, -1]);
  assert.equal(total('2d6--1', [[6, 3, 4]]), 5);
  assert.equal(total('2d6++-1', [[6, 3, 4]]), 5);
  assert.deepEqual(['--1', '++1', '-', '1d20+-'].map((formula) => code(formula)), ['unexpected', 'unexpected', 'endsEarly', 'endsEarly']);
  assert.equal(code('-2d6>>4'), 'onlyDiceBefore');
  assert.equal(code(`${'+-'.repeat(60)}1`), 'tooDeep');
});

test('a list that starts with a minus rolls, as edit gives it', () => {
  const parts = engine.edit(engine.roll('1d8 - 1d4', { random: faces([8, 5], [4, 3]) }));
  assert.equal(engine.roll(parts.slice(1)).total, -3);
});

test('a modifier of the program after aro or a roll of Burning Wheel is named in the error', () => {
  const triple = { takes: 'nothing', required: false, groups: false, average: false, apply: (dice: { score(points: (value: number) => number): void }) => dice.score((value) => value * 3) } as const;
  const own = { modifiers: { add: { triple } } };
  assert.equal(code('2d6triple', own), null);
  for (const formula of ['2d6darotriple', 'B5triple', 'B5!triple']) assert.equal(code(formula, own), 'repeatedModifier', formula);
  assert.equal(code('B5x'), 'unexpected');
});

test('a comparison is one part in edit, as the page says', () => {
  const parts = engine.edit(engine.roll('1d20 + 4 >= 14', { random: faces([20, 12]) }));
  assert.equal(parts.length, 1);
});

test('a piece of a roll in the comment gives a note, and the roll goes on', () => {
  const notes = (formula: string) => engine.roll(formula).notes.map(({ code, vars }) => [code, vars]);
  assert.deepEqual(notes('1d8 slashing + 2d6'), [['notRolled', { text: '+ 2d6', pos: 14 }]]);
  for (const formula of ['1d8', '1d8 slashing', '1d8 for 3 goblins', '1d8 \\ slashing + 2d6']) assert.deepEqual(notes(formula), [], formula);
});

test('the error of another notation suggests this one, when it reads the formula', () => {
  const other = createEngine({ notation: [rpgdiceroller, rollem] });
  const suggested = (formula: string) => {
    const result = other.tryRoll(formula);
    return result.ok ? null : result.otherNotation;
  };
  assert.equal(suggested('5d10>>7'), 'rollem');
  assert.equal(suggested('4d6??'), undefined);
});

test('a new part beside a comparison is refused, and does not go in its target', () => {
  const parts = engine.edit(engine.roll('4d6 > 3', { random: faces([6, 1, 2, 3, 4]) }));
  const refused = engine.tryRoll([...parts, { text: '1d4' }]);
  assert.ok(!refused.ok && refused.error.code === 'part');
  // The repetition takes what is beside it, as in a text.
  const twice = engine.edit(engine.roll('2#1d6', { random: faces([6, 2, 3]) }));
  const outcome = engine.roll([...twice, { text: '5' }], { random: faces() });
  assert.deepEqual([outcome.formula, outcome.totals], ['2#1d6+5', [7, 8]]);
});
