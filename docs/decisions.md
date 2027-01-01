# Decisions

The choices of design of this package. An id is never reused, and a decision changes only by a new one that names it.

| Id | Decision |
| --- | --- |
| DRL1 | The notation is a package of its own and uses only the public contract of diceglot ([writing a notation](https://github.com/paulosincos/diceglot/blob/main/docs/guides/writing-a-notation.md)). `diceglot` is a peer dependency. |
| DRL2 | The only sources are the public documentation and, later, rolls made in the bot. The code and the grammar of Rollem are not read or copied for this package, and neither are the texts and the examples of its documentation: the words and the formulas here are our own. |
| DRL3 | The package is `diceglot-rollem`, and the name only says which notation it reads. There is no logo, and nothing here looks official. |
| DRL4 | The notation is the v1 of Rollem, the stable one. What a guild can turn on to try, such as the beta and the v2, is not here. |
| DRL5 | What the documentation leaves with two meanings is refused with an error that says how to write it, and never rolled in one of them without a word (SRL3). |
| DRL6 | The operators that the engine does not have are functions of the notation: `++`, `--`, the comparisons, `#`, `aro` and the counts of more than one term. A formula cannot call them by a name. A count of one term is the one of the engine, which marks each success. |
| DRL7 | What belongs to the bot, and not to the notation, is for the program: prefixes, limits, and rolls inside a text. |
| DRL8 | The first version changes nothing in diceglot. What needs a change there is in the roadmap of the README. |
| DRL9 | The package follows [semantic versioning](../README.md#versions) from 2.0.0 on, at its own pace. It starts at 2.0.0, as the other notations did, and after that the numbers are not kept equal. A point in doubt that turns out to be wrong is a fix, and so a patch. |
| DRL10 | Every error has a code of diceglot, `message(code, values)`, so a program can say it in another language ([S70](https://github.com/paulosincos/diceglot/blob/main/docs/safeguards.md#s70-every-error-of-the-engine-and-of-a-notation-has-a-code) of diceglot). A new kind of error gets its code there first, and the lint fails on one that is only a text. |
| DRL11 | A text in brackets with a calculation after it is refused, and not taken as a comment, which widens SRL2. Other notations have a label there, so a person who writes `5d6 [fire] + 1` wants the 1, and lost it without a word. A text in brackets with nothing after it, or with words, is still a comment. |
| DRL12 | After a space, `5d6 K3`, `1 d 20`, `1d20 B4` and the dice of `4d6 [fire] 2d6 [cold]` are refused too, which widens SRL2 again. Before, they were a comment, and the total was wrong without a word. A comment such as `K9 attack` needs a `\` before it now. |
| DRL13 | A sign is read before a value, as in `-1d4` and `1d20+-1`. The documentation does not say if it is, and no formula that was read changes. A program that writes `1d20+${bonus}` has one at the first bonus below zero, and `edit` has one when the first part is taken out of `1d8 - 1d4`. To refuse it in the docs was considered, but then neither of the two would work. |
| DRL14 | A free text with a piece of a roll in it, such as the `+ 2d6` of `1d8 slashing + 2d6`, gives a note in `outcome.notes` and still rolls. To refuse it would be a major version, because a comment may have a number in it. |
| DRL15 | The error of another notation of the program may suggest this one (`canBeSuggested`), when it reads the formula. With `[rpgdiceroller, rollem]`, a formula that only this notation reads gave an error that did not say so. |
| DRL16 | The five packages of notations have the same setup: the engine from a folder beside, so a package can use what the next version of the engine has; the types of the tests are checked; the coverage has floors; the CI tries the packed file, and runs the tests with the lowest and with the newest engine on npm that `peerDependencies` allows. To publish, one job tests and packs, and another one, which runs no code of a dependency, has the right to publish. |
| DRL17 | In a list of parts, a comparison with another part beside it is an error (`closed`, D106 of diceglot): the documentation says that a comparison is the last thing of a formula, so it is not read in parentheses (SRL3). Before, a new `1d4` beside `4d6 > 3` went in the target, and the total was wrong with no error. |
