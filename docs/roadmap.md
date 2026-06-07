# Pulse — Roadmap

- Submission deadline: 2026-06-15 15:59 UTC (hard ceiling, target submit at 12:00 UTC)
- Working mode: ship-as-you-go, no day locks. Every push goes live on `https://pulse.wuxie233.com`.

Two tracks in parallel: [user] design + product judgment, [agent] engineering + AI.

---

## Milestone 0 — Foundation (in progress)

- [x] Project skeleton + foundation docs
- [x] Cloudflare DNS A record (grey cloud) for `pulse.wuxie233.com`
- [x] Nginx vhost + Let's Encrypt SSL on the server
- [x] Static placeholder page live at `https://pulse.wuxie233.com`
- [ ] User reads `product-spec.md`, `design-system.md`, this roadmap
- [ ] User starts brand-one-page (logo lockup, font pairing, color tokens applied to real Pulse marks)

## Milestone 1 — Web shell + design system in code

- [ ] Scaffold Next.js 14 in `web/`
- [ ] `lib/design/tokens.ts` exports the full design system; Tailwind config consumes it
- [ ] Card primitives (white + color variants), Section primitives (white / Bone / Cobalt full-bleed)
- [ ] GSAP + Lenis + base motion utilities
- [ ] Custom cursor scaffold (hero scope only)
- [ ] Init git repo, push to GitHub
- [ ] PM2 or systemd service runs Next.js on `127.0.0.1:3010`
- [ ] Switch nginx `location /` from static to `proxy_pass http://127.0.0.1:3010`
- [ ] Push-to-deploy script (`git pull && pnpm build && pm2 reload pulse`) or equivalent
- [ ] First Next.js page live on `pulse.wuxie233.com`

## Milestone 2 — Landing page

- [ ] Hero with heartbeat draw animation
- [ ] Wallet address input + validation
- [ ] Editorial scroll storytelling
- [ ] Cobalt CTA panel
- [ ] Mobile responsive
- [ ] RainbowKit + wagmi config for Mantle Sepolia and Mainnet

## Milestone 3 — Smart contract + data layer

- [ ] `HealthReport.sol` written, tested, deployed to Mantle Sepolia, verified on explorer
- [ ] Mantle RPC client + multicall
- [ ] Asset registry for top 8 RWA / yield tokens
- [ ] Protocol adapters (mETH, cmETH, USDY, USDe, mUSD, fBTC + 2 lending)
- [ ] Approval scanner (ERC-20 allowance probe)
- [ ] Prices (Pyth + DeFiLlama fallback)

## Milestone 4 — Risk engine + Claude integration

- [ ] Deterministic risk scoring engine (5 dimensions)
- [ ] Claude Sonnet prompt v1 + Zod schema validation
- [ ] `POST /api/scan` returns structured report
- [ ] Loading state art moment (breathing dot + status stagger)

## Milestone 5 — Scan report UI

- [ ] Score hero (Cobalt full-bleed, count-up)
- [ ] Risk radar (SVG, GSAP draw)
- [ ] Top findings (3 cards, colored)
- [ ] Action plan (numbered, magnetic CTAs)
- [ ] Asset grid (white cards + category stripes)
- [ ] Approval watchlist (white card + crimson dots)

## Milestone 6 — On-chain proof + share

- [ ] `POST /api/publish` signs and submits to HealthReport
- [ ] On-chain proof card
- [ ] `/verify/[txhash]` recompute + match page
- [ ] Share card PNG (`@vercel/og` or `satori`)
- [ ] `/share/[reportId]` public landing

## Milestone 7 — Pre-trade firewall

- [ ] `/pre-trade` page
- [ ] Claude Haiku integration for verdicts
- [ ] Full-viewport flash animation (Verde / Amber / Crimson)
- [ ] Verdict body with explanation and alternative

## Milestone 8 — Polish + demo

- [ ] Motion pass: timeline polish, stagger reveals, magnetic CTAs, page transitions
- [ ] Empty / error states across all pages
- [ ] Performance pass: code-split, image opt, font preload
- [ ] Lighthouse + accessibility audit

## Milestone 9 — Mainnet + demo wallet

- [ ] **Decision point**: deploy `HealthReport.sol` to Mantle Mainnet (needs explicit user approval)
- [ ] Verify on Mantle Explorer
- [ ] Switch frontend env to Mainnet
- [ ] Curate 1-2 demo wallets with interesting positions

## Milestone 10 — Submission

- [ ] Final README: setup, architecture, addresses, demo wallet, links
- [ ] Repo hygiene: no keys committed, `.env.example`
- [ ] Demo video recorded, narrated, edited (2-3 min)
- [ ] DoraHacks BUIDL draft → reviewed → submitted

Hard ceiling: 2026-06-15 15:59 UTC. Target submit 12:00 UTC. No work after the ceiling.

---

## Cut list (in order, if we run late)

1. Mobile PWA
2. ERC-8004 agent identity registration
3. Daily watchlist alerts
4. Multi-wallet aggregation
5. History trend chart
6. `/about` brand page

We do not cut: scan, score, findings, actions, approvals, publish, verify, share, firewall.

## Daily ritual

- After each push to main: agent posts a one-line "deployed: X" in QQ
- User refreshes `pulse.wuxie233.com`, gives feedback in chat
- Agent iterates same-day when feedback comes in
- No fixed standup, no fixed eod — just continuous shipping
