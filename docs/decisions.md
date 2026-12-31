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
