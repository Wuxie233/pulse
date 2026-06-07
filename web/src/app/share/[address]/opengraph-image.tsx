import { ImageResponse } from "next/og";
import { color } from "@/lib/design/tokens";
import type { HealthBand, Report } from "@/lib/report/schema";
import { resolveShareReport, safeDecodeAddress, truncateAddress } from "./card-data";

export const alt = "Pulse shareable wallet health card";
export const size = {
  width: 1080,
  height: 1350,
};
export const contentType = "image/png";
export const dynamic = "force-dynamic";

const bandAccent: Record<HealthBand, { background: string; text: string; label: string }> = {
  Healthy: { background: color.forest, text: color.white, label: "HEALTHY" },
  Watch: { background: color.amber, text: color.ink, label: "WATCH" },
  Strained: { background: color.ember, text: color.white, label: "STRAINED" },
  Critical: { background: color.crimson, text: color.white, label: "CRITICAL" },
};

function formatUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: value >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: value >= 1_000_000 ? 1 : 0,
  }).format(value);
}

function metricLabel(value: number, singular: string, plural: string) {
  return value === 1 ? singular : plural;
}

function cardFacts(report: Report) {
  const assets = report.portfolio.assets.length;
  const protocols = report.portfolio.protocolCount;

  return [
    { label: "TOTAL VALUE", value: formatUsd(report.portfolio.totalUsd) },
    { label: metricLabel(assets, "ASSET", "ASSETS"), value: String(assets) },
    { label: metricLabel(protocols, "PROTOCOL", "PROTOCOLS"), value: String(protocols) },
  ];
}

function Heartbeat() {
  return (
    <svg width="600" height="76" viewBox="0 0 520 64" fill="none">
      <path
        d="M4 33H154L175 33L194 10L215 56L237 15L257 47L279 33H516"
        stroke={color.ember}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DividerLine({ accent }: { accent: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: 1,
        display: "flex",
        background: color.hairline,
      }}
    >
      <div style={{ width: 220, height: 1, display: "flex", background: accent }} />
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  const decodedAddress = safeDecodeAddress(address);
  const report = await resolveShareReport(decodedAddress);
  const band = bandAccent[report.score.band];
  const score = Math.round(report.score.overall).toString().padStart(2, "0");
  const facts = cardFacts(report);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: color.white,
          color: color.ink,
          fontFamily: "Arial, sans-serif",
          padding: 48,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            background: color.bone,
            border: `1px solid ${color.hairline}`,
            borderRadius: 38,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: -110,
              top: 90,
              width: 360,
              height: 360,
              display: "flex",
              borderRadius: 999,
              background: color.emberSoft,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -84,
              bottom: 210,
              width: 210,
              height: 210,
              display: "flex",
              borderRadius: 999,
              background: color.paper,
            }}
          />
          <div
            style={{
              position: "absolute",
              right: 0,
              bottom: 0,
              width: 300,
              height: 300,
              display: "flex",
              background: band.background,
            }}
          />

          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              height: "100%",
              padding: 68,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 44 }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div
                  style={{
                    display: "flex",
                    fontFamily: "Georgia, serif",
                    fontSize: 70,
                    lineHeight: 0.9,
                    letterSpacing: -2,
                    color: color.ink,
                  }}
                >
                  PULSE
                </div>
                <div
                  style={{
                    display: "flex",
                    marginTop: 18,
                    fontFamily: "Courier New, monospace",
                    fontSize: 24,
                    letterSpacing: 3,
                    color: color.slate,
                    textTransform: "uppercase",
                  }}
                >
                  {truncateAddress(report.address)}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 230,
                  height: 72,
                  borderRadius: 999,
                  background: band.background,
                  color: band.text,
                  fontFamily: "Courier New, monospace",
                  fontSize: 24,
                  fontWeight: 700,
                  letterSpacing: 4,
                }}
              >
                {band.label}
              </div>
            </div>

            <div style={{ marginTop: 106, display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontFamily: "Courier New, monospace",
                  fontSize: 286,
                  lineHeight: 0.82,
                  letterSpacing: -24,
                  color: color.ink,
                }}
              >
                {score}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 18,
                  fontFamily: "Courier New, monospace",
                  fontSize: 24,
                  letterSpacing: 4,
                  color: color.slate,
                }}
              >
                PULSE HEALTH SCORE
              </div>
            </div>

            <div style={{ marginTop: 74, display: "flex" }}>
              <Heartbeat />
            </div>

            <div style={{ marginTop: 78, display: "flex", flexDirection: "column", gap: 30 }}>
              <DividerLine accent={band.background} />
              <div style={{ display: "flex", gap: 24 }}>
                {facts.map((fact) => (
                  <div
                    key={fact.label}
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 24,
                      border: `1px solid ${color.hairline}`,
                      background: color.white,
                      padding: 28,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        fontFamily: "Courier New, monospace",
                        fontSize: 20,
                        letterSpacing: 3,
                        color: color.slate,
                      }}
                    >
                      {fact.label}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        marginTop: 24,
                        fontFamily: "Courier New, monospace",
                        fontSize: fact.value.length > 8 ? 42 : 54,
                        lineHeight: 1,
                        letterSpacing: -2,
                        color: color.ink,
                      }}
                    >
                      {fact.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 44 }}>
              <div style={{ display: "flex", flexDirection: "column", maxWidth: 620 }}>
                <div
                  style={{
                    display: "flex",
                    fontFamily: "Georgia, serif",
                    fontSize: 48,
                    lineHeight: 1,
                    letterSpacing: -1,
                    color: color.ink,
                  }}
                >
                  Take the pulse of your onchain wealth.
                </div>
                <div
                  style={{
                    display: "flex",
                    marginTop: 24,
                    fontFamily: "Courier New, monospace",
                    fontSize: 20,
                    letterSpacing: 3,
                    color: color.slate,
                  }}
                >
                  PULSE.WUXIE233.COM
                </div>
              </div>

              <div
                style={{
                  width: 118,
                  height: 118,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 28,
                  background: color.ink,
                  color: color.white,
                  fontFamily: "Courier New, monospace",
                  fontSize: 20,
                  fontWeight: 700,
                  lineHeight: 1.05,
                  letterSpacing: 2,
                  textAlign: "center",
                }}
              >
                SCAN\nME
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
