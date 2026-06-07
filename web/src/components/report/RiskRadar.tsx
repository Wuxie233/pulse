"use client";

import { useState } from "react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { color, severityColor } from "@/lib/design/tokens";
import { dimensionLabels, severityLabels } from "@/lib/i18n/messages";
import type { DimensionKey, DimensionScore } from "@/lib/report/schema";

type RiskRadarProps = {
  dimensions: DimensionScore[];
};

const size = 360;
const center = size / 2;
const radius = 118;
const labelRadius = 154;

function pointFor(index: number, value: number) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / 5;
  const distance = radius * (value / 100);

  return {
    x: center + Math.cos(angle) * distance,
    y: center + Math.sin(angle) * distance,
  };
}

function labelPointFor(index: number) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / 5;

  return {
    x: center + Math.cos(angle) * labelRadius,
    y: center + Math.sin(angle) * labelRadius,
  };
}

function pointsToString(points: Array<{ x: number; y: number }>) {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

function textAnchorFor(x: number) {
  if (x < center - 18) return "end";
  if (x > center + 18) return "start";
  return "middle";
}

export default function RiskRadar({ dimensions }: RiskRadarProps) {
  const { locale, t } = useLocale();
  const [activeKey, setActiveKey] = useState<DimensionKey | null>(null);
  const radarPoints = dimensions.map((dimension, index) =>
    pointFor(index, dimension.score),
  );
  const rings = [20, 40, 60, 80, 100];

  return (
    <article className="report-radar-card rounded-hero border border-hairline bg-white p-6 shadow-[0_24px_80px_rgba(10,10,10,0.06)] sm:p-8 lg:p-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(280px,0.9fr)_1fr] lg:items-center">
        <div className="mx-auto w-full max-w-[420px]">
          <svg
            className="h-auto w-full overflow-visible"
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={t("radar.aria")}
          >
            <g className="report-radar-grid">
              {rings.map((ring) => (
                <polygon
                  key={ring}
                  points={pointsToString(
                    dimensions.map((_, index) => pointFor(index, ring)),
                  )}
                  style={{ fill: "none", stroke: color.hairline, strokeWidth: 1 }}
                />
              ))}
            </g>

            <g>
              {dimensions.map((dimension, index) => {
                const end = pointFor(index, 100);
                const active = activeKey === dimension.key;

                return (
                  <line
                    key={dimension.key}
                    className="report-radar-axis"
                    x1={center}
                    y1={center}
                    x2={end.x}
                    y2={end.y}
                    style={{
                      stroke: active ? color.ember : color.hairline,
                      strokeWidth: active ? 3 : 1.5,
                      strokeLinecap: "round",
                      transition: "stroke 200ms, stroke-width 200ms",
                    }}
                  />
                );
              })}
            </g>

            <polygon
              className="report-radar-polygon"
              points={pointsToString(radarPoints)}
              style={{
                fill: color.cobalt,
                fillOpacity: 0.22,
                stroke: color.cobalt,
                strokeWidth: 3,
                strokeLinejoin: "round",
              }}
            />

            {dimensions.map((dimension, index) => {
              const point = pointFor(index, dimension.score);
              const label = labelPointFor(index);
              const active = activeKey === dimension.key;

              return (
                <g key={dimension.key}>
                  <circle
                    className="report-radar-dot transition-all duration-200"
                    cx={point.x}
                    cy={point.y}
                    r={active ? 7 : 5}
                    style={{
                      fill: severityColor[dimension.severity],
                      stroke: color.white,
                      strokeWidth: 3,
                    }}
                  />
                  <text
                    x={label.x}
                    y={label.y}
                    textAnchor={textAnchorFor(label.x)}
                    dominantBaseline="middle"
                    className="font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-200"
                    fill={active ? color.ember : color.slate}
                  >
                    {dimensionLabels[locale][dimension.key]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ember">
            {t("radar.eyebrow")}
          </p>
          <h2 className="mt-5 max-w-xl font-serif text-[clamp(44px,6vw,92px)] leading-[0.95] tracking-[-0.02em] text-ink">
            {t("radar.title")}
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-[1.5] text-char">
            {t("radar.hint")}
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {dimensions.map((dimension) => {
              const active = activeKey === dimension.key;

              return (
                <button
                  key={dimension.key}
                  type="button"
                  onFocus={() => setActiveKey(dimension.key)}
                  onBlur={() => setActiveKey(null)}
                  onPointerEnter={() => setActiveKey(dimension.key)}
                  onPointerLeave={() => setActiveKey(null)}
                  className={`min-h-14 rounded-card border px-4 py-3 text-left outline-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember ${
                    active
                      ? "border-ember bg-ember-soft text-ink"
                      : "border-hairline bg-bone text-char hover:border-ember/60"
                  }`}
                >
                  <span className="flex items-center justify-between gap-4">
                    <span className="font-mono text-xs uppercase tracking-[0.14em]">
                      {dimensionLabels[locale][dimension.key]}
                    </span>
                    <span className="font-mono text-sm tabular">
                      {Math.round(dimension.score)}
                    </span>
                  </span>
                  <span className="mt-2 block text-sm leading-[1.35] text-slate">
                    {t("radar.weight")} {dimension.weight}% / {severityLabels[locale][dimension.severity].toLowerCase()} {t("radar.risk")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}
