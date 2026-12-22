"use client";

import React, { useId, useState } from "react";
import { motion } from "motion/react";
import type {
  BeasiswaYear,
  BtqCohort,
  BtqSubjectKey,
  ClassBreakdownRow,
  DapodikPeriod,
  MutasiKeluarYear,
  MutasiYearRow,
  SiswaMasukYear,
  UnCohort,
} from "@/lib/evaluasi";

interface ChartProps {
  periods: DapodikPeriod[];
  selectedId: string;
  onSelectPeriod: (id: string) => void;
}

interface IntakeChartProps {
  years: SiswaMasukYear[];
  selectedId: string;
  onSelectYear: (id: string) => void;
}

interface BeasiswaChartProps {
  years: BeasiswaYear[];
  selectedId: string;
  onSelectYear: (id: string) => void;
}

const NODE_COLORS = ["#BDBCE4", "#F44E77", "#4796F8", "#5B3DF5"] as const;

/** Fritsch-Carlson monotone cubic Bezier path to prevent flat-plateau overshoot. */
function buildMonotoneSplinePath(pts: { x: number; y: number }[]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  const n = pts.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = pts[i + 1].x - pts[i].x;
    d.push(dx === 0 ? 0 : (pts[i + 1].y - pts[i].y) / dx);
  }
  const m = new Array<number>(n).fill(0);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = d[i - 1] * d[i] > 0 ? (d[i - 1] + d[i]) / 2 : 0;
  }
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
    } else {
      const a = m[i] / d[i];
      const b = m[i + 1] / d[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const t = 3 / h;
        m[i] = t * a * d[i];
        m[i + 1] = t * b * d[i];
      }
    }
  }
  let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const dx3 = (pts[i + 1].x - pts[i].x) / 3;
    const cx1 = pts[i].x + dx3;
    const cy1 = pts[i].y + m[i] * dx3;
    const cx2 = pts[i + 1].x - dx3;
    const cy2 = pts[i + 1].y - m[i + 1] * dx3;
    path += ` C ${cx1.toFixed(1)} ${cy1.toFixed(1)}, ${cx2.toFixed(1)} ${cy2.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }
  return path;
}

export function StudentTrendChart({
  periods,
  selectedId,
  onSelectPeriod,
}: ChartProps) {
  const uid = useId().replace(/:/g, "");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 270;
  const padL = 44;
  const padR = 24;
  const padT = 28;
  const padB = 42;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const minVal = 70;
  const maxVal = 125;

  const points = periods.map((p, idx) => {
    const x = padL + (idx / Math.max(1, periods.length - 1)) * innerW;
    const y =
      padT + innerH - ((p.pd.total - minVal) / (maxVal - minVal)) * innerH;
    const prevTotal = idx > 0 ? periods[idx - 1].pd.total : null;
    const delta = prevTotal !== null ? p.pd.total - prevTotal : null;
    return { ...p, x, y, delta, color: NODE_COLORS[idx % NODE_COLORS.length] };
  });

  const linePath = buildMonotoneSplinePath(points);

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padT + innerH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const gridValues = [80, 95, 110, 125];
  const basePeriod = periods[0];
  const latestPeriod = periods[periods.length - 1];
  const prevPeriod = periods[periods.length - 2];
  const baseY =
    padT +
    innerH -
    ((basePeriod.pd.total - minVal) / (maxVal - minVal)) * innerH;
  const vsBasePct = (
    ((latestPeriod.pd.total - basePeriod.pd.total) /
      Math.max(1, basePeriod.pd.total)) *
    100
  ).toFixed(1);
  const stepDelta = prevPeriod
    ? latestPeriod.pd.total - prevPeriod.pd.total
    : 0;
  const curveId = `pdCurve-${uid}`;
  const areaGradId = `pdArea-${uid}`;
  const lineGradId = `pdLine-${uid}`;
  const glowId = `pdGlow-${uid}`;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <div className="flex items-center gap-3 font-mono text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dashed border-[#334155]" />
            Base {basePeriod.shortLabel}: {basePeriod.pd.total}
          </span>
          <span className="inline-flex items-center gap-1 text-[#1D4ED8]">
            ● Naik
          </span>
          <span className="inline-flex items-center gap-1 text-[#E11D48]">
            ● Turun
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
            stepDelta >= 0 && latestPeriod.pd.total >= basePeriod.pd.total
              ? "bg-[#EFF6FF] text-[#1D4ED8]"
              : "bg-[#FFF1F4] text-[#E11D48]"
          }`}
        >
          {stepDelta > 0 ? "FASE NAIK ↗" : stepDelta < 0 ? "FASE MENURUN ↘" : "STABIL →"} ·{" "}
          {Number(vsBasePct) >= 0 ? "+" : ""}
          {vsBasePct}% vs Base
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full select-none overflow-visible"
        role="img"
        aria-label="Grafik perkembangan peserta didik per semester"
      >
        <defs>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B3DF5" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#4796F8" stopOpacity="0.07" />
            <stop offset="100%" stopColor="#BDBCE4" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id={lineGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="35%" stopColor="#E11D48" />
            <stop offset="70%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#5B3DF5" />
          </linearGradient>
          <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {gridValues.map((val) => {
          const y =
            padT + innerH - ((val - minVal) / (maxVal - minVal)) * innerH;
          return (
            <g key={val}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="#CBD5E1"
                strokeOpacity="0.7"
                strokeDasharray="3 4"
              />
              <text
                x={padL - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-[#64748B] font-mono text-[11px] tabular-nums"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* High-contrast Base Reference Line */}
        <g>
          <line
            x1={padL}
            x2={width - padR}
            y1={baseY}
            y2={baseY}
            stroke="#334155"
            strokeWidth={1.6}
            strokeDasharray="6 4"
            strokeOpacity={0.85}
          />
          <rect
            x={width - padR - 68}
            y={baseY - 17}
            width={66}
            height={14}
            rx={3}
            fill="#1E293B"
          />
          <text
            x={width - padR - 35}
            y={baseY - 7}
            textAnchor="middle"
            className="fill-white font-mono text-[9px] font-semibold tabular-nums"
          >
            {`BASE: ${basePeriod.pd.total}`}
          </text>
        </g>

        {/* Area fill fading in gracefully */}
        <motion.path
          d={areaPath}
          fill={`url(#${areaGradId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: "easeOut" }}
        />

        {/* Directional Up/Down High-Contrast Transition Segments */}
        {points.map((pt, idx) => {
          if (idx === 0) return null;
          const prev = points[idx - 1];
          const delta = pt.pd.total - prev.pd.total;
          const segColor = delta > 0 ? "#1D4ED8" : delta < 0 ? "#E11D48" : "#64748B";
          return (
            <line
              key={`seg-${pt.id}`}
              x1={prev.x}
              y1={prev.y}
              x2={pt.x}
              y2={pt.y}
              stroke={segColor}
              strokeWidth={1.6}
              strokeOpacity={0.35}
              strokeDasharray="2 3"
            />
          );
        })}

        {/* Soft luminous under-stroke */}
        <motion.path
          d={linePath}
          fill="none"
          stroke={`url(#${lineGradId})`}
          strokeWidth={8}
          strokeOpacity={0.18}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Main animated timeline curve */}
        <motion.path
          id={curveId}
          d={linePath}
          fill="none"
          stroke={`url(#${lineGradId})`}
          strokeWidth={3.6}
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Continuous directional flow shimmer along the time-series curve */}
        <motion.path
          d={linePath}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={2}
          strokeOpacity={0.55}
          strokeDasharray="12 24"
          strokeLinecap="round"
          initial={{ opacity: 0 }}
          animate={{
            opacity: [0, 0.65, 0.65],
            strokeDashoffset: [0, -72],
          }}
          transition={{
            opacity: { duration: 0.6, delay: 1.1 },
            strokeDashoffset: {
              repeat: Infinity,
              duration: 2.2,
              ease: "linear",
            },
          }}
        />

        {/* Traveling luminous data comet moving from 19/20 S1 -> 24/25 S1 */}
        <g pointerEvents="none" filter={`url(#${glowId})`}>
          <circle r="7" fill="#5B3DF5" fillOpacity="0.22">
            <animateMotion
              dur="6.5s"
              begin="1.2s"
              repeatCount="indefinite"
              calcMode="linear"
            >
              <mpath href={`#${curveId}`} />
            </animateMotion>
          </circle>
          <circle r="3.4" fill="#FFFFFF" stroke="#5B3DF5" strokeWidth="1.8">
            <animateMotion
              dur="6.5s"
              begin="1.2s"
              repeatCount="indefinite"
              calcMode="linear"
            >
              <mpath href={`#${curveId}`} />
            </animateMotion>
          </circle>
        </g>

        {points.map((pt, idx) => {
          const active = pt.id === selectedId;
          const hovered = hoveredIdx === idx;
          const isPeak = pt.pd.total === 117;
          const showBeacon = active || hovered;
          return (
            <motion.g
              key={pt.id}
              className="cursor-pointer"
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.32, delay: 0.12 + idx * 0.085 }}
              onClick={() => onSelectPeriod(pt.id)}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Invisible generous hit target for smooth hover */}
              <rect
                x={pt.x - 24}
                y={padT}
                width={48}
                height={innerH + 28}
                fill="transparent"
              />

              {showBeacon && (
                <line
                  x1={pt.x}
                  x2={pt.x}
                  y1={padT}
                  y2={padT + innerH}
                  stroke="#5B3DF5"
                  strokeOpacity={hovered ? 0.35 : 0.22}
                  strokeDasharray="3 3"
                />
              )}

              {/* Alive breathing beacon ring on active / hovered node */}
              {showBeacon && (
                <motion.circle
                  cx={pt.x}
                  cy={pt.y}
                  fill="none"
                  stroke={hovered ? "#4796F8" : "#5B3DF5"}
                  strokeWidth={1.6}
                  initial={{ r: 6, opacity: 0.7 }}
                  animate={{ r: [6, 14, 15], opacity: [0.75, 0.2, 0] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeOut",
                  }}
                />
              )}

              <circle
                cx={pt.x}
                cy={pt.y}
                r={showBeacon ? 6.5 : isPeak ? 5.2 : 4.2}
                fill={showBeacon ? "#5B3DF5" : "#FFFFFF"}
                stroke={showBeacon ? "#FFFFFF" : pt.color}
                strokeWidth={2.4}
              />

              <text
                x={pt.x}
                y={pt.y - 13}
                textAnchor="middle"
                className={`font-mono text-[11px] tabular-nums ${
                  showBeacon
                    ? "fill-[#5B3DF5] font-semibold"
                    : "fill-[#525470] font-medium"
                }`}
              >
                {pt.pd.total}
                {hovered && pt.delta !== null
                  ? ` (${pt.delta >= 0 ? "+" : ""}${pt.delta})`
                  : ""}
              </text>

              <text
                x={pt.x}
                y={height - 12}
                textAnchor="middle"
                className={`${
                  periods.length > 12 ? "text-[8.5px]" : "text-[10.5px]"
                } ${
                  showBeacon ? "fill-[#5B3DF5] font-semibold" : "fill-[#8386A3]"
                }`}
              >
                {pt.shortLabel}
              </text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

export function GenderCompositionChart({
  periods,
  selectedId,
  onSelectPeriod,
}: ChartProps) {
  const maxTotal = 125;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
          Laki-laki
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
          Perempuan
        </span>
      </div>

      <div
        style={{
          gridTemplateColumns: `repeat(${periods.length}, minmax(0, 1fr))`,
        }}
        className="grid items-end gap-1 pt-3"
      >
        {periods.map((item) => {
          const active = item.id === selectedId;
          const malePct = (item.pd.laki / maxTotal) * 100;
          const femalePct = (item.pd.perempuan / maxTotal) * 100;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPeriod(item.id)}
              className={`group flex flex-col items-center rounded-lg p-1 transition-colors ${
                active
                  ? "bg-[#F4F5FC] ring-1 ring-[#5B3DF5]/30"
                  : "hover:bg-[#F7F8FC]"
              }`}
              title={`${item.period}: L ${item.pd.laki}, P ${item.pd.perempuan}`}
            >
              <span className="mb-1 font-mono text-[10px] font-medium text-[#18182F] tabular-nums">
                {item.pd.total}
              </span>
              <div className="flex h-36 w-full max-w-[30px] flex-col justify-end overflow-hidden rounded-md bg-[#F4F5FC]">
                <div
                  style={{ height: `${femalePct}%` }}
                  className="w-full bg-[#F44E77]/90 transition-all group-hover:bg-[#F44E77]"
                />
                <div
                  style={{ height: `${malePct}%` }}
                  className="w-full border-t border-white/80 bg-[#4796F8]/90 transition-all group-hover:bg-[#4796F8]"
                />
              </div>
              <span className="mt-1.5 font-mono text-[8.5px] leading-tight text-[#8386A3]">
                {item.shortLabel.replace(" ", "\n")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StaffingRatioChart({
  periods,
  selectedId,
  onSelectPeriod,
}: ChartProps) {
  const maxPtk = 20;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>Komposisi Guru &amp; Tendik per Semester</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Guru
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#BDBCE4]" />
            Tendik
          </span>
        </div>
      </div>

      <div className="grid gap-x-3 gap-y-1 sm:grid-cols-2">
        {periods.map((item) => {
          const active = item.id === selectedId;
          const guruWidth = (item.guru.total / maxPtk) * 100;
          const tendikWidth = (item.tendik.total / maxPtk) * 100;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPeriod(item.id)}
              className={`grid w-full grid-cols-[62px_1fr_54px] items-center gap-2 rounded-lg px-2 py-1 text-left transition-colors ${
                active
                  ? "bg-[#F4F5FC] ring-1 ring-[#5B3DF5]/30"
                  : "hover:bg-[#F7F8FC]"
              }`}
            >
              <span className="font-mono text-[10.5px] text-[#525470]">
                {item.shortLabel}
              </span>
              <div className="flex h-4 w-full overflow-hidden rounded bg-[#F4F5FC]">
                <div
                  style={{ width: `${guruWidth}%` }}
                  className="flex items-center justify-end bg-[#5B3DF5] px-1 font-mono text-[9.5px] font-medium text-white tabular-nums"
                >
                  {item.guru.total}
                </div>
                <div
                  style={{ width: `${tendikWidth}%` }}
                  className="flex items-center justify-center border-l border-white/80 bg-[#BDBCE4] font-mono text-[9.5px] font-medium text-[#18182F] tabular-nums"
                >
                  {item.tendik.total}
                </div>
              </div>
              <span className="text-right font-mono text-[10.5px] text-[#525470] tabular-nums">
                1:{item.rasioPdPerGuru.toFixed(1)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function IntakeGrowthChart({
  years,
  selectedId,
  onSelectYear,
}: IntakeChartProps) {
  const maxVal = 30;
  const baseVal = years[0]?.total ?? 12;
  const latest = years[years.length - 1];
  const baseLinePct = (baseVal / maxVal) * 100;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10.5px]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[#475569]">
          <span className="inline-block w-4 border-t-2 border-dashed border-[#334155]" />
          Base {years[0]?.shortLabel}: {baseVal} siswa
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            (latest?.yoyPct ?? 0) >= 0
              ? "bg-[#EFF6FF] text-[#1D4ED8]"
              : "bg-[#FFF1F4] text-[#E11D48]"
          }`}
        >
          {(latest?.yoyPct ?? 0) >= 0 ? "NAIK ↗" : "FASE MENURUN ↘"} · Terkini{" "}
          {latest?.total} ({latest?.yoyPct ?? 0}% YoY)
        </span>
      </div>

      <div className="relative grid grid-cols-10 items-end gap-2 pt-2">
        <div
          className="pointer-events-none absolute inset-x-1 bottom-[34px] h-44"
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[#334155]/75"
            style={{ bottom: `${baseLinePct}%` }}
          />
        </div>
        {years.map((item, idx) => {
          const active = item.id === selectedId;
          const heightPct = (item.total / maxVal) * 100;
          const barColor = active ? "#5B3DF5" : NODE_COLORS[idx % NODE_COLORS.length];

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectYear(item.id)}
              className={`group flex flex-col items-center rounded-xl p-1.5 transition-all ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/35"
                  : "hover:bg-[#F7F8FC]"
              }`}
              title={`${item.tahunAjaran}: ${item.total} siswa masuk`}
            >
              <span
                className={`mb-1 rounded px-1 py-0.5 font-mono text-[9.5px] font-medium tabular-nums ${
                  item.yoyPct === null
                    ? "bg-slate-100 text-[#8386A3]"
                    : item.yoyPct >= 0
                      ? "bg-[#EFF6FF] text-[#2873D9]"
                      : "bg-[#FFF1F4] text-[#D93660]"
                }`}
              >
                {item.yoyPct === null
                  ? "Base"
                  : `${item.yoyPct >= 0 ? "+" : ""}${item.yoyPct}%`}
              </span>

              <span className="mb-1.5 font-mono text-xs font-semibold text-[#18182F] tabular-nums">
                {item.total}
              </span>

              <div className="flex h-44 w-full max-w-[38px] items-end overflow-hidden rounded-lg bg-[#F4F5FC] p-0.5">
                <div
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: barColor,
                  }}
                  className="w-full rounded-md transition-all group-hover:opacity-90"
                />
              </div>

              <span className="mt-2 font-mono text-[10.5px] font-medium text-[#525470]">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function IntakePercentageSplitChart({
  years,
  selectedId,
  onSelectYear,
}: IntakeChartProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525470]">
        <span>Proporsi Gender (%) &amp; Rasio vs Puncak (28 Siswa)</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Laki-laki %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
            Perempuan %
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {years.map((item) => {
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectYear(item.id)}
              className={`grid w-full grid-cols-[64px_1fr_92px] items-center gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/30"
                  : "hover:bg-[#F7F8FC]"
              }`}
            >
              <span className="font-mono text-xs font-medium text-[#18182F]">
                {item.shortLabel}
              </span>

              <div className="flex h-5 w-full overflow-hidden rounded-md bg-[#F4F5FC]">
                <div
                  style={{ width: `${item.lakiPct}%` }}
                  className="flex items-center justify-center bg-[#4796F8] font-mono text-[10px] font-medium text-white tabular-nums"
                >
                  {item.lakiPct >= 25 ? `${item.lakiPct}%` : ""}
                </div>
                <div
                  style={{ width: `${item.perempuanPct}%` }}
                  className="flex items-center justify-center border-l border-white/80 bg-[#F44E77] font-mono text-[10px] font-medium text-white tabular-nums"
                >
                  {item.perempuanPct >= 25 ? `${item.perempuanPct}%` : ""}
                </div>
              </div>

              <span className="text-right font-mono text-[11px] text-[#525470] tabular-nums">
                {item.vsPeakPct}% puncak
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BeasiswaStackedChart({
  years,
  selectedId,
  onSelectYear,
}: BeasiswaChartProps) {
  const maxVal = 32;
  const baseVal = years[0]?.total ?? 4;
  const latest = years[years.length - 1];
  const baseLinePct = (baseVal / maxVal) * 100;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525470]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#475569]">
          <span className="inline-block w-4 border-t-2 border-dashed border-[#334155]" />
          Base {years[0]?.tahun}: {baseVal} ·{" "}
          <strong className="text-[#1D4ED8]">
            FASE EKSPANSI ↗ (+{latest.total - baseVal})
          </strong>
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            PIP
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Tahfidz
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
            BAZNAS
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#BDBCE4]" />
            SPM
          </span>
        </div>
      </div>

      <div className="relative grid grid-cols-7 items-end gap-3 pt-2">
        <div
          className="pointer-events-none absolute inset-x-1 bottom-[34px] h-44"
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[#334155]/75"
            style={{ bottom: `${baseLinePct}%` }}
          />
        </div>
        {years.map((item) => {
          const active = item.id === selectedId;
          const pipH = (item.pip / maxVal) * 100;
          const tahfidzH = (item.tahfidz / maxVal) * 100;
          const baznasH = (item.baznas / maxVal) * 100;
          const spmH = (item.spm / maxVal) * 100;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectYear(item.id)}
              className={`group flex flex-col items-center rounded-xl p-2 transition-all ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/35"
                  : "hover:bg-[#F7F8FC]"
              }`}
            >
              <span
                className={`mb-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                  item.yoyPct === null
                    ? "bg-slate-100 text-[#8386A3]"
                    : item.yoyPct >= 0
                      ? "bg-[#EFF6FF] text-[#2873D9]"
                      : "bg-[#FFF1F4] text-[#D93660]"
                }`}
              >
                {item.yoyPct === null
                  ? "Base"
                  : `${item.yoyPct >= 0 ? "+" : ""}${item.yoyPct}%`}
              </span>

              <span className="mb-1.5 font-mono text-xs font-semibold text-[#18182F] tabular-nums">
                {item.total}
              </span>

              <div className="flex h-44 w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-lg bg-[#F4F5FC] p-0.5">
                {item.spm > 0 && (
                  <div
                    style={{ height: `${spmH}%` }}
                    className="w-full rounded-t-sm bg-[#BDBCE4]"
                  />
                )}
                {item.baznas > 0 && (
                  <div
                    style={{ height: `${baznasH}%` }}
                    className="w-full border-t border-white/70 bg-[#F44E77]"
                  />
                )}
                {item.tahfidz > 0 && (
                  <div
                    style={{ height: `${tahfidzH}%` }}
                    className="w-full border-t border-white/70 bg-[#4796F8]"
                  />
                )}
                {item.pip > 0 && (
                  <div
                    style={{ height: `${pipH}%` }}
                    className="w-full border-t border-white/70 bg-[#5B3DF5]"
                  />
                )}
              </div>

              <span className="mt-2 font-mono text-xs font-medium text-[#18182F]">
                {item.tahun}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function BtqSubjectComparisonChart({
  cohorts,
}: {
  cohorts: BtqCohort[];
}) {
  const graded = cohorts.filter((c) => c.hasGrades && c.subjects);
  const a3 = graded[0];
  const a4 = graded[1];

  const subjects: { key: BtqSubjectKey; label: string }[] = [
    { key: "btq", label: "BTQ" },
    { key: "tahfidz", label: "Tahfizh" },
    { key: "bArab", label: "B. Arab" },
    { key: "praktekIbadah", label: "Praktek Ibadah" },
    { key: "bInggris", label: "B. Inggris" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525470]">
        <span>Perbandingan Rata-rata Nilai Muatan Lokal</span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Angkatan 3 (2023)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Angkatan 4 (2024)
          </span>
        </div>
      </div>

      <div className="space-y-3.5">
        {subjects.map((subj) => {
          const v3 = a3?.subjects?.[subj.key].avg ?? 0;
          const v4 = a4?.subjects?.[subj.key].avg ?? 0;
          const diff = Number((v4 - v3).toFixed(1));

          return (
            <div key={subj.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#18182F]">{subj.label}</span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-[#2873D9]">{v3.toFixed(1)}</span>
                  <span className="text-slate-300">→</span>
                  <span className="font-semibold text-[#5B3DF5]">
                    {v4.toFixed(1)}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      diff >= 0
                        ? "bg-[#EFF6FF] text-[#2873D9]"
                        : "bg-[#FFF1F4] text-[#D93660]"
                    }`}
                  >
                    {diff >= 0 ? "+" : ""}
                    {diff}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F5FC]">
                  <div
                    style={{ width: `${v3}%` }}
                    className="h-full rounded-full bg-[#4796F8]"
                  />
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F4F5FC]">
                  <div
                    style={{ width: `${v4}%` }}
                    className="h-full rounded-full bg-[#5B3DF5]"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function UnCohortTrendChart({
  cohorts,
  selectedId,
  onSelectCohort,
}: {
  cohorts: UnCohort[];
  selectedId: string;
  onSelectCohort: (id: string) => void;
}) {
  const baseAvg = cohorts[0]?.rataRata ?? 62.3;
  const latest = cohorts[cohorts.length - 1];
  const diffBase = (latest?.rataRata ?? 0) - baseAvg;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[#475569]">
          <span className="inline-block w-4 border-t-2 border-dashed border-[#334155]" />
          Base {cohorts[0]?.shortLabel}: {baseAvg.toFixed(1)}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            (latest?.yoyDelta ?? 0) >= 0
              ? "bg-[#EFF6FF] text-[#1D4ED8]"
              : "bg-[#FFF1F4] text-[#E11D48]"
          }`}
        >
          {(latest?.yoyDelta ?? 0) >= 0 ? "FASE NAIK ↗" : "FASE MENURUN ↘"} ·{" "}
          {diffBase >= 0 ? "+" : ""}
          {diffBase.toFixed(1)} vs Base
        </span>
      </div>

      <div className="relative grid grid-cols-4 items-end gap-4 pt-2">
        <div
          className="pointer-events-none absolute inset-x-2 bottom-[42px] h-44"
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[#334155]/75"
            style={{ bottom: `${Math.min(100, baseAvg)}%` }}
          />
        </div>
        {cohorts.map((item, idx) => {
        const active = item.id === selectedId;
        const heightPct = Math.min(100, item.rataRata);
        const color = active ? "#5B3DF5" : NODE_COLORS[idx % NODE_COLORS.length];

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectCohort(item.id)}
            className={`group flex flex-col items-center rounded-xl p-2.5 transition-all ${
              active
                ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/35"
                : "hover:bg-[#F7F8FC]"
            }`}
          >
            <span
              className={`mb-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${
                item.yoyDelta === null
                  ? "bg-slate-100 text-[#8386A3]"
                  : item.yoyDelta >= 0
                    ? "bg-[#EFF6FF] text-[#2873D9]"
                    : "bg-[#FFF1F4] text-[#D93660]"
              }`}
            >
              {item.yoyDelta === null
                ? "Base"
                : `${item.yoyDelta >= 0 ? "+" : ""}${item.yoyDelta.toFixed(2)}`}
            </span>

            <span className="mb-1.5 font-mono text-sm font-semibold text-[#18182F] tabular-nums">
              {item.rataRata.toFixed(2)}
            </span>

            <div className="flex h-44 w-full max-w-[56px] items-end overflow-hidden rounded-lg bg-[#F4F5FC] p-0.5">
              <div
                style={{ height: `${heightPct}%`, backgroundColor: color }}
                className="w-full rounded-md transition-all group-hover:opacity-90"
              />
            </div>

            <span className="mt-2 font-mono text-xs font-medium text-[#18182F]">
              {item.shortLabel}
            </span>
            <span className="font-mono text-[10px] text-[#8386A3]">
              {item.jumlahPeserta} siswa
            </span>
          </button>
        );
      })}
      </div>
    </div>
  );
}

export function ClassDistributionChart({
  rows,
  selectedClass,
  onSelectClass,
}: {
  rows: ClassBreakdownRow[];
  selectedClass: string;
  onSelectClass: (kelas: string) => void;
}) {
  const maxVal = Math.max(...rows.map((r) => r.total), 20);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-4 text-xs text-[#525470]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
          Laki-laki
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
          Perempuan
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((row) => {
          const active = row.kelas === selectedClass;
          const lPct = (row.laki / maxVal) * 100;
          const pPct = (row.perempuan / maxVal) * 100;

          return (
            <button
              key={row.kelas}
              type="button"
              onClick={() => onSelectClass(row.kelas)}
              className={`grid w-full grid-cols-[72px_1fr_84px] items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/30"
                  : "hover:bg-[#F7F8FC]"
              }`}
            >
              <span className="text-xs font-medium text-[#18182F]">
                {row.kelas}
              </span>
              <div className="flex h-5 w-full overflow-hidden rounded-md bg-[#F4F5FC]">
                <div
                  style={{ width: `${lPct}%` }}
                  className="flex items-center justify-center bg-[#4796F8] font-mono text-[10px] font-medium text-white tabular-nums"
                >
                  {row.laki}
                </div>
                <div
                  style={{ width: `${pPct}%` }}
                  className="flex items-center justify-center border-l border-white/80 bg-[#F44E77] font-mono text-[10px] font-medium text-white tabular-nums"
                >
                  {row.perempuan}
                </div>
              </div>
              <span className="text-right font-mono text-xs font-semibold text-[#18182F] tabular-nums">
                {row.total} ({row.sharePct}%)
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MutasiYearlyChart({
  rows,
  selectedId,
  onSelectYear,
}: {
  rows: MutasiYearRow[];
  selectedId?: string;
  onSelectYear?: (id: string) => void;
}) {
  const maxVal = Math.max(...rows.map((r) => r.total), 16);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-4 text-xs text-[#525470]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
          Laki-laki
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
          Perempuan
        </span>
      </div>

      <div className="grid grid-cols-10 items-end gap-2 pt-3">
        {rows.map((item) => {
          const active = item.id === selectedId;
          const lPct = (item.laki / maxVal) * 100;
          const pPct = (item.perempuan / maxVal) * 100;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectYear?.(item.id)}
              className={`flex flex-col items-center rounded-lg p-1.5 transition-colors ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/35"
                  : "hover:bg-[#F7F8FC]"
              }`}
              title={`${item.tahunAjaran}: Total ${item.total} (L ${item.laki}, P ${item.perempuan})`}
            >
              <span className="mb-1.5 font-mono text-xs font-semibold text-[#18182F] tabular-nums">
                {item.total}
              </span>
              <div className="flex h-40 w-full max-w-[36px] flex-col justify-end overflow-hidden rounded-md bg-[#F4F5FC]">
                <div
                  style={{ height: `${pPct}%` }}
                  className="w-full bg-[#F44E77]"
                />
                <div
                  style={{ height: `${lPct}%` }}
                  className="w-full border-t border-white/80 bg-[#4796F8]"
                />
              </div>
              <span className="mt-2 font-mono text-[10px] text-[#525470]">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MutasiKeluarChart({
  rows,
  selectedId,
  onSelectYear,
}: {
  rows: MutasiKeluarYear[];
  selectedId: string;
  onSelectYear: (id: string) => void;
}) {
  const maxVal = Math.max(...rows.map((r) => r.total), 18);
  const baseTotal = rows[0]?.total ?? 6;
  const latestTotal = rows[rows.length - 1]?.total ?? 4;
  const baseLinePct = (baseTotal / maxVal) * 100;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#525470]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[#475569]">
          <span className="inline-block w-4 border-t-2 border-dashed border-[#334155]" />
          Base {rows[0]?.shortLabel}: {baseTotal} ·{" "}
          <strong className={latestTotal <= baseTotal ? "text-[#059669]" : "text-[#E11D48]"}>
            {latestTotal <= baseTotal ? "MEMBAIK ↘" : "MENINGKAT ↗"} ({latestTotal} siswa)
          </strong>
        </span>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Semester Ganjil
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Semester Genap
          </span>
        </div>
      </div>

      <div className="relative grid grid-cols-9 items-end gap-2 pt-3">
        <div
          className="pointer-events-none absolute inset-x-1 bottom-[26px] h-36"
          aria-hidden="true"
        >
          <div
            className="absolute inset-x-0 border-t-2 border-dashed border-[#334155]/75"
            style={{ bottom: `${baseLinePct}%` }}
          />
        </div>
        {rows.map((item) => {
          const active = item.id === selectedId;
          const ganjilPct = (item.ganjil / maxVal) * 100;
          const genapPct = (item.genap / maxVal) * 100;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectYear(item.id)}
              className={`flex flex-col items-center rounded-lg p-1.5 transition-colors ${
                active
                  ? "bg-[#F4F2FF] ring-1 ring-[#5B3DF5]/35"
                  : "hover:bg-[#F7F8FC]"
              }`}
              title={`${item.tahunAjaran}: ${item.total} keluar (Ganjil ${item.ganjil}, Genap ${item.genap})`}
            >
              <span className="mb-1.5 font-mono text-xs font-semibold text-[#18182F] tabular-nums">
                {item.total}
              </span>
              <div className="flex h-36 w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-md bg-white">
                <div
                  style={{ height: `${genapPct}%` }}
                  className="w-full bg-[#4796F8]"
                />
                <div
                  style={{ height: `${ganjilPct}%` }}
                  className="w-full border-t border-white/80 bg-[#5B3DF5]"
                />
              </div>
              <span className="mt-2 font-mono text-[10px] text-[#525470]">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
