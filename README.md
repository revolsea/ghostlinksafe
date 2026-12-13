# GhostLinkSafe

**A local, open-source prototype of link-based transfers.** Try the full claim and refund lifecycle with simulated credits. The preview does not connect to a wallet, contact a blockchain, or move real assets.

## Run the preview

Requirements: Node.js 24 and npm.

    npm ci --ignore-scripts
    npm run dev -- --host 127.0.0.1

Open the localhost URL printed by Vite (normally http://127.0.0.1:5173).

1. Create a transfer using some of the sender’s 1,000 demo credits.
2. Use **Claim demo credits** before expiry. A completed transfer cannot be claimed or refunded twice.
3. Create another transfer and use **Advance demo clock 1 min** to reach the expiry. Use **Refund demo credits** to return its credits to the sender.
4. Paste a reference or demo link into **Find transfer** to find it again. Demo data is stored in memory in this tab, not shared with other people or sessions. Reloading resets the demo.

## Verification

    npm test
    npm run typecheck
    npm run build
    npx playwright install chromium
    npm run test:browser

The browser suite starts the Vite preview on localhost using the build in `dist/`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if you already have a compatible Chrome/Chromium executable. GitHub Actions was configured to run these checks on pull requests; no deployment is part of that workflow.

## What is implemented

- React/Vite preview with a local ledger, transfer history, and simulated sender and recipient balances.
- Explicit pending, claimed, expired, and refunded states, with an exact deadline boundary.
- Unit and browser tests for create, claim, refund, input validation, and session isolation.

## What is not implemented

The Solidity contract is a scaffold with no transfer logic. There is no testnet or mainnet deployment in this milestone. Demo links are local references, not secrets, cryptographic proofs, or payment instructions. Earlier whitepapers and pitch material describe **proposals**, not implemented features.

Before integrating wallets or moving any assets: define the recipient authorization model, validate expiry and refund invariants on a local chain, commission an independent security review, and verify deployment addresses on a testnet with test assets only. See [Security](SECURITY.md) and [Contributing](CONTRIBUTING.md).

Licensed under [MIT](LICENSE).
