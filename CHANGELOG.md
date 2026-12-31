# Changelog

## Unreleased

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
