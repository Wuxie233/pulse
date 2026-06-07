# Pulse — Project Conventions

## What this project is

Pulse is a hackathon submission for The Mantle Turing Test Hackathon 2026 on DoraHacks.

One-liner: Take the pulse of your onchain wealth.

Pulse is an AI health check + pre-trade firewall + on-chain proof tool for Mantle RWA and yield wallets. Targeting the AI x RWA Track, Consumer & Viral DApps, Best UI/UX Award, and the 20 Project Deployment Award.

## Who does what

- User: product judgment, brand and visual design, copy, demo video direction
- Agent (Sisyphus): AI full-stack — Next.js frontend, Hardhat contracts, AI layer, data layer, deployment

User does NOT need to write code. User decides product, design, and brand. Agent ships everything else.

## Hard rules

- Never deploy contracts to Mantle Mainnet without explicit user approval
- Never commit `.env`, private keys, or API keys
- Default to Mantle Sepolia (chainId 5003) for all development
- Frontend stack is locked: Next.js 14 App Router + TypeScript + Tailwind + RainbowKit + wagmi + viem + GSAP + Lenis
- Contracts use Solidity 0.8.x + Hardhat + OpenZeppelin
- AI provider is Claude via Anthropic SDK (Sonnet for reports, Haiku for fast checks)
- All numeric UI uses tabular numerals (`font-variant-numeric: tabular-nums`)
- No emojis in code or product copy unless user requests

## Deployment workflow (hackathon mode)

Fast feedback over rigor. Self-hosted, NOT Vercel.

- **Production URL**: `https://pulse.wuxie233.com`
- **Hosting**: user's own server `103.217.190.8`, BaoTa panel + Nginx
- **DNS**: Cloudflare grey-cloud (DNS only) — never orange-cloud unless user requests
- **TLS**: Let's Encrypt via certbot, auto-renew configured
- **Branch model**: `main` is production. No issue / branch / PR workflow for `web/`. Direct commits to `main`.
- **Push-to-deploy**: every push to `main` triggers `git pull && pnpm build && pm2 reload pulse` on the server (or equivalent — to be finalized in Milestone 1)
- **User verifies live**: agent does NOT ask the user to review locally. User refreshes the production URL.
- **Notification**: agent posts a one-line "deployed: X" in QQ after each push.
- **Contract exception**: any Solidity change still needs explicit user approval before deploy to Sepolia OR Mainnet.
- **Pause clause**: if user says "stop and review", agent switches to staged commits until told to resume.

See `docs/deployment.md` for paths, certificates, rollback, and exact nginx setup.

## Source of truth

- Product: `docs/product-spec.md`
- Design: `docs/design-system.md` and `docs/motion-principles.md`
- Competitive map: `docs/competitive-positioning.md`
- Tech: `docs/architecture.md`
- Plan: `docs/roadmap.md`
- Web3 for user: `docs/web3-quickstart.md`

## Subagent rules

When agent delegates work to subagents:
- Subagents NEVER send QQ notifications
- Subagents work on isolated, well-scoped tasks
- All visual / UI work routed to `visual-engineering` category with `gsap-frontend-animation` and `awesome-design-md` skills loaded
