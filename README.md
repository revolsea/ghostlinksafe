# GhostLinkSafe

**A link with a deadline.** An open-source browser playground for understanding how a time-bound transfer is created, claimed, or refunded. It uses **simulated credits only**. There is no wallet, RPC, backend, or real money.

[Open the demo](https://revolsea.github.io/ghostlinksafe/) · [Claim example](https://revolsea.github.io/ghostlinksafe/#example=claim) · [Refund example](https://revolsea.github.io/ghostlinksafe/#example=refund) · [Read the model](docs/MODEL.md)

![GhostLinkSafe demo showing the transfer lifecycle and balances](docs/preview.webp)

## Try it

1. Load a guided example or create a transfer with part of the sender’s 1,000 demo credits.
2. Claim the credits before the deadline. The same transfer cannot settle twice.
3. To test a refund, load a fresh transfer and advance the demo clock. At or after the deadline, refund returns the held credits to the sender.
4. The sender, held demo credits, and recipient balances trace each movement. **Copy local reference** finds a transfer only in the current tab. **Share example** opens a fresh claim or refund exercise on another device without sharing any balance or transfer. Reloading resets the ledger.

## Run and verify locally

Requires Node.js 24 and npm.

    npm ci --ignore-scripts
    npm run dev -- --host 127.0.0.1

Open the localhost URL printed by Vite. To run the same checks as CI:

    npm test
    npm run typecheck
    npm run build
    npx playwright install chromium
    npm run test:browser

The browser suite exercises the production build, validates mobile behavior, and checks that the claim flow makes no outbound requests. GitHub Pages publishes only verified static output from the default branch.

## Project scope

The maintained product is the simulation. It is useful for learning, testing interface behavior around expiry, and discussing transfer state machines without risk. It is not a payment service and must not be used to send or store assets. The Solidity directory is an unimplemented scaffold. Earlier whitepapers describe proposals, not production behavior.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT License](LICENSE)
