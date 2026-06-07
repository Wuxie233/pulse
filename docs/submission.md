# Pulse — DoraHacks Submission

## One-line pitch

Pulse is the chest x-ray for your onchain wealth: a defensive AI agent that reads your Mantle RWA/yield wallet, scores its health, explains the risks, stops dangerous transactions before you sign, and anchors every report on Mantle for anyone to verify.

## Problem

Mantle RWA and yield holders sit on tokens they can't read (mETH, cmETH, USDY, USDe, mUSD, fBTC, MI4). Raw balances don't reveal concentration, depeg, liquidity, protocol, or approval risk. Most AI x crypto products trade *for* users; almost none help users *understand and protect* what they already hold. One bad unlimited approval can drain a wallet.

## What we built

Three real, working modules on a single editorial, bilingual (en/zh) surface:

1. **Wallet Health Scan** — live Mantle reads (viem multicall + prices) feed a deterministic 5-dimension risk score; a streaming AI narrative explains it. The AI never sets the score.
2. **Pre-Trade Firewall** — decode calldata / tx / contract, deterministic safe/caution/danger verdict, AI explanation with a full-viewport flash.
3. **On-chain Proof + ERC-8004 identity + Share** — canonical report hashes published on Mantle by an ERC-8004-identified agent, re-verifiable at `/verify/[txhash]`, exportable as a shareable health card.

## Track answers (AI x RWA — Application path)

- **What RWA?** Mantle-native RWA / yield-bearing assets: Ondo USDY, mUSD, Ethena USDe, mETH/cmETH, fBTC, plus stablecoins and governance tokens.
- **How does AI play a role?** A deterministic engine scores risk; an LLM (OpenAI-compatible gpt-5.5) turns those scores into a plain-language health report, findings, action plan, and pre-trade verdict explanation — streaming and bilingual, with a deterministic fallback. The audit agent's decisions (report hashes) are written on-chain under an ERC-8004 identity.
- **How is it realized on Mantle?** All portfolio/approval data is read from Mantle; report hashes are published to a `HealthReport` contract on Mantle; the agent is registered on an ERC-8004 Identity Registry on Mantle; third parties verify reports on-chain.

## On-chain (Mantle Sepolia, chainId 5003)

- `HealthReport`: `0x7FBC1e6a364251709e1DeB9566dd033802e0fd5c`
  - Sourcify: https://repo.sourcify.dev/contracts/full_match/5003/0x7FBC1e6a364251709e1DeB9566dd033802e0fd5c/
- `AgentIdentity` (ERC-8004): `0xE52AD27DC7327bc9A9540B5Eabb1E407e6b97E93` — Pulse Audit Agent = agentId 1
  - Sourcify: https://repo.sourcify.dev/contracts/full_match/5003/0xE52AD27DC7327bc9A9540B5Eabb1E407e6b97E93/
- Example live proof tx: `0x056a0b6d786bf8e389ca01644c20779dfda972e0fa08ebb288c832d94a40d8de`
- Explorer: https://sepolia.mantlescan.xyz/

## Links

- Live app: https://pulse.wuxie233.com
- Verify a report: https://pulse.wuxie233.com/verify/0x056a0b6d786bf8e389ca01644c20779dfda972e0fa08ebb288c832d94a40d8de
- Repo: https://github.com/Wuxie233/pulse
- Demo video: https://github.com/Wuxie233/pulse/releases/download/demo-video-v1/pulse-demo.mp4

## Final submission checklist

- [x] Public frontend: https://pulse.wuxie233.com
- [x] Mantle Sepolia contracts deployed.
- [x] Contracts verified through Sourcify full-match.
- [x] ERC-8004 agent identity deployed and linked to Pulse Audit Agent.
- [x] Third-party verification page for published reports.
- [x] Open-source GitHub repo: https://github.com/Wuxie233/pulse
- [x] Demo video generated with Remotion and uploaded publicly.
- [ ] DoraHacks BUIDL form filled with live app, repo, video, contract addresses, and track answers.

## Demo wallets

- `0x1111111111111111111111111111111111111111` — healthy yield wallet
- `0x2222222222222222222222222222222222222222` — high-exposure wallet

## Demo script (2-3 min)

1. Land on Pulse — hero + heartbeat line signal craft.
2. Scan a wallet — base score appears fast; click Generate AI for the streaming bilingual narrative.
3. Walk one finding + the action plan; show the risk radar.
4. Publish proof — a real Mantle Sepolia transaction; show the ERC-8004 agent identity badge.
5. Open `/verify/[txhash]` in a fresh tab — VERIFIED, read straight from Mantle.
6. Open `/pre-trade` — paste a known unlimited approval — Danger flash + AI explanation.
7. Generate the shareable health card.

## Team

- User: product judgment, brand, visual design, copy, demo direction.
- AI agent (full-stack): Next.js frontend, Hardhat contracts, AI layer, data layer, deployment.
