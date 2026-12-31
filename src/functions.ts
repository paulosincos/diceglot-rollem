/**
 * What the engine has no node for. A formula cannot call these functions: only the reader writes the calls, for the
 * operators of the notation.
 */
import { message } from 'diceglot';
import type { RolledDie, RolledItem, RollFunction } from 'diceglot';

const number = (value: number, dice: readonly RolledDie[]): { items: RolledItem[] } => ({ items: [{ value: { kind: 'number', value }, dice }] });

/** 1 when it is true, and 0 when it is not. An average says nothing about that. */
const comparison = (holds: (left: number, right: number) => boolean): RollFunction => ({
  args: { min: 2, max: 2 },
  evaluate(args, ctx) {
    if (ctx.average) ctx.fail(message('noAverage'));
    const [left, right] = args.map((arg) => arg.number());
    return number(Number(holds(left.value, right.value)), [...left.item.dice, ...right.item.dice]);
  },
});

/** The first argument, and then what is added to each of its dice. */
const each: RollFunction = {
  args: { min: 2, max: null },
  evaluate(args) {
    const [pool, ...added] = args.map((arg) => arg.number());
    const count = pool.item.dice.filter(({ kept }) => kept).length;
    return number(added.reduce((sum, { value }) => sum + value * count, pool.value), [...pool.item.dice, ...added.flatMap(({ item }) => item.dice)]);
  },
};

/** The dice, the target, and then what is added to each die before it is compared. */
const count = (holds: (value: number, target: number) => boolean): RollFunction => ({
  args: { min: 2, max: null },
  evaluate(args, ctx) {
    if (ctx.average) ctx.fail(message('noAverage'));
    const [pool, target, ...added] = args.map((arg) => arg.number());
    const more = added.reduce((sum, { value }) => sum + value, 0);
    const hits = pool.item.dice.filter(({ kept, value }) => kept && holds(value + more, target.value)).length;
    return number(hits, [pool, target, ...added].flatMap(({ item }) => item.dice));
  },
});

/** `5#3d8d1`: the same expression, that many times. */
const times: RollFunction = {
  args: { min: 2, max: 2 },
  evaluate([amount, expression], ctx) {
    const wanted = amount.integer(1, ctx.limits.results);
    return { items: Array.from({ length: wanted }, () => expression.number().item) };
  },
};

/** `2d6daro`: rolls the dice again, and adds them, while all of them show the same. */
const allSame: RollFunction = {
  args: { min: 1, max: 1 },
  evaluate([arg], ctx) {
    const dice: RolledDie[] = [];
    let total = 0;
    // Safeguard SRL1 (docs/safeguards.md): the documentation gives no end, and `roll` stops at the limit of dice.
    for (;;) {
      const { value: rolled, item } = arg.number();
      total += rolled;
      for (const die of item.dice) dice.push(die);
      if (ctx.average || item.dice.some(({ value }) => value !== item.dice[0].value)) return number(total, dice);
    }
  },
};

export const FUNCTIONS = {
  each,
  times,
  allsame: allSame,
  countge: /* @__PURE__ */ count((value, target) => value >= target),
  countle: /* @__PURE__ */ count((value, target) => value <= target),
  lt: /* @__PURE__ */ comparison((left, right) => left < right),
  le: /* @__PURE__ */ comparison((left, right) => left <= right),
  gt: /* @__PURE__ */ comparison((left, right) => left > right),
  ge: /* @__PURE__ */ comparison((left, right) => left >= right),
  eq: /* @__PURE__ */ comparison((left, right) => left === right),
} satisfies Readonly<Record<string, RollFunction>>;

export type FunctionName = keyof typeof FUNCTIONS;
