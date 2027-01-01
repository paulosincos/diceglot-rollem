# The notation

The name of the notation in the engine is `rollem`. The rules come from the public documentation of Rollem, read in December 2026: the [page of its syntax](https://rollem.rocks/docs/v1-syntax) and the [guide in its repository](https://github.com/rollem-discord/rollem-discord/blob/master/README.OLD.md). They are the ones of its v1, which is the stable one.

## A formula

| Part | Examples |
| --- | --- |
| Dice | `2d8`, `d20` |
| Fate dice, from -1 to 1 | `3dF` |
| Calculations | `1d8 + 2 * 3`, `(1d8 + 2) / 3` |
| Something for each die | `5d6++1`, `3d10--2` |
| A count of dice | `7d10>>8`, `7d10<<2` |
| Burning Wheel | `B4`, `G3`, `W6!` |
| A comparison, at the end | `1d20 + 3 >= 12` |
| The same roll many times | `4#1d20+2` |
| A comment, at the end | `1d20 stealth` |

Numbers are whole. A die with no number before its `d` is one die, as in `d20`. A `+` or a `-` can be before a value: `-1d4` and `1d20 + -1`. The letters are as they are here: `1D20` and `4d6KH3` are refused.

## Modifiers

They are written just after the dice, with no space.

| Modifier | What it does |
| --- | --- |
| `k2` or `kh2`, `kl2` | keeps the two highest, or the two lowest |
| `d2` or `dl2`, `dh2` | drops the two lowest, or the two highest |
| `!` | explodes: one more die for each one with the largest face, and for the new ones too |
| `!9` | the same, for a 9 or more |
| `c9` | highlights a 9 or more. The total does not change |
| `ns` | shows the dice as they fell, and not from the highest to the lowest |

- `!` comes before the ones that keep and drop: `6d10!k3`.
- A term has one modifier that keeps or drops, or one `c`, and not both.
- `2d8daro` and `3d8taro` roll all the dice again, and add them, while all of them show the same number. `aro` does it for any number of dice, from two on: `5d8aro`.
- **A modifier of the program** ([Extending](https://github.com/paulosincos/diceglot/blob/main/docs/guides/extending.md)) is written as one of these. It does not go with `aro`, `daro`, `taro`, nor with a roll of Burning Wheel.

## Each die, and counts

- **`++` and `--`** add to, or subtract from, each die that is kept: `5d6++1` is worth 5 more than `5d6`. What is on the right is rolled once, and is the same for all the dice.
- **`>>` and `<<`** count the dice that are at a value or above it, and at a value or below it.
- **They go together:** `(5d6++1)>>6` compares each die after the 1 is added, with or without the parentheses.
- **Before them there are only dice:** a term, or a sum of terms in parentheses, such as `(2d6 + 3d8)>>5`.
- **`B4`** counts the 4 or more of four dice of six faces, `G4` the 3 or more, and `W4` the 2 or more. With a `!` at the end, the dice explode.

## Results

- A comparison is worth 1 when it is true, and 0 when it is not. A formula has only one, and it is the last thing in it: `(1d20 >= 12) * 2` is refused.
- `4#1d20+2` gives four totals, in `totals`. The number goes from 1 to `limits.results`, which is 100 when the program does not say.

## What is refused

- **A formula that can have two results,** because the documentation does not say which operator goes first. `7d10>>8 + 2` could be a count plus 2, or a target of 10. Write `(7d10>>8) + 2`. The same is true of `5d6++1*2` and of `2d6 + 5d6++1`. After `++` and `--`, a plain `+` or `-` is fine: `5d6++1+2`.
- **`>>`, `<<`, `++` and `--` after something with a number in it,** such as `(5d6 + 1)>>4`: nothing says if the 1 would count as a die.
- **A piece of a roll after a space,** such as `5d6 k3`: it would be a comment, and the total would be wrong without a word. When it is a comment, write `\` before it: `1d20 \d20 of my brother`. So are `5d6 K3`, `1 d 20` and `1d20 B4`. Farther on in the comment, as in `1d8 slashing + 2d6`, the formula rolls, and `outcome.notes` says that the piece was not rolled.
- **A calculation that goes on after a text in brackets,** such as `5d6 [fire] + 1`, for the same reason: the text would start the comment, and take the `+ 1` with it. Write `5d6 + 1 [fire]`. More dice after it are refused too, as in `4d6 [fire] 2d6 [cold]`.

## What differs

- **The limits of the bot** are not here: a program can roll `1d1`, a formula with no dice, and more than 100 dice. The limits are the ones of the [engine](https://github.com/paulosincos/diceglot/blob/main/docs/guides/configuration.md#limits).
- **The prefixes** of a message, such as `&` and `r`, and a roll in brackets in the middle of a text, are for the program to read. This package reads the formula in them.
- **A comparison is one part in [`edit`](https://github.com/paulosincos/diceglot/blob/main/docs/guides/editing-a-roll.md),** with all that is in it. A part that is added comes after it, so it joins the number on the right: `1d20 + 4 >= 14` with a `10` more is `1d20 + 4 >= 14+10`. Put a bonus in the formula before the comparison.
- **The breakdown** has the format of diceglot.

## In doubt

The documentation does not say, and nobody compared the package with the bot yet. This is what the package does until then:

| Point | What happens here |
| --- | --- |
| The result of a division | It keeps its fraction: `7 / 2` is 3.5 |
| The result of a comparison | 1 or 0 |
| A sign before a value, as in `-1d4` and `1d20+-1` | It is read. Two equal signs together are `++` or `--` |
| The die that a `!` brings | It can explode too |
| `!` and `c` in the same term | Both work |
| Dice on the right of `++`, `--`, `>>` and `<<` | They are rolled once |
| `kh2` with fewer than two dice, and `dl2` with fewer than two | All of them stay, and all of them leave |
| A roll of `aro` that is the same more than once | It goes on until the dice are different |
| `aro` with one die | It is refused: one die is always the same as itself |
