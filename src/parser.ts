import { DiceError, MAX_NUMBER, TextReader, isDigit, isNameStart, message, notesOfComment } from 'diceglot';
import type { DiceInput, Faces, FormulaNode, Notation, ReadContext, NotedReading, Span, StepInput, Target } from 'diceglot';
import { FUNCTIONS } from './functions.ts';
import type { FunctionName } from './functions.ts';

/*
 * Parser of the dice notation of Rollem (its v1), written from its public documentation. `docs/notation.md` says what
 * each part does, and what the documentation leaves in doubt.
 *
 *   formula    := [integer '#'] comparison [space comment]
 *   comparison := sum [('<=' | '>=' | '<' | '>' | '=') sum]
 *   sum        := product (('+' | '-') product)*
 *   product    := each (('*' | '/') each)*
 *   each       := signed (('++' | '--') signed)* [('<<' | '>>') signed]
 *   signed     := ['+' | '-'] signed | value
 *   value      := integer | dice | '(' sum ')'
 *   dice       := [integer] 'd' (integer | 'F') modifier* | ('B' | 'G' | 'W') integer ['!']
 *   modifier   := '!' [integer] | ('k' | 'kh' | 'kl' | 'd' | 'dh' | 'dl' | 'c') integer | 'ns' | 'aro' | 'daro' | 'taro'
 */

const COMPARISONS = { '<=': 'le', '>=': 'ge', '<': 'lt', '>': 'gt', '=': 'eq' } as const satisfies Record<string, FunctionName>;

const COMPARES = ['<=', '>=', '<', '>', '='] as const;

/** The lowest value that counts in each roll of Burning Wheel. */
const BURNING_WHEEL: Readonly<Record<string, number>> = { B: 4, G: 3, W: 2 };

/** How many dice each roll of Tunnels & Trolls has; null is any number from 2 on. */
const ALL_SAME: Readonly<Record<string, number | null>> = { aro: null, daro: 2, taro: 3 };

/** What a part of a roll starts with. Capital letters, and a `d` apart from its number, are of a roll too. */
const PIECE = /^(?:\d*\s*d\s*(?:\d|F(?![a-z]))|!|ns(?![a-z])|[dt]?aro(?![a-z])|(?:kh|kl|k|dh|dl|c|[BGW])\d)\S*/i;

const KEEP_AND_DROP = ['kh', 'kl', 'k', 'dh', 'dl', 'd'];

/** The names that a modifier of the program cannot have. */
const MODIFIERS = [...KEEP_AND_DROP, 'c', 'ns', ...Object.keys(ALL_SAME)];

// Safeguard SRL1 (docs/safeguards.md): the documentation gives no end to `!`, so the limits of the roll are the end.
const ENDLESS = MAX_NUMBER;

/** An expression that was read. The node is made only when it is known what comes after it. */
interface Operand extends Span {
  readonly node: () => FormulaNode;
  /** Its dice one by one, when it is made only of them. */
  pool: Pool | null;
}

/** Dice that `++`, `--`, `>>` and `<<` can work on. */
interface Pool {
  /** The dice, before anything was added to them. */
  readonly base: () => FormulaNode;
  /** The dice of a single term with nothing around them, which the engine can count by itself. */
  dice: DiceInput | null;
  /** What `++` and `--` add to each die. */
  added: (() => FormulaNode)[];
}

function parse(text: string, context: ReadContext): NotedReading {
  // Safeguards S5 and S21 (docs/safeguards.md): the length is checked before anything is read.
  if (text.length > context.limits.length) throw new DiceError(message('tooLong', { max: context.limits.length }));
  return new Parser(text, context).run();
}

class Parser {
  private readonly r: TextReader;
  private readonly context: ReadContext;
  private depth = 0;

  constructor(text: string, context: ReadContext) {
    this.r = new TextReader(text);
    this.context = context;
  }

  run(): NotedReading {
    const { r } = this;
    r.skipSpaces();
    if (r.done) throw new DiceError(message('empty'));
    const start = r.position;
    const amount = this.times();
    const tree = this.comparison().node();
    const end = r.position;
    this.comment(end);
    // A piece of a roll farther on in the comment does not stop the roll, and the person is told.
    const notes = notesOfComment(r.text, end);
    // With more beside a comparison, the more would go in its target.
    const closed = tree.type === 'call' && (Object.values(COMPARISONS) as string[]).includes(tree.name);
    return { tree: amount ? this.call('times', [amount, tree], { start, end }) : tree, end, notes, closed };
  }

  /** The 5 of `5#3d8`, with the cursor after the `#`. */
  private times(): FormulaNode | null {
    const { r } = this;
    if (!/^\d+\s*#/.test(r.rest())) return null;
    const start = r.position;
    const value = r.readNumber();
    // Safeguard S2 (docs/safeguards.md): the engine refuses more results than this, and the bot more than 100.
    const { results } = this.context.limits;
    if (value < 1 || value > results) throw new DiceError(message('timesRange', { sign: '#', max: results, value }));
    const node = this.context.build.number({ value, start, end: r.position });
    r.skipSpaces();
    r.expect('#');
    return node;
  }

  /** What is after the formula has to be a comment. */
  private comment(end: number): void {
    const { r } = this;
    r.skipSpaces();
    if (r.done) return;
    if (r.position === end) throw r.peek() === ')' ? new DiceError(message('unmatchedClose')) : r.unexpected();
    // Safeguard SRL2 (docs/safeguards.md): a part of a roll that a space took away is not a comment.
    // `4d6 [fire] + 1` and `4d6 [fire] 2d6 [cold]`: other notations have a label there, and the formula goes on after it.
    const labels = /^(?:\[[^\]]*\]\s*)*/.exec(r.rest())?.[0] ?? '';
    const rest = r.rest(r.position + labels.length);
    const lost = PIECE.exec(rest) ?? (labels ? /^[-+*/<>=]+[\s(]*(?:\d|d[\dF]|[BGW]\d)\S*/i.exec(rest) : null);
    if (lost) throw new DiceError(message('textLooksLikeDice', { text: lost[0], pos: r.position + labels.length + 1 }));
  }

  // Calculations. Each one leaves the cursor just after its last character.

  /** Only a whole formula is a comparison: the documentation says that it is the last operator. */
  private comparison(): Operand {
    const left = this.sum();
    const op = this.operator(COMPARES);
    if (!op) return left;
    const right = this.sum();
    this.noComparison();
    return plain(this.call(COMPARISONS[op], [left.node(), right.node()], { start: left.start, end: right.end }));
  }

  /** Safeguard SRL3 (docs/safeguards.md): a comparison in another place is refused, as the documentation says. */
  private noComparison(): void {
    const op = this.operator(COMPARES);
    if (op) throw new DiceError(message('comparisonLast', { name: op, pos: this.r.position - op.length + 1 }));
  }

  private sum(): Operand {
    return this.chain(['+', '-'], () => this.product());
  }

  private product(): Operand {
    return this.chain(['*', '/'], () => this.each());
  }

  private chain(operators: readonly ('+' | '-' | '*' | '/')[], next: () => Operand): Operand {
    const first = next();
    let op = this.operator(operators);
    if (!op) return first;
    const { build } = this.context;
    let node = first.node();
    let dice = first.pool?.added.length === 0;
    let end = first.end;
    for (; op; op = this.operator(operators)) {
      const right = next();
      dice &&= op === '+' && right.pool?.added.length === 0;
      node = build.binary({ op, left: node, right: right.node() });
      end = right.end;
    }
    // `(2d6 + 1d8) >> 5` counts the dice of both. The node is made once, and has one place in the tree.
    return { start: first.start, end, node: () => node, pool: dice ? { base: () => node, dice: null, added: [] } : null };
  }

  /** `4d6++2`, `4d6--1` and `7d10>>8`. */
  private each(): Operand {
    const from = this.r.position;
    let left = this.signed();
    let last: string | null = null;
    for (let op = this.operator(['++', '--']); op; op = this.operator(['++', '--'])) {
      left = this.add(op, left, this.signed());
      last = op;
    }
    const compare = this.operator(['>>', '<<']);
    if (compare) {
      left = this.count(compare, left, this.signed());
      last = compare;
    }
    if (last) this.alone(last, from);
    return left;
  }

  /**
   * Safeguard SRL3 (docs/safeguards.md): the documentation does not say which operator goes first, so a formula that
   * would have two results needs parentheses.
   */
  private alone(op: string, from: number): void {
    const { r } = this;
    const before = r.text.slice(0, from).trimEnd().slice(-1);
    const counts = op === '>>' || op === '<<';
    const at = r.position;
    const after = this.operator(['++', '--', '>>', '<<', '*', '/', '+', '-']);
    r.position = at;
    const mixed = /[-+*/]/.test(before) || (after !== undefined && (counts || after === '*' || after === '/'));
    if (mixed) throw new DiceError(message('twoResults', { name: op, example: counts ? `(4d6${op}5) + 2` : `(4d6${op}1) * 2` }));
  }

  private add(op: '++' | '--', left: Operand, right: Operand): Operand {
    const pool = this.poolOf(op, left);
    const { start } = left;
    const { end } = right;
    const value = once(() => (op === '++' ? right.node() : this.context.build.sign({ sign: '-', expr: right.node(), start: right.start, end })));
    const added = [...pool.added, value];
    return {
      start,
      end,
      node: once(() => this.call('each', [pool.base(), ...added.map((make) => make())], { start, end })),
      pool: { base: pool.base, dice: null, added },
    };
  }

  private count(op: '>>' | '<<', left: Operand, right: Operand): Operand {
    const { build } = this.context;
    const { base, dice, added } = this.poolOf(op, left);
    const { start } = left;
    const { end } = right;
    const value = right.node();
    // Dice alone are counted by the engine, which marks each success.
    if (dice) return plain(build.dice({ ...dice, steps: [...(dice.steps ?? []), success(op === '>>' ? '>=' : '<=', value)], end }));
    return plain(this.call(op === '>>' ? 'countge' : 'countle', [base(), value, ...added.map((make) => make())], { start, end }));
  }

  private poolOf(op: string, { pool }: Operand): Pool {
    if (pool) return pool;
    // Safeguard SRL3 (docs/safeguards.md): the documentation does not say what a number is for these operators.
    throw new DiceError(message('onlyDiceBefore', { name: op }));
  }

  /** Safeguard S6 (docs/safeguards.md): every call that can call itself again passes here first. */
  private deeper(): void {
    if (++this.depth > this.context.limits.depth) throw new DiceError(message('tooDeep'));
  }

  /** The first of `list` that comes after the spaces. Without one, the cursor does not move. */
  private operator<T extends string>(list: readonly T[]): T | undefined {
    const { r } = this;
    const from = r.position;
    r.skipSpaces();
    const found = list.find((op) => r.startsWith(op));
    r.position = found === undefined ? from : r.position + found.length;
    return found;
  }

  private call(name: FunctionName, args: readonly FormulaNode[], { start, end }: Span): FormulaNode {
    return this.context.build.call({ name, args: args.map((expr) => ({ expr, start: expr.start, end: expr.end })), start, end });
  }

  // Values

  /** `-1` and `1d20 + -1`. The documentation does not say that a sign is read, nor that it is not. Two equal ones are `++` or `--`. */
  private signed(): Operand {
    const { r } = this;
    r.skipSpaces();
    const start = r.position;
    const sign = r.peek();
    if ((sign !== '+' && sign !== '-') || r.peek(1) === sign) return this.value();
    r.position++;
    this.deeper();
    const { node, end } = this.signed();
    this.depth--;
    return plain(this.context.build.sign({ sign, expr: node(), start, end }));
  }

  /** What is right after `aro` or a Burning Wheel roll, which take nothing after them. */
  private nothingAfter(): void {
    const { r } = this;
    const word = /^[a-z]*/.exec(r.rest())?.[0] ?? '';
    if (this.context.modifiers.has(word)) throw new DiceError(message('repeatedModifier', { name: word, pos: r.position + 1 }));
    if (isNameStart(r.peek()) || r.peek() === '!') throw r.unexpected();
  }

  private value(): Operand {
    const { r } = this;
    r.skipSpaces();
    const start = r.position;
    const c = r.peek();
    if (c === '(') return this.paren();
    if (c === 'd') return this.dice(null, start);
    if (isDigit(c)) {
      const value = r.readNumber();
      const node = this.context.build.number({ value, start, end: r.position });
      if (r.peek() === 'd') {
        if (!Number.isInteger(value)) throw new DiceError(message('wholeDice'));
        return this.dice(node, start);
      }
      if (!Number.isInteger(value)) throw r.unexpected(r.text.indexOf('.', start));
      return plain(node);
    }
    if (c !== undefined && c in BURNING_WHEEL && isDigit(r.peek(1))) return this.burningWheel(BURNING_WHEEL[c], start);
    throw c === ')' ? new DiceError(message('unmatchedClose')) : r.unexpected();
  }

  private paren(): Operand {
    const { r } = this;
    const { build } = this.context;
    const start = r.position++;
    this.deeper();
    const inside = this.sum();
    this.depth--;
    this.noComparison();
    r.skipSpaces();
    if (r.done) throw new DiceError(message('missingClose'));
    r.expect(')');
    const end = r.position;
    const { pool } = inside;
    const node = once(() => build.paren({ expr: inside.node(), start, end }));
    // With nothing added to them, the dice go with the parentheses, so the breakdown shows both.
    const kept: Pool | null = pool && (pool.added.length > 0 ? { ...pool, dice: null } : { base: node, dice: null, added: [] });
    return { start, end, node, pool: kept };
  }

  /** `B5` is `5d6 >> 4`, and `B5!` is `5d6! >> 4`. */
  private burningWheel(lowest: number, start: number): Operand {
    const { r } = this;
    const { build } = this.context;
    const at = ++r.position;
    const count = build.number({ value: r.readInteger() ?? 0, start: at, end: r.position });
    const steps: StepInput[] = [];
    if (r.peek() === '!') {
      r.position++;
      steps.push({ type: 'explode', times: ENDLESS });
    }
    this.nothingAfter();
    const end = r.position;
    steps.push(SORTED, success('>=', build.number({ value: lowest, start, end })));
    return plain(build.dice({ count, faces: 6, steps, start, end }));
  }

  /** A die from its `d`, which is at the cursor. */
  private dice(count: FormulaNode | null, start: number): Operand {
    const { r, context } = this;
    const { build } = context;
    const at = r.position++;
    const faces = this.faces(at);
    const face = r.position;
    const same = this.allSame(count, faces, start, face);
    if (same) return same;

    const steps: StepInput[] = [];
    let critical: Target | null = null;
    let sorted = true;
    let exploded = false;
    let chosen = false;
    for (;;) {
      const from = r.position;
      const word = /^[a-z]*/.exec(r.rest())?.[0] ?? '';
      const external = context.modifiers.get(word);
      if (external) {
        r.position += word.length;
        const { takes } = external;
        steps.push({ type: 'custom', name: word, modifier: external, number: takes === 'number' ? r.readInteger() : null, target: takes === 'target' ? this.programTarget() : null });
        continue;
      }
      if (r.peek() === '!') {
        // Safeguard SRL3 (docs/safeguards.md): the documentation does not say what `!` does after another modifier.
        if (exploded || chosen) throw new DiceError(message('repeatedModifier', { name: '!', pos: from + 1 }));
        exploded = true;
        r.position++;
        const written = r.position;
        const value = r.readInteger();
        steps.push({ type: 'explode', times: ENDLESS, targets: value === null ? [] : [{ op: '>=', value: build.number({ value, start: written, end: r.position }), start: written, end: r.position }] });
        continue;
      }
      if (!isNameStart(r.peek())) break;
      if (word.startsWith('ns')) {
        if (!sorted) throw new DiceError(message('repeatedModifier', { name: 'ns', pos: from + 1 }));
        sorted = false;
        r.position += 2;
        continue;
      }
      const name = [...KEEP_AND_DROP, 'c'].find((one) => word.startsWith(one));
      if (!name) throw new DiceError(message('unknownModifier', { name: r.readName(), pos: from + 1 }));
      r.position += name.length;
      const written = r.position;
      const value = r.readInteger();
      if (value === null) {
        r.position = from;
        throw new DiceError(word === name ? message('conditionNumber', { condition: name }) : message('unknownModifier', { name: r.readName(), pos: from + 1 }));
      }
      // The documentation says that `c` does not go with the ones that keep and drop.
      if (chosen || critical) throw new DiceError(message('repeatedModifier', { name, pos: from + 1 }));
      if (name === 'c') {
        critical = { op: '>=', value: build.number({ value, start: written, end: r.position }), start: written, end: r.position };
      } else {
        chosen = true;
        const which = name === 'k' || name === 'kh' || name === 'dh' ? 'high' : 'low';
        steps.push({ type: name.startsWith('k') ? 'keep' : 'drop', which, count: value });
      }
    }
    if (sorted) steps.push(SORTED);
    const end = r.position;
    const input: DiceInput = { count, faces, steps, start, end, ...(critical ? { critical: { successes: [critical] } } : {}) };
    const node = once(() => build.dice(input));
    return { start, end, node, pool: { base: node, dice: input, added: [] } };
  }

  private faces(at: number): Faces {
    const { r } = this;
    if (r.peek() === 'F') {
      r.position++;
      return { type: 'range', min: -1, max: 1 };
    }
    const max = r.readInteger();
    if (max === null) throw r.done ? new DiceError(message('missingFaces', { pos: at + 1 })) : r.unexpected();
    if (max === 0) throw new DiceError(message('noFaces'));
    return { type: 'range', min: 1, max };
  }

  /** `2d6daro`, `3d6taro` and `4d6aro`, or null when it is not one of them. */
  private allSame(count: FormulaNode | null, faces: Faces, start: number, face: number): Operand | null {
    const { r } = this;
    const name = Object.keys(ALL_SAME).find((one) => r.startsWith(one));
    if (!name || this.context.modifiers.has(/^[a-z]*/.exec(r.rest())?.[0] ?? '')) return null;
    const written = count?.type === 'number' ? count.value : 1;
    const wanted = ALL_SAME[name];
    const what = { name, pos: face + 1, example: `${wanted ?? 4}d6${name}` };
    if (wanted === null && written < 2) throw new DiceError(message('diceAtLeast', { ...what, min: 2 }));
    if (wanted !== null && written !== wanted) throw new DiceError(message('diceExactly', { ...what, count: wanted }));
    r.position += name.length;
    const unsorted = r.startsWith('ns');
    if (unsorted) r.position += 2;
    this.nothingAfter();
    const end = r.position;
    const node = once(() => this.call('allsame', [this.context.build.dice({ count, faces, steps: unsorted ? [] : [SORTED], start, end: face })], { start, end }));
    return { start, end, node, pool: { base: node, dice: null, added: [] } };
  }

  private programTarget(): Target | null {
    const { r } = this;
    const start = r.position;
    const op = (['>=', '<=', '>', '<', '='] as const).find((text) => r.startsWith(text));
    if (op) r.position += op.length;
    const at = r.position;
    const value = r.readInteger();
    if (value === null) {
      if (op) throw r.unexpected();
      return null;
    }
    return { op: op ?? '=', value: this.context.build.number({ value, start: at, end: r.position }), start, end: r.position };
  }
}

/** Rollem shows the dice from the highest to the lowest. It changes only what is shown. */
const SORTED: StepInput = { type: 'sort', order: 'desc' };

/** A count of the dice that meet a value. */
function success(op: '>=' | '<=', value: FormulaNode): StepInput {
  return { type: 'count', successes: [{ op, value, start: value.start, end: value.end }] };
}

/** An expression that is not made of dice only. */
function plain(node: FormulaNode): Operand {
  return { start: node.start, end: node.end, node: () => node, pool: null };
}

/** Makes something the first time it is asked for, and gives the same after that: a node has one place in the tree. */
function once<T>(make: () => T): () => T {
  let made: { value: T } | null = null;
  return () => (made ??= { value: make() }).value;
}

/** The dice notation of Rollem, for the `notation` of the engine. */
export const rollem: Notation = {
  name: 'rollem',
  read: parse,
  rules: { commentMark: /^\s+\\?/ },
  functions: FUNCTIONS,
  modifierNames: MODIFIERS,
  suggestsOthers: true,
  canBeSuggested: true,
};
