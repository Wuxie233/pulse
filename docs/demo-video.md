# Pulse Demo Video

Pulse uses Remotion to generate the hackathon demo video from React scenes, without manual screen recording.

## Render

```bash
cd web
pnpm video:render
```

The render outputs `web/video/pulse-demo.mp4`. The generated file is intentionally ignored by git. The current public submission asset is https://github.com/Wuxie233/pulse/releases/download/demo-video-v1/pulse-demo.mp4.

## Preview

```bash
cd web
pnpm video:studio
```

This opens Remotion Studio for the `PulseHackathonDemo` composition.

## Timeline

- `0:00-0:12` Product promise: Pulse protects Mantle wallets.
- `0:12-0:28` Wallet health scan: deterministic score plus AI explanation.
- `0:28-0:44` Action plan: what users should fix first.
- `0:44-1:00` Mantle proof: report hash published on-chain.
- `1:00-1:14` ERC-8004 identity: Pulse Audit Agent as agent #1.
- `1:14-1:30` Pre-trade firewall: dangerous approval before signing.
- `1:30-1:46` Share and verify: card plus third-party verification page.
- `1:46-2:00` Submission summary: live app, verified contracts, open source.

## Submission checklist

- Video length is 2 minutes.
- Output is public and viewable without login.
- The video shows wallet scan, AI read, proof, ERC-8004 identity, verify page, firewall, and share card.
- The video link is added to DoraHacks and `docs/submission.md`.
