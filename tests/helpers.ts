import { createEngine, random } from 'diceglot';
import type { RollOptions } from 'diceglot';
import { rollem } from '../src/index.ts';

export const engine = createEngine({ notation: rollem });

/** The random numbers that make dice show these faces: `[6, 3, 5]` is a 3 and a 5 on dice of six faces. */
export const faces = (...dice: [sides: number, ...values: number[]][]) => random.sequence(dice.flatMap(([sides, ...values]) => values.map((value) => (value - 0.5) / sides)));

/** The total of a formula, with these dice. A die that is not used, or one too many, is a failure of the test. */
export function total(formula: string, dice: [number, ...number[]][] = [], options: RollOptions = {}): number | null {
  const source = faces(...dice);
  let drawn = 0;
  const outcome = engine.roll(formula, { random: { next: () => (drawn++, source.next()) }, ...options });
  const given = dice.reduce((sum, [, ...values]) => sum + values.length, 0);
  if (drawn !== given) throw new Error(`${formula} drew ${drawn} dice, and the test gave ${given}.`);
  return outcome.total;
}

/** The code of the error of a formula, or null when it rolls. */
export function code(formula: string, options: RollOptions = {}): string | null {
  const result = engine.tryRoll(formula, options);
  return result.ok ? null : result.error.code;
}
