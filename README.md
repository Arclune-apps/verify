# Arclune verify

Checks that an address on Robinhood Chain is an [Arclune](https://arclune-apps.vercel.app) Launchpad token, with the same
test that Explore runs before it lists a token.

Any contract can emit the `ArcluneLaunch` event, so the event proves nothing. A token with a tax or a hidden mint can
copy it. This check looks at the code instead.

## How the check works

| Step | What happens |
| :--- | :--- |
| 1 | Read the runtime bytecode at the address from the RPC of the chosen network |
| 2 | Zero the immutable slots (`creator` and `pair`), which differ per token |
| 3 | Compare the length and the SHA-256 of the result with the known builds in `src/builds/` |

`current.json` is the build in [Arclune-apps/contracts](https://github.com/Arclune-apps/contracts). `legacy.json` holds
earlier builds, so tokens launched before a contract update still pass.

## Run

```bash
npm ci
npx tsx src/cli.ts <token address> [--network mainnet|development]
```

| Network flag | Chain |
| :--- | ---: |
| `mainnet` (default) | 4663 |
| `development` | 46630 |

| Exit code | Meaning |
| ---: | :--- |
| 0 | An Arclune token |
| 1 | Not an Arclune token: no contract at the address, or another contract |
| 2 | Bad input (not an address, unknown network) or the network could not be read |

An address with no code, or a token checked on the wrong network, is reported plainly. When the address is a token on
the other network, the message says which flag to use.

```
$ npx tsx src/cli.ts 0x0000000000000000000000000000000000000001
Not an Arclune token. There is no contract at 0x0000000000000000000000000000000000000001 on Robinhood Chain (4663).
```

## Use as a library

```ts
import { isArcluneToken } from "./src/verify.ts";

isArcluneToken(code); // code: the hex string from eth_getCode
```

## Develop

```bash
npm run typecheck
npm test
```

## Related

| Repository | What it holds |
| :--- | :--- |
| [contracts](https://github.com/Arclune-apps/contracts) | The token source and a script that rebuilds its bytecode |
| [interfaces](https://github.com/Arclune-apps/interfaces) | The ABI and the contract addresses |

## License

[MIT](LICENSE)
