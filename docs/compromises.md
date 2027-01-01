# Compromises

The decisions that a limit held back: a file that does not change, a safeguard or the compatibility. They are here to be looked at again, when the limit goes. The ones of the engine are in the [docs of diceglot](https://github.com/paulosincos/diceglot/blob/main/docs/compromises.md).

### CRL1. Dice in a comment have a note, and are not refused

- **We wanted:** `1d8 slashing + 2d6` to be an error. The `2d6` is taken as a comment and is not rolled, so the total is wrong.
- **What stopped it:** such a formula rolls today, and a comment may have dice or a number in it on purpose. To refuse it is a major version.
- **What we did:** the roll goes on, with a note in `outcome.notes` (DRL14). A program has to show it.
- **To change it:** refuse it in the next major version, if the note is not enough.
- **Status:** open
