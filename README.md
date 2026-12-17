# RentSweep — Solana Rent Audit Ledger

A read-only Solana rent accounting tool built for the **Superteam Vietnam Build Station: Winter Challenge**.

## What it solves
Every SPL Token and Token-2022 account on Solana locks a rent-exempt deposit (~0.00203928 SOL). When users swap out 100% of a token, most wallets leave the zero-balance Associated Token Account open, quietly stranding SOL across dozens of dead accounts.

**RentSweep** audits any public Solana address via standard JSON-RPC (`getBalance` + `getTokenAccountsByOwner` for both SPL Token and Token-2022 programs) without ever requesting a wallet connection or private key:
- Separates open token accounts into **Rent Reclaim (safe zero-balance)**, **Frozen Hold (frozen / restricted closeAuthority safely excluded)**, **Dust Hold (< 0.01)**, and **Active Reserve** vouchers.
- **WMS-Style Chained Reference Ledger**: Every row gets a deterministic Voucher Ref (`RLE-0001`, `RLE-0002`, ...) chained strictly to its previous reference (`prev: OPENING` -> `prev: RLE-0001`), tracking `Before Locked` -> `Reclaim Delta` -> `After Locked` SOL balance.
- **Built-in Reference Integrity QA**: Automatically verifies **0 overlapping/duplicate token account references**, **0 chain breaks**, and **0 lamport reconciliation variance** on every audit snapshot.
- **Solana-Native Protocol Guards**: Automatic `frozen`, `closeAuthority`, and **Token-2022 `withheldAmount` extension** checks (prevents failing on-chain close calls), built-in top Solana mint symbol resolution (`USDC`, `USDT`, `wSOL`, `JUP`, `BONK`, `WIF`, `PYTH`, `JTO`, `JitoSOL`, etc.), live SOL/USD valuation, and optional custom HTTPS RPC input (Helius / QuickNode).
- **Selective Batch Packing & Post-Sweep Reconciliation**: Row-level selection with **12-closes/tx Solana 1,232-byte MTU batching calculator** (`5,000` lamports/tx base fee, net recovery efficiency), collapsible **Post-Sweep Diff** reconciliation preview, and dual output modes: **SPL-Token CLI** or ready-to-run **@solana/web3.js Batched Transaction** script (with `ComputeBudgetProgram.setComputeUnitPrice` and SPL / Token-2022 program dispatch).
- Exports a full accounting-grade CSV ledger (with `audit_batch_ref`, `voucher_no`, `prev_voucher_ref`, `after_locked_lamports`, and `qa_integrity_pass`).

## Architecture
- Zero build step, zero third-party runtime bloat (`index.html`, `styles.css`, `app.js`).
- Direct browser JSON-RPC calls to Solana Mainnet Beta and Devnet with graceful fallback and an offline 42-account audit snapshot for rate-limited environments.

## Running locally
Open `index.html` in any modern browser, or serve locally:
```bash
npx serve .
```
