# Web3 Quickstart for Pulse

## Goal

Get you (the user) from zero Web3 knowledge to "I can read this project and make product calls" in 3 short sessions. You will NOT need to write Solidity or wire wallets. The agent does all of that. You just need the mental model.

## Session 1 — Wallet and Mantle (90 minutes)

### Install
- Install MetaMask browser extension
- Bookmark Mantle Sepolia explorer: https://sepolia.mantlescan.xyz

### Add Mantle Sepolia to MetaMask

| Field | Value |
|---|---|
| Network name | Mantle Sepolia |
| RPC URL | https://rpc.sepolia.mantle.xyz |
| Chain ID | 5003 |
| Currency symbol | MNT |
| Block explorer | https://sepolia.mantlescan.xyz |

### Get test MNT
- Faucet: https://faucet.sepolia.mantle.xyz
- Drip a small amount into your wallet

### Read (10 min)
- Mantle overview: https://docs.mantle.xyz/network/introduction/overviews.md
- What is Web3 (Ethereum.org): https://ethereum.org/en/web3/

### Goal of session 1
You can connect a wallet to a website, send a tx on a testnet, and find that tx in the explorer.

## Session 2 — Smart contracts and the report contract (90 minutes)

### Mental model (read first, no code)

- A **smart contract** is a program with an address. You "call" a function on it by sending a transaction. The transaction can change storage and emit events.
- An **ERC-20** is a contract following a standard interface for fungible tokens.
- An **approval** is when you say to a contract "you may move N of my X tokens." This is the most common attack surface in DeFi. Pulse's Approval Watchlist exists because of this.
- A **verified contract** is one whose source code has been published. The explorer can show human-readable functions.
- An **event** is structured data a contract emits during a transaction. It's how the frontend learns what happened.

### Pulse's contract in plain English

We write one contract: `HealthReport.sol`.
- It stores: wallet address, score, reportHash, portfolioHash, timestamp, agent address
- Only Pulse's agent address can call `publishReport(...)`
- Anyone can call `getLatestReport(wallet)` and `verifyReport(...)` to read

That's it. No payments, no NFTs, no governance. The contract's only job is to be the canonical "this report existed at this time" notary.

### Read these files when the agent has scaffolded them

- `pulse/contracts/src/HealthReport.sol`
- `pulse/contracts/scripts/deploy.ts`

You don't have to modify anything. Just read once.

### Goal of session 2
You can explain "what does Pulse store on Mantle and why" to a non-technical person in 2 sentences.

## Session 3 — Connecting wallets in the app (60 minutes)

### Mental model

- **RainbowKit** gives the "Connect Wallet" button
- **wagmi** gives React hooks (`useAccount`, `useBalance`, `useContractRead`, `useContractWrite`)
- **viem** is the low-level library doing the actual RPC calls

### Read these files when scaffolded

- `pulse/web/lib/wagmi.ts` — Mantle network config
- `pulse/web/components/ConnectWallet.tsx` — the button

You don't modify them. The agent owns this.

### Goal of session 3
You understand the difference between "reading from a contract" (free, instant) and "writing to a contract" (costs gas, needs signature).

## Cheatsheet

### Mantle networks

| Network | Chain ID | RPC | Explorer |
|---|---|---|---|
| Mainnet | 5000 | https://rpc.mantle.xyz | https://mantlescan.xyz |
| Sepolia | 5003 | https://rpc.sepolia.mantle.xyz | https://sepolia.mantlescan.xyz |

### Mantle RWA / yield token quick reference (Mainnet)

| Symbol | What | Note |
|---|---|---|
| mETH | Mantle Liquid Staked ETH | Mantle's flagship LST |
| cmETH | Mantle Restaked ETH | mETH wrapped for restaking yield |
| USDY | Ondo Yield USD | Yield-bearing USD-pegged RWA |
| USDe | Ethena USD | Synthetic USD |
| mUSD | Mantle USD | Mantle native stable |
| fBTC | Wrapped BTC variant | BTC on Mantle |
| MNT | Mantle native gas token | Used for gas |

Canonical addresses live in `web/lib/assets.ts`. Don't memorize.

### Terms you will see

| Term | Meaning |
|---|---|
| Gas | The fee paid in MNT to run a transaction |
| Nonce | A per-account counter, each tx must use the next one |
| Receipt | What comes back after a tx is mined, includes events |
| Log / Event | Structured data emitted during a tx |
| ABI | JSON describing a contract's functions and events |
| EOA | Externally-owned account, a regular wallet |
| Contract account | An account that runs code when called |

## What you do NOT need to learn

- Hardhat config — agent owns it
- Solidity syntax — agent owns it
- Frontend wallet wiring — agent owns it
- Subgraphs / indexing — not used in v1
- L1 ↔ L2 bridging — not used in v1
- Tokenomics — not relevant

## When stuck

Open this file or `AGENTS.md` and ask the agent. Don't go off and read random crypto tutorials. They will confuse the picture.
