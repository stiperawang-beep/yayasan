"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export interface PieSlideItem {
  id: string;
  code: string;
  shortLabel: string;
  title: string;
  metric: string;
}

interface EngineeringPieMenuProps {
  open: boolean;
  anchor: { x: number; y: number } | null;
  slides: readonly PieSlideItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

const SIZE = 440;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_INNER = 72;
const R_OUTER = 186;
const R_RETICLE = 204;
const HUB_DEADZONE = 34;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function annularSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polar(cx, cy, rOuter, startDeg);
  const p2 = polar(cx, cy, rOuter, endDeg);
  const p3 = polar(cx, cy, rInner, endDeg);
  const p4 = polar(cx, cy, rInner, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function EngineeringPieIcon({
  activeIndex = 0,
  total = 6,
  isOpen = false,
  className = "h-10 w-10",
}: {
  activeIndex?: number;
  total?: number;
  isOpen?: boolean;
  className?: string;
}) {
  const step = 360 / Math.max(1, total);

  const arcPath = (r: number, startDeg: number, endDeg: number) => {
    const p1 = polar(24, 24, r, startDeg);
    const p2 = polar(24, 24, r, endDeg);
    return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  };

  const triArcs = [
    { start: 6, end: 106, color: "#F44E77" }, // Pink
    { start: 126, end: 226, color: "#38BDF8" }, // Biru muda laut
    { start: 246, end: 346, color: "#5B3DF5" }, // Ungu
  ];

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {/* Outer clockwise rotating tri-color orbital telemetry arcs */}
      <g className="origin-center animate-[spin_5.5s_linear_infinite]">
        {triArcs.map((arc) => {
          const tip = polar(24, 24, 21.4, arc.end);
          return (
            <g key={arc.color}>
              <path
                d={arcPath(21.4, arc.start, arc.end)}
                fill="none"
                stroke={arc.color}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <circle
                cx={tip.x.toFixed(2)}
                cy={tip.y.toFixed(2)}
                r="1.75"
                fill={arc.color}
              />
            </g>
          );
        })}
      </g>

      {/* Counter-rotating hairline CAD calibration ring */}
      <circle
        cx="24"
        cy="24"
        r="17.6"
        fill="none"
        stroke={isOpen ? "#5B3DF5" : "#94A3B8"}
        strokeOpacity={isOpen ? 0.75 : 0.45}
        strokeWidth="0.9"
        strokeDasharray="2.2 2.4"
        className="origin-center animate-[spin_10s_linear_infinite_reverse]"
      />

      {/* Precision radial annular pie sectors */}
      {Array.from({ length: total }, (_, idx) => {
        const start = idx * step - step / 2 + 3.5;
        const end = idx * step + step / 2 - 3.5;
        const active = idx === activeIndex;
        return (
          <path
            key={idx}
            d={annularSectorPath(24, 24, 8.2, 15.2, start, end)}
            fill={active ? "#5B3DF5" : isOpen ? "#E0E7FF" : "#EEF2FF"}
            stroke={active ? "#38BDF8" : "#CBD5E1"}
            strokeWidth={active ? "0.9" : "0.6"}
          />
        );
      })}

      {/* Center Gyro Hub + Crosshairs */}
      <path
        d="M24 16.5 V19 M24 29 V31.5 M16.5 24 H19 M29 24 H31.5"
        stroke="#64748B"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <circle
        cx="24"
        cy="24"
        r="5.3"
        fill="#FFFFFF"
        stroke="#18182F"
        strokeWidth="1.2"
      />
      <circle cx="24" cy="24" r="2.2" fill={isOpen ? "#F44E77" : "#5B3DF5"} />
    </svg>
  );
}

export default function EngineeringPieMenu({
  open,
  anchor,
  slides,
  activeId,
  onSelect,
  onClose,
}: EngineeringPieMenuProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const openedAtRef = useRef<number>(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [cursorAngle, setCursorAngle] = useState<number | null>(null);

  const sectorCount = slides.length;
  const stepDeg = 360 / Math.max(1, sectorCount);

  useEffect(() => {
    if (open) {
      openedAtRef.current = performance.now();
      setHoveredIdx(null);
      setCursorAngle(null);
    }
  }, [open]);

  const dialPos = useMemo(() => {
    if (typeof window === "undefined") {
      return { left: "50%", top: "50%" };
    }
    if (!anchor) {
      return {
        left: `${Math.round(window.innerWidth / 2)}px`,
        top: `${Math.round(window.innerHeight / 2)}px`,
      };
    }
    const margin = SIZE / 2 + 16;
    const x = Math.max(margin, Math.min(window.innerWidth - margin, anchor.x));
    const y = Math.max(margin, Math.min(window.innerHeight - margin, anchor.y));
    return { left: `${Math.round(x)}px`, top: `${Math.round(y)}px` };
  }, [anchor, open]);

  const updatePointerTarget = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = clientX - centerX;
      const dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist < HUB_DEADZONE || dist > SIZE / 2 + 24) {
        setHoveredIdx(null);
        setCursorAngle(null);
        return null;
      }

      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 360) % 360;
      const idx = Math.floor(((deg + stepDeg / 2) % 360) / stepDeg);
      setHoveredIdx(idx);
      setCursorAngle(deg);
      return idx;
    },
    [stepDeg]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      updatePointerTarget(e.clientX, e.clientY);
    },
    [updatePointerTarget]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const elapsed = performance.now() - openedAtRef.current;
      // Support hold-and-release radial flick gesture
      if (elapsed > 180 && hoveredIdx !== null && slides[hoveredIdx]) {
        onSelect(slides[hoveredIdx].id);
        onClose();
        e.stopPropagation();
      }
    },
    [hoveredIdx, onClose, onSelect, slides]
  );

  const focusedSlide =
    hoveredIdx !== null
      ? slides[hoveredIdx]
      : slides.find((s) => s.id === activeId) ?? slides[0];

  const focusedBearing =
    hoveredIdx !== null
      ? `${String(Math.round(hoveredIdx * stepDeg)).padStart(3, "0")}°`
      : `${String(
          Math.round(
            Math.max(0, slides.findIndex((s) => s.id === activeId)) * stepDeg
          )
        ).padStart(3, "0")}°`;

  const beamEnd =
    cursorAngle !== null ? polar(CX, CY, R_INNER - 4, cursorAngle) : null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
          onContextMenu={(e) => {
            e.preventDefault();
            onClose();
          }}
          className="no-print fixed inset-0 z-50 bg-[#18182F]/14 backdrop-blur-[2px]"
        >
          <div
            style={{
              left: dialPos.left,
              top: dialPos.top,
              width: `${SIZE}px`,
              height: `${SIZE}px`,
            }}
            className="fixed -translate-x-1/2 -translate-y-1/2 select-none"
          >
            <motion.div
              ref={containerRef}
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 460, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="h-full w-full"
              role="dialog"
              aria-label="Engineering Pie Slide Switcher"
            >
            <svg
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="h-full w-full drop-shadow-[0_18px_48px_rgba(24,24,47,0.16)]"
            >
              {/* Outer CAD reticle ring */}
              <circle
                cx={CX}
                cy={CY}
                r={R_RETICLE}
                fill="none"
                stroke="#BDBCE4"
                strokeWidth="1"
                strokeDasharray="3 4"
                opacity={0.7}
              />

              {/* Degree ticks around perimeter */}
              {Array.from({ length: 24 }, (_, t) => {
                const deg = t * 15;
                const isMajor = deg % 60 === 0;
                const pA = polar(CX, CY, R_OUTER + 6, deg);
                const pB = polar(CX, CY, R_OUTER + (isMajor ? 15 : 10), deg);
                return (
                  <line
                    key={deg}
                    x1={pA.x}
                    y1={pA.y}
                    x2={pB.x}
                    y2={pB.y}
                    stroke={isMajor ? "#5B3DF5" : "#94A3B8"}
                    strokeWidth={isMajor ? 1.5 : 1}
                    opacity={isMajor ? 0.75 : 0.45}
                  />
                );
              })}

              {/* 6 Annular Sectors */}
              {slides.map((slide, idx) => {
                const centerDeg = idx * stepDeg;
                const startDeg = centerDeg - stepDeg / 2 + 1.5;
                const endDeg = centerDeg + stepDeg / 2 - 1.5;
                const path = annularSectorPath(
                  CX,
                  CY,
                  R_INNER,
                  R_OUTER,
                  startDeg,
                  endDeg
                );

                const isHovered = hoveredIdx === idx;
                const isActive = slide.id === activeId;
                const labelPos = polar(CX, CY, (R_INNER + R_OUTER) / 2, centerDeg);

                const fill = isHovered
                  ? "#5B3DF5"
                  : isActive
                    ? "#F4F2FF"
                    : "#FFFFFF";
                const stroke = isHovered
                  ? "#4324D8"
                  : isActive
                    ? "#5B3DF5"
                    : "#CBD5E1";

                return (
                  <g
                    key={slide.id}
                    className="cursor-pointer"
                    onClick={() => {
                      onSelect(slide.id);
                      onClose();
                    }}
                  >
                    <path
                      d={path}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isHovered || isActive ? 1.6 : 1}
                    />

                    {/* Outer active arc marker */}
                    {isActive && !isHovered && (
                      <path
                        d={annularSectorPath(
                          CX,
                          CY,
                          R_OUTER - 4,
                          R_OUTER,
                          startDeg + 4,
                          endDeg - 4
                        )}
                        fill="#5B3DF5"
                      />
                    )}

                    {/* Sector Code */}
                    <text
                      x={labelPos.x}
                      y={labelPos.y - 12}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={
                        isHovered
                          ? "#DCD6FF"
                          : isActive
                            ? "#5B3DF5"
                            : "#8386A3"
                      }
                      fontSize="10"
                      fontWeight="600"
                      className="font-mono"
                    >
                      {slide.code}
                    </text>

                    {/* Sector Title */}
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 3}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={isHovered ? "#FFFFFF" : "#18182F"}
                      fontSize="11.5"
                      fontWeight="600"
                    >
                      {slide.shortLabel}
                    </text>

                    {/* Live Metric Pill */}
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 18}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={
                        isHovered
                          ? "#E0EEFF"
                          : isActive
                            ? "#2873D9"
                            : "#525470"
                      }
                      fontSize="9.5"
                      className="font-mono"
                    >
                      {slide.metric}
                    </text>
                  </g>
                );
              })}

              {/* Radial targeting vector beam */}
              {beamEnd && (
                <g pointerEvents="none">
                  <line
                    x1={CX}
                    y1={CY}
                    x2={beamEnd.x}
                    y2={beamEnd.y}
                    stroke="#5B3DF5"
                    strokeWidth="2"
                  />
                  <circle cx={beamEnd.x} cy={beamEnd.y} r="4" fill="#5B3DF5" />
                </g>
              )}

              {/* Center Engineering Hub */}
              <g onClick={onClose} className="cursor-pointer">
                <circle
                  cx={CX}
                  cy={CY}
                  r={HUB_DEADZONE + 28}
                  fill="#FFFFFF"
                  stroke="#5B3DF5"
                  strokeWidth="1.5"
                />
                <circle
                  cx={CX}
                  cy={CY}
                  r={HUB_DEADZONE + 21}
                  fill="none"
                  stroke="#BDBCE4"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
                {/* Crosshair */}
                <line
                  x1={CX - 8}
                  y1={CY}
                  x2={CX + 8}
                  y2={CY}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <line
                  x1={CX}
                  y1={CY - 8}
                  x2={CX}
                  y2={CY + 8}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />

                <text
                  x={CX}
                  y={CY - 20}
                  textAnchor="middle"
                  fill="#5B3DF5"
                  fontSize="10"
                  fontWeight="600"
                  className="font-mono"
                >
                  {focusedBearing}
                </text>
                <text
                  x={CX}
                  y={CY - 2}
                  textAnchor="middle"
                  fill="#18182F"
                  fontSize="15"
                  fontWeight="700"
                  className="font-mono"
                >
                  {focusedSlide.code} / {String(slides.length).padStart(2, "0")}
                </text>
                <text
                  x={CX}
                  y={CY + 16}
                  textAnchor="middle"
                  fill="#525470"
                  fontSize="10"
                  fontWeight="600"
                >
                  {focusedSlide.shortLabel}
                </text>
                <text
                  x={CX}
                  y={CY + 30}
                  textAnchor="middle"
                  fill="#8386A3"
                  fontSize="8.5"
                  className="font-mono"
                >
                  ESC / KLIK TUTUP
                </text>
              </g>
            </svg>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
