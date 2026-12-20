# Arclune verify

Checks that an address on Robinhood Chain (chain ID 4663) or on its development network (46630) is an
[Arclune](https://arclune-apps.vercel.app) Launchpad token, from your own machine, with the same test that Explore runs
before it lists a token. Nothing is signed or sent.

```bash
git clone https://github.com/Arclune-apps/verify && cd verify
npm ci
npx tsx src/cli.ts <token address> [--network mainnet|development]
```

Any contract can emit the `ArcluneLaunch` event, so the event proves nothing. A token with a tax or a hidden mint can
copy it. This check looks at the code instead.

What it checks:

1. **Code.** The runtime bytecode at the address is read from the RPC of the chosen network. An address with no code is
   reported plainly.
2. **Immutables.** The immutable slots (`creator` and `pair`), which differ per token, are zeroed.
3. **Build.** The length and the SHA-256 of the result must equal a known build in `src/builds/`. `current.json` is the
   build in [Arclune-apps/contracts](https://github.com/Arclune-apps/contracts). `legacy.json` holds earlier builds, so
   tokens launched before a contract update still pass.
4. **Network.** A token checked on the wrong network is reported plainly. When the address is a token on the other
   network, the message says which flag to use.

```
$ npx tsx src/cli.ts 0x0000000000000000000000000000000000000001
Not an Arclune token. There is no contract at 0x0000000000000000000000000000000000000001 on Robinhood Chain (4663).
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

## More

- As a library: `import { isArcluneToken } from "./src/verify.ts"; isArcluneToken(code);` where `code` is the hex string
  from `eth_getCode`.
- `npm run typecheck` and `npm test` check the check itself: current and legacy builds, empty code, tampered code and the
  wrong network.

## License

MIT
