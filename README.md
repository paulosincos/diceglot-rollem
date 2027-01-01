# diceglot-rollem

Reads the dice notation of Rollem, the Discord bot, for [diceglot](https://github.com/paulosincos/diceglot), a dice engine for JavaScript and TypeScript: `3d8k2`, `7d10>>8`, `5d6++1`, `4#1d20+2`.

This is an independent project, not affiliated with, endorsed by or sponsored by Rollem. The name belongs to its owner, and is used here only to say which notation this is. The package was written from the public documentation, has none of the code of the bot, and was not compared with rolls made in it. It is not a bot, and it does not talk to Discord.

## Install

```sh
npm install diceglot diceglot-rollem
```

It needs version 2 of diceglot, from 2.4.0 on.

## Use

Give the notation to the engine, alone or with others:

```ts
import { createEngine, random, rpgdiceroller } from 'diceglot';
import { rollem } from 'diceglot-rollem';

const engine = createEngine({ notation: [rollem, rpgdiceroller] });

const pool = engine.roll('5d10>>7 lockpicking', {
  random: random.sequence([0.05, 0.95, 0.65, 0.35, 0.75]),
});
pool.text; // → '5d10>>7 = [10*, 8*, 7*, 4, 1] = 3 (lockpicking)'
pool.total; // → 3
```

The package exports one thing, `rollem`, and `diceglot` is a peer dependency: the program and the notation must use the same copy of the engine.

## Documentation

- [The notation](docs/notation.md): what can be written, what differs, and what the documentation of Rollem leaves in doubt.
- [Safeguards](docs/safeguards.md), [decisions](docs/decisions.md) and [compromises](docs/compromises.md): the limits and the choices behind the code.
- [The guides of diceglot](https://github.com/paulosincos/diceglot/tree/main/docs): results, errors, limits, dice from outside and editing a roll work here as in any notation.

## Roadmap

This is a guide of direction, not a commitment: there is no promise and no date, and the order says nothing.

- **Compare with the bot.** Roll the [points in doubt](docs/notation.md#in-doubt) in it, and follow what it does. Then the formulas that need parentheses today can be read without them.
- **Show the value of each die after `++` and `--`.** Today the breakdown shows the faces that fell, and the total is right. It needs a change in diceglot.

Ideas and use cases are welcome in the [issues](https://github.com/paulosincos/diceglot-rollem/issues).

## Versions

The package follows [semantic versioning](https://semver.org), at its own pace: its version says nothing about the one of the engine. The `peerDependencies` say which versions of `diceglot` it works with, now any 2.x from 2.6.0 on.

- **Major:** an export leaves or changes, a formula that was read is refused or means something else, the same random numbers give another result, or the package needs a new major version of `diceglot`.
- **Minor:** a new export, a new formula that is read, or a newer 2.x of `diceglot` is needed.
- **Patch:** a fix. A formula that did not do what Rollem does, such as one of the [points in doubt](docs/notation.md#in-doubt), may change its result, and the [CHANGELOG](https://github.com/paulosincos/diceglot-rollem/blob/main/CHANGELOG.md) says so.

## Development

The tests use [diceglot](https://github.com/paulosincos/diceglot) from a folder beside this one. Clone it there, run `npm ci && npm run build` in it, and then `npm ci` here. It needs Node 22.18 or later.

```sh
npm run check   # types
npm run lint
npm test
npm run test:coverage   # with its floors
npm run build
npm run test:package    # the packed file, as a program gets it
```

## License

[MIT](LICENSE).
