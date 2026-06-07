# Pulse — Architecture

## Stack overview

```
Browser
  Next.js 14 (App Router) + TS + Tailwind + GSAP + Lenis
  RainbowKit + wagmi + viem
  Framer Motion (component micro-animation)
       │
       ▼
Edge / Serverless
  Next.js API routes on Vercel
  Anthropic Claude SDK (Sonnet + Haiku)
  Mantle RPC (read)
  Vercel KV (cache)
       │
       ▼
Mantle Network
  HealthReport contract (writes report hashes)
  ERC-20 tokens and RWA protocols (reads)
```

## Layers

### Frontend (`web/`)

- Next.js 14 App Router, strict TypeScript
- Tailwind with custom tokens generated from `web/lib/design/tokens.ts`
- shadcn/ui as base primitives, restyled to design system
- GSAP + ScrollTrigger + Lenis for hero motion and scroll storytelling
- Framer Motion for component-level micro-animation
- RainbowKit + wagmi + viem for wallet
- View Transitions API for page changes

### Backend (`web/app/api/`)

Next.js API routes, Edge Runtime where possible.

| Route | Method | Purpose |
|---|---|---|
| `/api/scan` | POST `{ address }` | Returns full report JSON |
| `/api/publish` | POST `{ reportId }` | Submits hash on-chain, returns txHash |
| `/api/verify/[txhash]` | GET | On-chain record + recomputed match |
| `/api/pretrade` | POST `{ tx \| target \| calldata }` | Returns verdict + explanation |
| `/api/share/[reportId].png` | GET | Returns 1080×1350 PNG of health card |

### AI layer (`web/lib/ai/`)

- `claude.ts` — Anthropic client with retry, timeout, structured-output enforcement
- `prompts/` — versioned prompt templates per task
- `schema.ts` — Zod schemas for structured output
- `scoring/` — deterministic risk rules (pure functions, no AI)
- `formatter.ts` — turn structured JSON into shareable narrative

### Data layer (`web/lib/data/`)

- `mantle.ts` — RPC client, multicall batches
- `protocols/` — per-protocol read adapters (mETH, USDY, USDe, mUSD, fBTC, Lendle, INIT)
- `assets.ts` — canonical token registry
- `prices.ts` — Pyth + DeFiLlama fallback
- `approvals.ts` — ERC-20 allowance scanner

### Contracts (`contracts/`)

- `src/HealthReport.sol` — main proof contract
- `src/access/AgentAuth.sol` — agent signature gate
- `script/Deploy.s.sol` — deploy script
- `script/Verify.s.sol` — Mantle Explorer verification
- `test/HealthReport.t.sol` — Hardhat tests

## Data flow: a scan

1. User submits `/scan/[address]`
2. Frontend calls `POST /api/scan`
3. API reads:
   - Token balances via multicall (`web/lib/data/mantle.ts`)
   - Protocol positions via per-protocol adapters
   - Approvals via `Allowance` reads
   - Prices via Pyth, DeFiLlama fallback
4. Deterministic scoring: 5 dimensions, weighted to 0-100
5. Send portfolio + scores to Claude Sonnet 4 with versioned prompt
6. Validate returned JSON against Zod schema; retry once on failure
7. Compute `reportHash = keccak256(canonicalize(report))`
8. Cache (Vercel KV, TTL 1h)
9. Return to frontend
10. User clicks "Publish proof"
11. Frontend calls `POST /api/publish`
12. Server signs and submits to HealthReport contract via Pulse agent wallet
13. Returns txHash, contract address, network
14. Frontend renders proof card and triggers share PNG generation

## Contract design

### `HealthReport.sol` sketch

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HealthReport {
  struct Report {
    address wallet;
    uint16  score;          // 0..1000 for sub-percent precision
    bytes32 reportHash;
    bytes32 portfolioHash;
    uint64  timestamp;
    address agent;
  }

  mapping(address => Report[]) public reports;
  mapping(address => bool) public isAgent;
  address public owner;

  event ReportPublished(
    address indexed wallet,
    uint16 score,
    bytes32 reportHash,
    bytes32 portfolioHash,
    uint64 timestamp,
    address agent
  );

  modifier onlyOwner() { require(msg.sender == owner, "not owner"); _; }
  modifier onlyAgent() { require(isAgent[msg.sender], "not agent"); _; }

  constructor() { owner = msg.sender; isAgent[msg.sender] = true; }

  function setAgent(address agent, bool allowed) external onlyOwner { isAgent[agent] = allowed; }

  function publishReport(
    address wallet,
    uint16 score,
    bytes32 reportHash,
    bytes32 portfolioHash
  ) external onlyAgent {
    Report memory r = Report({
      wallet: wallet,
      score: score,
      reportHash: reportHash,
      portfolioHash: portfolioHash,
      timestamp: uint64(block.timestamp),
      agent: msg.sender
    });
    reports[wallet].push(r);
    emit ReportPublished(wallet, score, reportHash, portfolioHash, uint64(block.timestamp), msg.sender);
  }

  function getLatestReport(address wallet) external view returns (Report memory) {
    uint256 n = reports[wallet].length;
    require(n > 0, "no reports");
    return reports[wallet][n - 1];
  }

  function getReportCount(address wallet) external view returns (uint256) {
    return reports[wallet].length;
  }
}
```

## Caching strategy

- Vercel KV for scan results, TTL 1h, key normalized to `scan:0x{lower}`
- Always cache pre-trade verdicts? No. Always fresh.
- Share card PNG cached at the edge with `Cache-Control: public, max-age=86400`

## Performance budgets

- TTFP on landing < 1.5s
- Time to first scan result < 30s (cold), < 1s (cached)
- Cumulative Layout Shift = 0
- Hero animation idle CPU after settle < 5%

## Security

- HealthReport: only whitelisted agent addresses can publish
- Agent address is a server-side hot wallet, funded with minimal MNT
- All read ops are public
- Frontend is read-only by default; user signs only when they choose to publish
- Pre-trade firewall never auto-submits anything
- API rate-limited by IP
- All API routes validate input with Zod

## Repo layout (target)

```
pulse/
  AGENTS.md
  README.md
  docs/
    product-spec.md
    design-system.md
    motion-principles.md
    competitive-positioning.md
    web3-quickstart.md
    architecture.md
    roadmap.md
  contracts/
    src/
      HealthReport.sol
    script/
      Deploy.s.sol
    test/
      HealthReport.t.sol
    hardhat.config.ts
    package.json
  web/
    app/
      page.tsx                       landing
      scan/[address]/page.tsx
      pre-trade/page.tsx
      verify/[txhash]/page.tsx
      share/[reportId]/page.tsx
      api/
        scan/route.ts
        publish/route.ts
        verify/[txhash]/route.ts
        pretrade/route.ts
        share/[reportId].png/route.tsx
    components/
      ui/                            base primitives (shadcn-derived)
      report/                        score, radar, finding, action, asset
      brand/                         heartbeat, wordmark, share card
      common/                        ConnectWallet, Cursor, Lenis provider
    lib/
      ai/
      data/
      design/tokens.ts
      hooks/
      wagmi.ts
    public/
      fonts/
      brand/
    tailwind.config.ts
    next.config.ts
    package.json
```

## Deployment plan

- **Frontend hosting**: user's own server (`103.217.190.8`), BaoTa panel + Nginx + Let's Encrypt
- **Process manager**: PM2 (planned) running Next.js on `127.0.0.1:3010`
- **Public URL**: `https://pulse.wuxie233.com` (Cloudflare DNS-only / grey-cloud)
- **Auto deploy**: push to `main` → `git pull && pnpm build && pm2 reload pulse` (or webhook equivalent — finalize in Milestone 1)
- **Contracts**: Hardhat → Mantle Sepolia first, Mantle Mainnet only after explicit user approval
- **Env vars**: PM2 ecosystem file on the server; never committed to repo

See `docs/deployment.md` for the full path / certificate / rollback reference.
