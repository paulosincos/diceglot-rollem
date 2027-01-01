# Changelog

## Unreleased

## 2.3.0

2027-01-01

- A sign is read before a value: `-1d4`, `1d20+-1` (DRL13). Before, it was an error.
- Fixed: `5d6 K3`, `1 d 20`, `1d20 B4` and `4d6 [fire] 2d6 [cold]` are refused. Before, what came after the first dice was a comment, and the total was wrong without a word. A comment that starts so needs a `\` before it (SRL2, DRL12).
- A modifier of the program after `aro`, or after a roll of Burning Wheel, has an error that names it.
- A comment with a piece of a roll in it, as in `1d8 slashing + 2d6`, has a note in `outcome.notes`, because the piece was not rolled.
- The error of another notation of the program suggests this one when it reads the formula (`otherNotation`).
- It needs diceglot 2.6.0 or later.
- For who works on the package: a new setup, the same in the five packages of notations, and a CI that tries the packed file and two versions of the engine.
- Fixed: when a roll is edited, a new part beside a comparison is an error. Before, the `1d4` put beside `4d6 > 3` went in the target, and the total was wrong with no error (DRL17).

## 2.2.1

2026-12-31

- Fixed: `5d6 [fire] + 1` is refused. Before, `[fire] + 1` was a comment, and the 1 was lost. Write `5d6 + 1 [fire]`, or a `\` before the comment (DRL11).

## 2.2.0

2026-12-31

- It needs diceglot 2.4.0 or later. The errors that were only an English text have a code now, so a program can translate them: `timesRange`, `comparisonLast`, `twoResults`, `onlyDiceBefore`, `diceAtLeast` and `diceExactly`. Before, they had the code `text`. Every formula rolls as before.

## 2.1.0

2026-12-31

- It needs diceglot 2.3.0 or later: its functions use `arg.number()` of the engine, in the place of a copy of the same lines here. Every formula rolls as before.

## 2.0.1

2026-12-30

- Nothing changes in the package. This version was made to test how it is published.

## 2.0.0

2026-12-30

The first version: the dice notation of Rollem, for diceglot 2.1.0 or later. It was written from the public documentation, and not compared with the bot yet: see the [points in doubt](docs/notation.md#in-doubt).

From here on, the package follows [semantic versioning](README.md#versions).
