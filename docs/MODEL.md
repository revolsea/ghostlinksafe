# Simulation model

GhostLinkSafe is a teaching tool for time-bound transfer interfaces. It has no blockchain client, wallet integration, credentials, backend, or real financial activity. The optional legacy Solidity directory is unimplemented and is not built or deployed by CI.

| State | Before deadline | At or after deadline | Credits |
| --- | --- | --- | --- |
| Pending | Claim | Refund | Held |
| Claimed | No further action | No further action | Recipient |
| Refunded | No further action | No further action | Sender |

The UI displays an expired pending transfer as “Expired · refund available.” A deadline is exclusive for claims and inclusive for refunds. Amounts are positive integers, capped by the demo sender balance. Available, held and claimed credits always total the starting 1,000 credits.

## What links mean

- A reference identifies an existing transfer in the current tab’s memory. Copying it is a UI exercise; it is not a bearer credential, authorization proof or redeemable instrument. Reloading clears the ledger.
- Example URLs only contain a fixed preset name (`claim` or `refund`). They do not encode balances, transfer state or personal information. Nothing is created until the visitor chooses to load an example.
- The demo clock is deliberately mutable for teaching. It must never be used to authorize transactions or enforce deadlines outside the simulation.

The main-branch GitHub Pages job publishes verified static files only. It runs after tests pass. There is no deployment to any chain.
