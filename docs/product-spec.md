# Pulse — Product Spec

## Vision

Pulse is the chest x-ray for your onchain wealth.

Drop in a wallet address and Pulse reads your Mantle RWA and yield positions, scores your portfolio's health, explains the top risks in plain English, and warns you before you sign a dangerous transaction. Every report is anchored on Mantle and can be shared as a designed card.

## Why now

The Mantle Turing Test Hackathon 2026 rewards AI agents that make verifiable decisions on-chain. Most submissions chase trading or yield optimization. Pulse takes the opposite stance: a defensive, consumer-first AI agent that protects users instead of trading for them. This is a Bloomberg-quality product on a consumer surface.

## Direct competitor

**StockPilot AI** — full xStocks portfolio manager on Mantle Mainnet, 6-tab heavy product, https://app.stockpilotai.xyz

Our wedge: lighter Web3 surface, broader RWA coverage, AI explanation as the product, viral shareable card, Awwwards-grade editorial UI.

See `competitive-positioning.md` for the full map.

## Target users

- Mantle RWA / yield holders who can't read their own wallets
- Web3 newcomers staring at unfamiliar tokens (mETH, USDY, USDe, mUSD, fBTC, cmETH, MI4)
- Anyone who's been burned by a bad approval
- DeFi-curious users who don't want to trade, just understand

## Core user journeys

### Journey 1 — Scan my wallet

1. Land on Pulse, see the heartbeat hero
2. Paste address or connect wallet
3. Loading state shows a breathing dot while data streams
4. Score reveals with count-up animation
5. Scroll through: risk radar, top findings, action plan, asset cards, approvals
6. Click "Publish proof" to anchor the report hash to Mantle
7. Generate shareable card, download or post to X

### Journey 2 — Pre-trade firewall

1. About to sign a transaction or grant an approval
2. Open Pulse `/pre-trade`
3. Paste calldata, tx hash, or target contract
4. Pulse returns safe / caution / danger with full-viewport flash
5. AI explains why in plain English, gives a comparable case, suggests an alternative

### Journey 3 — Verify a report

1. Receive a Pulse health card or link from someone
2. Open `/verify/[txhash]`
3. Pulse pulls the on-chain record, re-derives the report, shows verified or mismatch

## Features

### MVP (must ship by 2026-06-15)

- Wallet health scan with 5 risk dimensions
- AI top findings (3 cards)
- AI action plan (3-5 numbered items, each with a CTA)
- Asset cards (per-position with category color stripe)
- Approval watchlist with revoke link
- On-chain proof publishing to Mantle
- `/verify/[txhash]` third-party verification page
- 1080×1350 PNG health card (downloadable + shareable URL)
- Pre-trade firewall (tx hash, target address, or pasted calldata)
- Editorial landing with scroll storytelling
- Mobile responsive

### Advanced (ship if time permits, in priority order)

1. History trend chart for the same wallet
2. Multi-wallet aggregation
3. Daily watchlist with email/X DM alerts
4. ERC-8004 agent identity for the Pulse audit agent
5. Mobile PWA

### Explicitly out of scope

- Trading, swap, bridge, pool
- Auto-rebalance
- Telegram bot
- Multi-chain
- Account system (wallet = identity)

## Information architecture

### Pages

| Route | Purpose |
|---|---|
| `/` | Landing — brand, value, CTA |
| `/scan/[address]` | Main report (single scroll, no tabs) |
| `/pre-trade` | Firewall page |
| `/verify/[txhash]` | Third-party verification |
| `/share/[reportId]` | Public share landing |
| `/about` | Brand + team + tech (optional) |

### `/scan/[address]` sections (top to bottom, single scroll)

1. Address header — wallet + chain badge + Re-scan + Publish
2. Hero score — massive number + ring + health label + 1-line AI summary
3. Risk radar — 5 dimensions on one card, interactive
4. Top findings — 3 editorial cards
5. Action plan — 3-5 numbered cards with magnetic CTAs
6. Assets — grid of asset cards with category color stripes
7. Approval watchlist — compact rows with revoke buttons
8. On-chain proof — txHash + timestamp + explorer link + copy
9. Share card — preview + Generate / Download / Copy link / Post to X

## Data model

### On-chain (HealthReport contract on Mantle)

```solidity
struct Report {
  address wallet;
  uint16  score;          // 0..1000 for sub-percent precision
  bytes32 reportHash;     // hash of canonicalized report JSON
  bytes32 portfolioHash;  // hash of the portfolio snapshot
  uint64  timestamp;
  address agent;          // Pulse audit agent address
}
mapping(address => Report[]) public reports;
event ReportPublished(address indexed wallet, uint16 score, bytes32 reportHash, uint64 timestamp, address agent);
```

### Off-chain

- KV cache: wallet → most recent report (TTL 1h)
- Asset registry (in code): canonical Mantle protocol + token addresses
- Risk rule registry: versioned deterministic rules

## Risk model

Score = weighted blend of 5 dimensions, each 0-100:

| Dimension | What it measures | Weight |
|---|---|---|
| Concentration | Share of value in single asset / single protocol | 25 |
| Liquidity | Depth-to-position ratio across DEX/lending | 15 |
| Depeg / Oracle | Deviation history, oracle source quality | 20 |
| Protocol | TVL, audit, age, incident history | 25 |
| Approval | Open ERC-20 approvals, infinite approvals, age, spender risk | 15 |

Final score normalized to 0-100. Health label thresholds:
- 85-100 Healthy
- 65-84 Watch
- 40-64 Strained
- 0-39 Critical

The AI never sets the score. AI explains the score and surfaces findings derived from the deterministic engine.

## AI design

### Two-model split

| Model | Use | Latency target |
|---|---|---|
| Claude Sonnet 4 (or current) | Full health report narrative, findings, action plan | < 15s |
| Claude Haiku 4 | Pre-trade firewall fast verdict | < 3s |

### Inputs to Sonnet

- Wallet snapshot (assets, USD values, protocol distribution)
- Approval list
- Deterministic risk scores per dimension
- Protocol metadata cards
- Recent 30-day on-chain activity summary

### Output schema (strict JSON)

```json
{
  "summary": "string (1-2 sentences)",
  "findings": [
    { "title": "string", "severity": "low|medium|high|critical", "body": "string", "metric": { "label": "string", "value": "string" } }
  ],
  "actions": [
    { "title": "string", "rationale": "string", "cta": { "label": "string", "href": "string|null" } }
  ],
  "category_notes": {
    "concentration": "string",
    "liquidity": "string",
    "depeg": "string",
    "protocol": "string",
    "approval": "string"
  }
}
```

Schema validated with Zod. Single retry on failure. Fallback narrative if AI is unavailable.

## Success metrics

### Hackathon evaluation

- All 20 Project Deployment Award checklist items met
- Live Mantle Mainnet contract verified on Mantle Explorer
- Demo video 2-3 minutes, polished
- README with architecture, contract addresses, setup
- Mobile responsive
- Submitted with track alignment to Best UI/UX, AI x RWA, Consumer & Viral DApps

### Product (post-submission, nice-to-have signals)

- Time from landing to first score < 30s
- Share card download rate > 15%
- Average session > 90s

## Non-goals

- Don't try to be a portfolio manager
- Don't try to be a tax tool
- Don't try to be a yield optimizer
- Don't add a "Pro" tier
- Don't add custom branding for partners
