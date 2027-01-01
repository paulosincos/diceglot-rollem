# Safeguards

A safeguard is a decision that limits something for security, stability, performance, memory, parity or compatibility. Never loosen or remove one on the way to something else, not even to make a test pass. Changing one is a decision of its own, in [decisions.md](decisions.md), that cites its id.

The ids that start with S and a number are the ones of [diceglot](https://github.com/paulosincos/diceglot/blob/main/docs/safeguards.md), where the engine keeps its own: they hold here too, and are not repeated.

| Id | Rule | Why | Where | Guarded by |
| --- | --- | --- | --- | --- |
| S2 | The number before `#` goes from 1 to `limits.results`. | The engine refuses a longer list, and here the error says which number is wrong before anything is rolled. | `src/parser.ts` | `tests/notation.test.ts`, "the same expression, many times" |
| S5, S21 | The reader refuses a formula over `limits.length` with `tooLong` before it does anything else. | A long text must cost nothing, even to a program that calls `read` by itself. | `src/parser.ts` | `tests/notation.test.ts`, "a long text and a deep one are refused" |
| S6 | Every expression inside another one counts in `limits.depth`, and too many give `tooDeep`. | The reader calls itself, and a deep text would overflow the stack. | `src/parser.ts` | the same test |
| SRL1 | `!` and `aro` have no end of their own. The limits of the roll stop them, with `tooManyDice`. | The documentation gives no end, and a smaller one would give a wrong total without a word. | `src/parser.ts`, `src/functions.ts` | `tests/notation.test.ts`, "what never ends stops at the limits of the roll" |
| SRL2 | After a space, a text that starts like a part of a roll is refused, and not taken as a comment, with small or capital letters and with a `d` apart from its number. So are more dice, or a calculation that goes on, after a text in brackets. A `\` before it says that it is one. | `5d6 k3` would roll five dice and add them all, and nobody would see why. | `src/parser.ts` | `tests/notation.test.ts`, "a part that a space took away is not a comment" |
| SRL3 | A formula that the documentation leaves with two results is refused: `++`, `--`, `>>` or `<<` beside another operator, or after something that is not dice, and `!` after another modifier. A comparison that is not the last operator is refused too, as the documentation says. | A wrong total looks like a right one. | `src/parser.ts` | `tests/notation.test.ts`, "a formula that can have two results needs parentheses" |
