# Local preview milestone

Base: existing React and Vite project. Keep the bronze design and turn the fake dashboard into a real interaction with a deterministic demo ledger.

- Add automated checks for exact integer amounts, unique references, claim before expiry, refund at or after expiry, and terminal state.
- Exercise the same model from the preview UI. No wallet, keys, RPC, actual value, persistence or cross-device claims.
- Run a clean install, type-check, production build, tests and a browser smoke test. Treat Solidity as an unimplemented scaffold, not a live deployment.
- Document what exists, what does not and the security review gates for future on-chain work. Leave main and any hosting target unchanged.
