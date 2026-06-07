import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type Scene = {
  start: number;
  duration: number;
  eyebrow: string;
  title: string;
  body: string;
  accent: string;
  panel: "scan" | "ai" | "proof" | "verify" | "firewall" | "share";
};

const scenes: Scene[] = [
  {
    start: 0,
    duration: 360,
    eyebrow: "Pulse for Mantle",
    title: "Read and protect your onchain wealth.",
    body: "Pulse turns a Mantle RWA and yield wallet into a health check people can understand before risk becomes loss.",
    accent: "#ff5c28",
    panel: "scan",
  },
  {
    start: 360,
    duration: 480,
    eyebrow: "Wallet Health Scan",
    title: "Rules score the wallet. AI explains the story.",
    body: "A deterministic engine reads holdings, approvals, protocol exposure, liquidity, and depeg risk. The AI writes the plain-language report only after the score is fixed.",
    accent: "#1b3dff",
    panel: "ai",
  },
  {
    start: 840,
    duration: 480,
    eyebrow: "Action Plan",
    title: "The report says what to fix first.",
    body: "Pulse prioritizes the riskiest approvals, concentrated assets, and protocol exposures so users leave with the next safe action.",
    accent: "#0f5132",
    panel: "scan",
  },
  {
    start: 1320,
    duration: 480,
    eyebrow: "On-chain Proof",
    title: "Every shared report can carry a Mantle trail.",
    body: "The Pulse audit agent publishes the canonical report hash to Mantle Sepolia through the verified HealthReport contract.",
    accent: "#ff5c28",
    panel: "proof",
  },
  {
    start: 1800,
    duration: 420,
    eyebrow: "ERC-8004 Agent Identity",
    title: "The AI agent is identifiable on-chain.",
    body: "AgentIdentity registers Pulse Audit Agent as ERC-8004 agent #1, so reports are attributable to a verifiable agent identity.",
    accent: "#1b3dff",
    panel: "verify",
  },
  {
    start: 2220,
    duration: 480,
    eyebrow: "Pre-trade Firewall",
    title: "Check dangerous transactions before signing.",
    body: "Paste calldata, a transaction hash, or a contract. Pulse flags unlimited approvals and risky delegated transfers before the wallet signs.",
    accent: "#dc2626",
    panel: "firewall",
  },
  {
    start: 2700,
    duration: 480,
    eyebrow: "Share + Verify",
    title: "A health card that is not just a screenshot.",
    body: "The share card points back to a live app and a third-party verification page that reads the Mantle transaction itself.",
    accent: "#0f5132",
    panel: "share",
  },
  {
    start: 3180,
    duration: 420,
    eyebrow: "Submission Ready",
    title: "Live product, verified contracts, automated demo.",
    body: "Pulse is ready for DoraHacks with a public frontend, open-source repo, Remotion-generated video, and Mantle Sepolia proof links.",
    accent: "#ff5c28",
    panel: "verify",
  },
];

function activeScene(frame: number) {
  return (
    scenes.find((scene) => frame >= scene.start && frame < scene.start + scene.duration) ??
    scenes[scenes.length - 1]
  );
}

function progressForScene(frame: number, scene: Scene) {
  return Math.min(Math.max((frame - scene.start) / scene.duration, 0), 1);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AbsoluteFill
      style={{
        background: "#fafaf7",
        color: "#0a0a0a",
        fontFamily: "Inter, Arial, sans-serif",
        padding: 72,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 26,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
        }}
      >
        <div style={{ fontFamily: "Georgia, serif", fontSize: 42, letterSpacing: "-0.02em" }}>
          Pulse
        </div>
        <div>pulse.wuxie233.com</div>
      </div>
      {children}
    </AbsoluteFill>
  );
}

function Heartline({ accent }: { accent: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sweep = interpolate(frame % (fps * 3), [0, fps * 3], [-240, 1680]);

  return (
    <div style={{ position: "relative", height: 120, overflow: "hidden" }}>
      <svg width="100%" height="120" viewBox="0 0 1560 120" fill="none">
        <path
          d="M0 74H250L300 74L334 34L390 104L442 74H650L690 74L724 48L760 74H1560"
          stroke="#0a0a0a"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.16"
        />
        <path
          d="M0 74H250L300 74L334 34L390 104L442 74H650L690 74L724 48L760 74H1560"
          stroke={accent}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray="260 1300"
          strokeDashoffset={-sweep}
        />
      </svg>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div
      style={{
        border: "1px solid #e8e5de",
        borderRadius: 24,
        padding: 28,
        background: "#ffffff",
      }}
    >
      <div style={{ color: "#6b6b6b", fontSize: 18, letterSpacing: "0.14em", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ color: accent, fontSize: 58, fontVariantNumeric: "tabular-nums", marginTop: 10 }}>
        {value}
      </div>
    </div>
  );
}

function ProductPanel({ scene, progress }: { scene: Scene; progress: number }) {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 42) * 10;
  const pulse = interpolate(Math.sin(frame / 18), [-1, 1], [0.45, 1]);

  const commonCard = {
    border: "1px solid #e8e5de",
    borderRadius: 32,
    background: "#ffffff",
    boxShadow: "0 24px 80px rgba(10,10,10,0.08)",
  } as const;

  if (scene.panel === "firewall") {
    return (
      <div style={{ ...commonCard, padding: 38, transform: `translateY(${drift}px)` }}>
        <div style={{ color: "#dc2626", fontSize: 28, letterSpacing: "0.16em", textTransform: "uppercase" }}>
          Danger
        </div>
        <div style={{ fontSize: 62, lineHeight: 1.02, marginTop: 18 }}>Unlimited approval detected.</div>
        <div style={{ marginTop: 34, height: 14, borderRadius: 999, background: "#ffe8dc", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: "42%",
              background: "#dc2626",
              transform: `translateX(${interpolate(progress, [0, 1], [-110, 260])}%)`,
            }}
          />
        </div>
        <div style={{ marginTop: 34, display: "grid", gap: 16, color: "#1a1a1a", fontSize: 28 }}>
          <div>Spender: unknown contract</div>
          <div>Allowance: unlimited</div>
          <div>Recommendation: do not sign before review</div>
        </div>
      </div>
    );
  }

  if (scene.panel === "verify") {
    return (
      <div style={{ ...commonCard, padding: 42, transform: `translateY(${drift}px)` }}>
        <div style={{ display: "inline-flex", gap: 14, alignItems: "center", color: "#16a34a", fontSize: 28 }}>
          <span style={{ width: 18, height: 18, borderRadius: 99, background: "#16a34a", opacity: pulse }} />
          Verified on Mantle Sepolia
        </div>
        <div style={{ fontFamily: "monospace", fontSize: 30, marginTop: 34, wordBreak: "break-all", color: "#6b6b6b" }}>
          0x056a0b6d786bf8e389ca01644c20779dfda972e0fa08ebb288c832d94a40d8de
        </div>
        <div style={{ marginTop: 36, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <Metric label="HealthReport" value="5003" accent={scene.accent} />
          <Metric label="Agent ID" value="#1" accent={scene.accent} />
        </div>
      </div>
    );
  }

  if (scene.panel === "share") {
    return (
      <div style={{ ...commonCard, padding: 34, transform: `translateY(${drift}px)` }}>
        <div style={{ borderRadius: 28, background: "#0a0a0a", color: "#ffffff", padding: 42 }}>
          <div style={{ color: scene.accent, letterSpacing: "0.16em", textTransform: "uppercase", fontSize: 22 }}>
            Pulse health card
          </div>
          <div style={{ fontSize: 118, lineHeight: 0.9, marginTop: 40 }}>82</div>
          <div style={{ fontSize: 34, color: "#fafaf7", marginTop: 10 }}>Watch band</div>
          <Heartline accent={scene.accent} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ ...commonCard, padding: 38, transform: `translateY(${drift}px)` }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Metric label="Pulse score" value="82" accent={scene.accent} />
        <Metric label="Assets" value="7" accent={scene.accent} />
        <Metric label="Protocols" value="4" accent={scene.accent} />
        <Metric label="Open approvals" value="3" accent={scene.accent} />
      </div>
      <div style={{ marginTop: 34, borderRadius: 24, background: "#fafaf7", padding: 28, fontSize: 28, lineHeight: 1.4 }}>
        {scene.panel === "ai"
          ? "AI read: The wallet is diversified, but one approval and one yield position deserve review first."
          : "Next safe action: clean up stale approvals before adding more yield exposure."}
      </div>
    </div>
  );
}

export function PulseHackathonDemo() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scene = activeScene(frame);
  const progress = progressForScene(frame, scene);
  const enter = spring({ frame: frame - scene.start, fps, config: { damping: 22, stiffness: 120 } });
  const titleY = interpolate(enter, [0, 1], [70, 0]);
  const opacity = interpolate(enter, [0, 1], [0, 1]);

  return (
    <Shell>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 740px", gap: 72, alignItems: "center", flex: 1, height: "100%" }}>
        <div style={{ transform: `translateY(${titleY}px)`, opacity }}>
          <div style={{ color: scene.accent, fontSize: 26, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            {scene.eyebrow}
          </div>
          <h1 style={{ fontFamily: "Georgia, serif", fontSize: 112, lineHeight: 0.94, letterSpacing: "-0.055em", margin: "32px 0 0" }}>
            {scene.title}
          </h1>
          <p style={{ color: "#1a1a1a", fontSize: 34, lineHeight: 1.35, maxWidth: 900, marginTop: 38 }}>
            {scene.body}
          </p>
          <div style={{ marginTop: 54 }}>
            <Heartline accent={scene.accent} />
          </div>
        </div>
        <ProductPanel scene={scene} progress={progress} />
      </div>
      <div style={{ position: "absolute", left: 72, right: 72, bottom: 48, height: 8, borderRadius: 999, background: "#e8e5de", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(frame / 3600) * 100}%`, background: scene.accent }} />
      </div>
    </Shell>
  );
}
