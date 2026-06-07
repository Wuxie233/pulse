/**
 * Pulse design tokens — single source of truth.
 * Mirrors docs/design-system.md. Tailwind @theme in globals.css must stay in sync.
 */

export const color = {
  // Base
  white: "#FFFFFF",
  bone: "#FAFAF7",
  paper: "#F4EFE6",
  ink: "#0A0A0A",
  char: "#1A1A1A",
  slate: "#6B6B6B",
  mist: "#A8A8A8",
  hairline: "#E8E5DE",

  // Primary accent
  ember: "#FF5C28",
  emberDeep: "#E04A1A",
  emberSoft: "#FFE8DC",

  // Block palette (撞色)
  cobalt: "#1B3DFF",
  cobaltDeep: "#0A23BF",
  acid: "#FFE600",
  forest: "#0F5132",

  // Risk severity
  verde: "#16A34A",
  amber: "#F59E0B",
  crimson: "#DC2626",
  wine: "#7F1D1D",
} as const;

/** Asset-category colors for data viz (stripes, chips, distribution). */
export const categoryColor = {
  stablecoin: "#3B82F6", // Sky
  ethDerivative: "#FF5C28", // Ember
  btcDerivative: "#D97706", // Bronze
  rwaYield: "#10B981", // Sage
  lp: "#8B5CF6", // Iris
  governance: "#64748B", // Slate
  unknown: "#A8A8A8", // Mist
} as const;

/** Health-score thresholds and labels. */
export const healthBand = [
  { min: 85, max: 100, label: "Healthy", color: color.verde },
  { min: 65, max: 84, label: "Watch", color: color.amber },
  { min: 40, max: 64, label: "Strained", color: color.emberDeep },
  { min: 0, max: 39, label: "Critical", color: color.crimson },
] as const;

export type RiskSeverity = "low" | "medium" | "high" | "critical";

export const severityColor: Record<RiskSeverity, string> = {
  low: color.verde,
  medium: color.amber,
  high: color.crimson,
  critical: color.wine,
};

/** Motion easing curves (see docs/motion-principles.md). */
export const easing = {
  reveal: "cubic-bezier(0.16, 1, 0.3, 1)", // expo out
  micro: "cubic-bezier(0.4, 0, 0.2, 1)",
  page: "cubic-bezier(0.65, 0, 0.35, 1)",
  flash: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

export const radius = {
  card: "16px",
  hero: "24px",
} as const;
