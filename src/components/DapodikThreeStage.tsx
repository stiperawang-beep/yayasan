"use client";

import React, { useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  OrbitControls,
  RoundedBox,
  Text,
} from "@react-three/drei";
import * as THREE from "three";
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
import { TACTICAL_MODULES } from "@/components/TacticalRoadmapBoard";

export type ThreeMetricMode =
  | "pd"
  | "kelas"
  | "intake"
  | "mutasi"
  | "mutasiKeluar"
  | "beasiswa"
  | "btq"
  | "un"
  | "donut"
  | "gender"
  | "ptk"
  | "sintesis"
  | "solusi";
export type CameraPreset = "isometric" | "front" | "top";

interface DapodikThreeStageProps {
  periods: DapodikPeriod[];
  intakeYears: SiswaMasukYear[];
  mutasiRows: MutasiYearRow[];
  mutasiKeluarRows: MutasiKeluarYear[];
  beasiswaYears: BeasiswaYear[];
  btqCohorts: BtqCohort[];
  unCohorts: UnCohort[];
  classRows: ClassBreakdownRow[];
  selectedId: string;
  selectedIntakeId: string;
  selectedMutasiId: string;
  selectedMutasiKeluarId: string;
  selectedBeasiswaId: string;
  selectedBtqId: string;
  selectedUnId: string;
  selectedClassId: string;
  onSelectPeriod: (id: string) => void;
  onSelectIntake: (id: string) => void;
  onSelectMutasi: (id: string) => void;
  onSelectMutasiKeluar: (id: string) => void;
  onSelectBeasiswa: (id: string) => void;
  onSelectBtq: (id: string) => void;
  onSelectUn: (id: string) => void;
  onSelectClass: (kelas: string) => void;
  selectedSintesisId?: string;
  onSelectSintesis?: (id: string) => void;
  selectedSolusiId?: string;
  onSelectSolusi?: (id: string) => void;
  mode: ThreeMetricMode;
  preset: CameraPreset;
  autoRotate?: boolean;
  heightClass?: string;
}

export const ISOMETRIC_PALETTE = {
  lavender: "#BDBCE4",
  coral: "#F44E77",
  sky: "#4796F8",
  indigo: "#5B3DF5",
  indigoDeep: "#4324D8",
  ink: "#18182F",
  muted: "#8386A3",
} as const;

const PILLAR_CYCLE = [
  ISOMETRIC_PALETTE.lavender,
  ISOMETRIC_PALETTE.coral,
  ISOMETRIC_PALETTE.sky,
  ISOMETRIC_PALETTE.indigo,
] as const;

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  isometric: [8.8, 5.6, 9.6],
  front: [0, 3.2, 11.4],
  top: [0.01, 10.6, 4.4],
};

function CameraController({ preset }: { preset: CameraPreset }) {
  const { camera } = useThree();
  const targetPos = useMemo(
    () => new THREE.Vector3(...CAMERA_POSITIONS[preset]),
    [preset]
  );
  const animating = useRef(false);
  const lastPreset = useRef<CameraPreset>(preset);

  if (lastPreset.current !== preset) {
    lastPreset.current = preset;
    animating.current = true;
  }

  useFrame((_, delta) => {
    if (!animating.current) return;
    camera.position.lerp(targetPos, Math.min(1, delta * 4.5));
    if (camera.position.distanceTo(targetPos) < 0.05) {
      camera.position.copy(targetPos);
      animating.current = false;
    }
  });

  return null;
}

interface PillarBarProps {
  x: number;
  yOffset?: number;
  z?: number;
  width?: number;
  depth?: number;
  targetHeight: number;
  color: string;
  isSelected: boolean;
  isHovered: boolean;
  onClick: () => void;
  onHover: (hovering: boolean) => void;
}

function AnimatedPillar({
  x,
  yOffset = 0,
  z = 0,
  width = 0.6,
  depth = 0.6,
  targetHeight,
  color,
  isSelected,
  isHovered,
  onClick,
  onHover,
}: PillarBarProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const currentHeight = useRef(Math.max(0.14, targetHeight));

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    const safeTarget = Math.max(0.14, targetHeight);
    currentHeight.current = THREE.MathUtils.lerp(
      currentHeight.current,
      safeTarget,
      Math.min(1, delta * 7)
    );
    const scaleY = currentHeight.current;
    meshRef.current.scale.y = scaleY;
    meshRef.current.position.y = yOffset + scaleY / 2;
  });

  return (
    <RoundedBox
      ref={meshRef}
      args={[width, 1, depth]}
      radius={0.04}
      smoothness={3}
      position={[x, yOffset + Math.max(0.14, targetHeight) / 2, z]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover(true);
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
        onHover(false);
      }}
    >
      <meshStandardMaterial
        color={color}
        roughness={isSelected || isHovered ? 0.2 : 0.34}
        metalness={0.04}
        emissive={isSelected ? color : "#000000"}
        emissiveIntensity={isSelected ? 0.14 : isHovered ? 0.08 : 0}
      />
    </RoundedBox>
  );
}

interface TrajectoryPoint {
  x: number;
  y: number;
  value: number;
  pillText?: string;
  isSelected?: boolean;
  isPeak?: boolean;
  isLatest?: boolean;
}

function PillarCalloutPill({
  x,
  y,
  label,
  highlight = false,
}: {
  x: number;
  y: number;
  label: string;
  highlight?: boolean;
}) {
  const pillW = Math.max(0.62, label.length * 0.145 + 0.28);
  return (
    <group position={[x, y, 0.08]}>
      <RoundedBox args={[pillW, 0.34, 0.04]} radius={0.08} smoothness={3}>
        <meshBasicMaterial color={highlight ? "#4F46E5" : "#E2E8F0"} />
      </RoundedBox>
      <RoundedBox
        args={[pillW - 0.03, 0.31, 0.045]}
        radius={0.07}
        smoothness={3}
        position={[0, 0, 0.005]}
      >
        <meshBasicMaterial color="#FFFFFF" />
      </RoundedBox>
      <Text
        position={[0, 0, 0.032]}
        fontSize={0.175}
        color={highlight ? "#4324D8" : "#1E293B"}
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
}

function TransitionTrajectory({
  points,
  baseY,
  baseLabel,
  invertPositive = false,
}: {
  points: TrajectoryPoint[];
  baseY: number;
  baseLabel: string;
  invertPositive?: boolean;
}) {
  const cometRef = useRef<THREE.Mesh>(null);

  const linePoints = useMemo(
    () => points.map((p) => new THREE.Vector3(p.x, p.y + 0.22, 0.04)),
    [points]
  );

  const { curve, coreGeo, haloGeo } = useMemo(() => {
    if (linePoints.length < 2) {
      return { curve: null, coreGeo: null, haloGeo: null };
    }
    const c = new THREE.CatmullRomCurve3(linePoints, false, "catmullrom", 0.45);
    const core = new THREE.TubeGeometry(c, Math.max(64, linePoints.length * 14), 0.034, 12, false);
    const halo = new THREE.TubeGeometry(c, Math.max(64, linePoints.length * 14), 0.082, 12, false);
    return { curve: c, coreGeo: core, haloGeo: halo };
  }, [linePoints]);

  const baseSegments = useMemo(() => {
    if (points.length === 0) return [];
    const minX = points[0].x - 0.56;
    const maxX = points[points.length - 1].x + 0.56;
    const dashes: number[] = [];
    const step = 0.34;
    for (let x = minX; x < maxX; x += step) {
      dashes.push(x + 0.1);
    }
    return dashes;
  }, [points]);

  useFrame((state) => {
    if (!cometRef.current || !curve) return;
    const t = (state.clock.elapsedTime * 0.16) % 1;
    const pos = curve.getPointAt(t);
    cometRef.current.position.copy(pos);
  });

  if (points.length === 0) return null;

  const lastVal = points[points.length - 1].value;
  const firstVal = points[0].value;
  const netGood = invertPositive ? lastVal <= firstVal : lastVal >= firstVal;
  const splineColor = netGood ? "#5B3DF5" : "#F43F5E";
  const haloColor = netGood ? "#818CF8" : "#FB7185";

  return (
    <group>
      {/* Soft Luminous Outer Aura Spline */}
      {haloGeo && (
        <mesh geometry={haloGeo}>
          <meshBasicMaterial color={haloColor} transparent opacity={0.19} />
        </mesh>
      )}

      {/* Smooth Continuous Catmull-Rom Transition Curve */}
      {coreGeo && (
        <mesh geometry={coreGeo}>
          <meshStandardMaterial
            color={splineColor}
            emissive={splineColor}
            emissiveIntensity={0.42}
            roughness={0.2}
          />
        </mesh>
      )}

      {/* Glowing Pearl Nodes Along Curve */}
      {linePoints.map((pos, idx) => {
        const pt = points[idx];
        const showPill = Boolean(pt.pillText && (pt.isSelected || pt.isPeak || pt.isLatest));
        return (
          <group key={idx}>
            <mesh position={pos}>
              <sphereGeometry args={[pt.isSelected ? 0.088 : 0.068, 16, 16]} />
              <meshStandardMaterial
                color="#FFFFFF"
                emissive={pt.isSelected ? "#5B3DF5" : splineColor}
                emissiveIntensity={pt.isSelected ? 0.75 : 0.45}
                roughness={0.15}
              />
            </mesh>
            {showPill && pt.pillText ? (
              <PillarCalloutPill
                x={pos.x}
                y={pos.y + 0.34}
                label={pt.pillText}
                highlight={pt.isSelected}
              />
            ) : (
              pt.pillText && (
                <Text
                  position={[pos.x, pos.y + 0.22, 0.04]}
                  fontSize={0.17}
                  color="#64748B"
                  anchorX="center"
                  anchorY="middle"
                >
                  {pt.pillText}
                </Text>
              )
            )}
          </group>
        );
      })}

      {/* Traveling Trajectory Flow Orb */}
      {curve && (
        <mesh ref={cometRef}>
          <sphereGeometry args={[0.105, 16, 16]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      )}

      {/* Clean Subtle Dashed Baseline Comparison Line */}
      {baseSegments.map((bx, i) => (
        <mesh key={i} position={[bx, baseY, 0.56]}>
          <boxGeometry args={[0.18, 0.015, 0.015]} />
          <meshBasicMaterial color="#475569" transparent opacity={0.62} />
        </mesh>
      ))}

      <Text
        position={[points[0].x - 0.62, baseY + 0.14, 0.6]}
        fontSize={0.165}
        color="#475569"
        anchorX="left"
        anchorY="middle"
      >
        {`BASE ${baseLabel}`}
      </Text>
    </group>
  );
}

interface DonutSliceDef {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
  startAngle: number;
  endAngle: number;
  height: number;
}

function SteppedDonutSegment({ slice }: { slice: DonutSliceDef }) {
  const geometry = useMemo(() => {
    const outerR = 2.55;
    const innerR = 1.15;
    const gap = 0.04;
    const a0 = slice.startAngle + gap;
    const a1 = Math.max(a0 + 0.05, slice.endAngle - gap);

    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, a0, a1, false);
    shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
    shape.absarc(0, 0, innerR, a1, a0, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: slice.height,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 3,
      curveSegments: 36,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [slice.startAngle, slice.endAngle, slice.height]);

  const midAngle = (slice.startAngle + slice.endAngle) / 2;
  const labelR = 1.85;
  const lx = Math.cos(midAngle) * labelR;
  const lz = -Math.sin(midAngle) * labelR;

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={slice.color}
          roughness={0.28}
          metalness={0.04}
        />
      </mesh>
      <Text
        position={[lx, slice.height + 0.08, lz]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={slice.percent >= 15 ? 0.34 : 0.24}
        color={slice.id === "tendik" ? "#18182F" : "#FFFFFF"}
        anchorX="center"
        anchorY="middle"
      >
        {`${slice.percent}%`}
      </Text>
    </group>
  );
}

/** Animated CAD targeting ring pulsing under the active 3D pillar. */
function SelectedBeaconRing({ x, z = 0 }: { x: number; z?: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() * 0.85) % 1;
    if (ringRef.current) {
      const s = 0.72 + t * 0.55;
      ringRef.current.scale.set(s, s, 1);
    }
    if (matRef.current) {
      matRef.current.opacity = (1 - t) * 0.65;
    }
  });

  return (
    <mesh
      ref={ringRef}
      position={[x, 0.015, z]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[0.42, 0.5, 32]} />
      <meshBasicMaterial
        ref={matRef}
        color={ISOMETRIC_PALETTE.indigo}
        transparent
        opacity={0.5}
      />
    </mesh>
  );
}

function SteppedDonutScene({ period }: { period: DapodikPeriod }) {
  const groupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.16;
      groupRef.current.position.y = 0.09 + Math.sin(t * 1.4) * 0.04;
    }
    if (haloRef.current) {
      haloRef.current.rotation.z -= delta * 0.25;
    }
  });

  const slices = useMemo<DonutSliceDef[]>(() => {
    const items = [
      {
        id: "pd-p",
        label: "PD Perempuan",
        value: period.pd.perempuan,
        color: ISOMETRIC_PALETTE.indigo,
        height: 2.25,
      },
      {
        id: "pd-l",
        label: "PD Laki-laki",
        value: period.pd.laki,
        color: ISOMETRIC_PALETTE.sky,
        height: 1.75,
      },
      {
        id: "guru",
        label: "Guru",
        value: period.guru.total,
        color: ISOMETRIC_PALETTE.coral,
        height: 1.35,
      },
      {
        id: "tendik",
        label: "Tendik",
        value: period.tendik.total,
        color: ISOMETRIC_PALETTE.lavender,
        height: 0.95,
      },
    ];

    const total = Math.max(
      1,
      items.reduce((sum, x) => sum + x.value, 0)
    );

    let cursor = Math.PI * 0.35;
    return items.map((item) => {
      const span = (item.value / total) * Math.PI * 2;
      const startAngle = cursor;
      const endAngle = cursor + span;
      cursor = endAngle;
      return {
        ...item,
        percent: Math.round((item.value / total) * 100),
        startAngle,
        endAngle,
      };
    });
  }, [period]);

  return (
    <group>
      <group ref={groupRef} position={[0, 0.09, 0]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.78, 0.78, 1.44, 48]} />
          <meshStandardMaterial color="#F1F2FA" roughness={0.35} metalness={0.02} />
        </mesh>

        {slices.map((slice) => (
          <SteppedDonutSegment key={slice.id} slice={slice} />
        ))}
      </group>

      {/* Outer CAD Telemetry Orbit Ring */}
      <mesh ref={haloRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.86, 2.93, 64]} />
        <meshBasicMaterial color={ISOMETRIC_PALETTE.indigo} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.14, 3.17, 64]} />
        <meshBasicMaterial color={ISOMETRIC_PALETTE.lavender} transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

function SceneContent({
  periods,
  intakeYears,
  mutasiRows,
  mutasiKeluarRows,
  beasiswaYears,
  btqCohorts,
  unCohorts,
  classRows,
  selectedId,
  selectedIntakeId,
  selectedMutasiId,
  selectedMutasiKeluarId,
  selectedBeasiswaId,
  selectedBtqId,
  selectedUnId,
  selectedClassId,
  onSelectPeriod,
  onSelectIntake,
  onSelectMutasi,
  onSelectMutasiKeluar,
  onSelectBeasiswa,
  onSelectBtq,
  onSelectUn,
  onSelectClass,
  selectedSintesisId = "Y2",
  onSelectSintesis,
  selectedSolusiId = "ppdb",
  onSelectSolusi,
  mode,
  preset,
  autoRotate = true,
}: DapodikThreeStageProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const selectedPeriod = useMemo(
    () => periods.find((p) => p.id === selectedId) ?? periods[periods.length - 1],
    [periods, selectedId]
  );

  const btqGraded = useMemo(
    () => btqCohorts.filter((c) => c.hasGrades && c.subjects),
    [btqCohorts]
  );

  const btqSubjects: { key: BtqSubjectKey; label: string }[] = useMemo(
    () => [
      { key: "btq", label: "BTQ" },
      { key: "tahfidz", label: "Tahfizh" },
      { key: "bArab", label: "B. Arab" },
      { key: "praktekIbadah", label: "P. Ibadah" },
      { key: "bInggris", label: "B. Inggris" },
    ],
    []
  );

  const maxMetric = useMemo(() => {
    if (mode === "un" || mode === "btq") return 100;
    if (mode === "kelas") {
      return Math.max(
        ...classRows.map((c) => Math.max(c.laki, c.perempuan)),
        12
      );
    }
    if (mode === "beasiswa") {
      return Math.max(...beasiswaYears.map((y) => y.total), 30);
    }
    if (mode === "mutasiKeluar") {
      return Math.max(...mutasiKeluarRows.map((m) => m.total), 18);
    }
    if (mode === "mutasi") {
      return Math.max(...mutasiRows.map((m) => m.total), 14);
    }
    if (mode === "intake") {
      return Math.max(...intakeYears.map((y) => y.total), 30);
    }
    if (mode === "pd") {
      return Math.max(...periods.map((p) => p.pd.total), 120);
    }
    if (mode === "gender") {
      return Math.max(
        ...periods.map((p) => Math.max(p.pd.laki, p.pd.perempuan)),
        65
      );
    }
    return Math.max(
      ...periods.map((p) => Math.max(p.guru.total, p.tendik.total)),
      15
    );
  }, [periods, intakeYears, mutasiRows, mutasiKeluarRows, beasiswaYears, classRows, mode]);

  const sintesisNodes = useMemo(() => {
    const latestP = periods[periods.length - 1];
    const peakPd = Math.max(...periods.map((p) => p.pd.total), 117);
    const totalIntake = intakeYears.reduce((a, b) => a + b.total, 0);
    const totalKeluar = mutasiKeluarRows.reduce((a, b) => a + b.total, 0);
    const latestKeluar = mutasiKeluarRows[mutasiKeluarRows.length - 1]?.total ?? 0;
    const totalBeasiswa = beasiswaYears.reduce((a, b) => a + b.total, 0);
    const latestBtqAvg =
      btqGraded[btqGraded.length - 1]?.rataRataUmum ?? 90.1;
    const ratio = latestP ? latestP.pd.total / Math.max(1, latestP.guru.total) : 9.9;
    return [
      {
        id: "X1",
        label: "X1 PPDB",
        top: `${totalIntake} Msk`,
        height: 2.55,
        color: ISOMETRIC_PALETTE.sky,
      },
      {
        id: "X2",
        label: "X2 Keluar",
        top: `${totalKeluar} (${latestKeluar} kn)`,
        height: 2.15,
        color: ISOMETRIC_PALETTE.coral,
      },
      {
        id: "X3",
        label: "X3 PTK",
        top: `1:${ratio.toFixed(1)}`,
        height: 3.1,
        color: ISOMETRIC_PALETTE.indigo,
      },
      {
        id: "X4",
        label: "X4 Dana",
        top: `${totalBeasiswa} Bsw`,
        height: 2.45,
        color: ISOMETRIC_PALETTE.lavender,
      },
      {
        id: "Y1",
        label: "Y1 PD",
        top: `${latestP?.pd.total ?? 79}/${peakPd}`,
        height: 2.65,
        color: ISOMETRIC_PALETTE.sky,
      },
      {
        id: "Y2",
        label: "Y2 Mutu",
        top: `BTQ ${latestBtqAvg.toFixed(1)}`,
        height: 3.45,
        color: ISOMETRIC_PALETTE.indigoDeep,
      },
    ];
  }, [periods, intakeYears, mutasiKeluarRows, beasiswaYears, btqGraded]);

  const spacing =
    mode === "un"
      ? 2.4
      : mode === "btq" || mode === "sintesis"
        ? 2.0
        : mode === "kelas"
          ? 1.75
          : mode === "beasiswa"
            ? 1.55
            : mode === "solusi"
              ? 1.16
              : mode === "mutasiKeluar"
                ? 1.28
                : mode === "intake" || mode === "mutasi"
                  ? 1.16
                  : Math.min(1.08, 11.4 / Math.max(1, periods.length - 1));

  const count =
    mode === "solusi"
      ? TACTICAL_MODULES.length
      : mode === "sintesis"
        ? sintesisNodes.length
        : mode === "un"
          ? unCohorts.length
          : mode === "btq"
            ? btqSubjects.length
            : mode === "kelas"
              ? classRows.length
              : mode === "beasiswa"
                ? beasiswaYears.length
                : mode === "mutasiKeluar"
                  ? mutasiKeluarRows.length
                  : mode === "mutasi"
                    ? mutasiRows.length
                    : mode === "intake"
                      ? intakeYears.length
                      : periods.length;
  const startX = -((count - 1) * spacing) / 2;

  const trajectorySpec = useMemo((): {
    points: TrajectoryPoint[];
    baseY: number;
    baseLabel: string;
    invertPositive?: boolean;
  } | null => {
    const start = -((count - 1) * spacing) / 2;
    const hMax = 3.55;
    if (mode === "pd" && periods.length > 0) {
      const peakVal = Math.max(...periods.map((p) => p.pd.total));
      const pts = periods.map((p, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (p.pd.total / maxMetric) * hMax),
        value: p.pd.total,
        pillText: p.id === selectedId ? `${p.pd.total} PD` : String(p.pd.total),
        isSelected: p.id === selectedId,
        isPeak: p.pd.total === peakVal,
        isLatest: i === periods.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: String(periods[0].pd.total) };
    }
    if (mode === "intake" && intakeYears.length > 0) {
      const peakVal = Math.max(...intakeYears.map((y) => y.total));
      const pts = intakeYears.map((y, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (y.total / maxMetric) * hMax),
        value: y.total,
        pillText: y.id === selectedIntakeId ? `${y.total} Masuk` : String(y.total),
        isSelected: y.id === selectedIntakeId,
        isPeak: y.total === peakVal,
        isLatest: i === intakeYears.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: String(intakeYears[0].total) };
    }
    if (mode === "mutasi" && mutasiRows.length > 0) {
      const peakVal = Math.max(...mutasiRows.map((m) => m.total));
      const pts = mutasiRows.map((m, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (m.total / maxMetric) * hMax),
        value: m.total,
        pillText: m.id === selectedMutasiId ? `${m.total} Mutasi` : String(m.total),
        isSelected: m.id === selectedMutasiId,
        isPeak: m.total === peakVal,
        isLatest: i === mutasiRows.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: String(mutasiRows[0].total), invertPositive: true };
    }
    if (mode === "mutasiKeluar" && mutasiKeluarRows.length > 0) {
      const peakVal = Math.max(...mutasiKeluarRows.map((m) => m.total));
      const pts = mutasiKeluarRows.map((m, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (m.total / maxMetric) * hMax),
        value: m.total,
        pillText: m.id === selectedMutasiKeluarId ? `${m.total} Keluar` : String(m.total),
        isSelected: m.id === selectedMutasiKeluarId,
        isPeak: m.total === peakVal,
        isLatest: i === mutasiKeluarRows.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: String(mutasiKeluarRows[0].total), invertPositive: true };
    }
    if (mode === "beasiswa" && beasiswaYears.length > 0) {
      const peakVal = Math.max(...beasiswaYears.map((b) => b.total));
      const pts = beasiswaYears.map((b, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (b.total / maxMetric) * hMax),
        value: b.total,
        pillText: b.id === selectedBeasiswaId ? `${b.total} Anak` : String(b.total),
        isSelected: b.id === selectedBeasiswaId,
        isPeak: b.total === peakVal,
        isLatest: i === beasiswaYears.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: String(beasiswaYears[0].total) };
    }
    if (mode === "un" && unCohorts.length > 0) {
      const peakVal = Math.max(...unCohorts.map((u) => u.rataRata));
      const pts = unCohorts.map((u, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (u.rataRata / maxMetric) * hMax),
        value: u.rataRata,
        pillText: u.rataRata.toFixed(1),
        isSelected: u.id === selectedUnId,
        isPeak: u.rataRata === peakVal,
        isLatest: i === unCohorts.length - 1,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: unCohorts[0].rataRata.toFixed(1) };
    }
    if (mode === "kelas" && classRows.length > 0) {
      const avg = classRows.reduce((s, r) => s + r.total, 0) / classRows.length;
      const peakVal = Math.max(...classRows.map((c) => c.total));
      const avgGender = avg / 2;
      const pts = classRows.map((c, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (Math.max(c.laki, c.perempuan) / maxMetric) * hMax),
        value: c.total,
        pillText: `${c.total} Siswa`,
        isSelected: c.kelas === selectedClassId,
        isPeak: c.total === peakVal,
        isLatest: i === classRows.length - 1,
      }));
      return {
        points: pts,
        baseY: Math.max(0.14, (avgGender / maxMetric) * hMax),
        baseLabel: `Rata ${avg.toFixed(1)}`,
      };
    }
    if (mode === "ptk" && periods.length > 0) {
      const pts = periods.map((p, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (Math.max(p.guru.total, p.tendik.total) / maxMetric) * hMax),
        value: p.ptk.total,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: `${periods[0].ptk.total} PTK` };
    }
    if (mode === "gender" && periods.length > 0) {
      const pts = periods.map((p, i) => ({
        x: start + i * spacing,
        y: Math.max(0.14, (Math.max(p.pd.laki, p.pd.perempuan) / maxMetric) * hMax),
        value: p.pd.total,
      }));
      return { points: pts, baseY: pts[0].y, baseLabel: `${periods[0].pd.laki}L/${periods[0].pd.perempuan}P` };
    }
    if (mode === "btq" && btqGraded.length >= 2) {
      const cA3 = btqGraded[0];
      const cA4 = btqGraded[btqGraded.length - 1];
      const pts = btqSubjects.map((s, i) => {
        const val = cA4.subjects?.[s.key]?.avg ?? 0;
        return {
          x: start + i * spacing,
          y: Math.max(0.14, (val / maxMetric) * hMax),
          value: val,
        };
      });
      const baseAvgA3 = cA3.rataRataUmum ?? 86.3;
      return {
        points: pts,
        baseY: Math.max(0.14, (baseAvgA3 / maxMetric) * hMax),
        baseLabel: `A3 ${baseAvgA3.toFixed(1)}`,
      };
    }
    return null;
  }, [
    mode,
    count,
    spacing,
    maxMetric,
    periods,
    intakeYears,
    mutasiRows,
    mutasiKeluarRows,
    beasiswaYears,
    unCohorts,
    classRows,
    btqGraded,
    btqSubjects,
  ]);

  return (
    <>
      <hemisphereLight args={["#FFFFFF", "#E2E8F0", 1.3]} />
      <directionalLight
        position={[7, 13, 8]}
        intensity={1.35}
        color="#FFFFFF"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <directionalLight position={[-7, 6, -5]} intensity={0.45} color="#EEF2FF" />

      <CameraController preset={preset} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom={true}
        autoRotate={autoRotate && mode !== "donut"}
        autoRotateSpeed={0.38}
        minDistance={6.8}
        maxDistance={16}
        minPolarAngle={0.3}
        maxPolarAngle={1.34}
        target={[0, 1.35, 0]}
      />

      {/* Crisp Frosted Translucent Isometric Plinth */}
      <group position={[0, -0.14, 0]}>
        <RoundedBox
          args={[mode === "donut" ? 7.6 : 13.2, 0.24, mode === "donut" ? 7.2 : 3.8]}
          radius={0.08}
          smoothness={3}
          receiveShadow
        >
          <meshStandardMaterial color="#F8FAFC" transparent opacity={0.56} roughness={0.55} metalness={0.03} />
        </RoundedBox>
        <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry
            args={[mode === "donut" ? 7.1 : 12.8, mode === "donut" ? 6.7 : 3.4]}
          />
          <meshBasicMaterial color="#EEF2F6" transparent opacity={0.42} />
        </mesh>
      </group>

      {mode !== "donut" &&
        [-1.1, -0.55, 0, 0.55, 1.1].map((zLine, idx) => (
          <mesh key={idx} position={[0, 0.002, zLine]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12.4, 0.016]} />
            <meshBasicMaterial color="#94A3B8" transparent opacity={0.48} />
          </mesh>
        ))}

      {trajectorySpec && (
        <TransitionTrajectory
          points={trajectorySpec.points}
          baseY={trajectorySpec.baseY}
          baseLabel={trajectorySpec.baseLabel}
          invertPositive={trajectorySpec.invertPositive}
        />
      )}

      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.18}
        scale={16}
        blur={2.2}
        far={5}
        color="#18182F"
      />

      {mode === "donut" ? (
        <SteppedDonutScene period={selectedPeriod} />
      ) : mode === "solusi" ? (
        <group>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[10.8, 0.05]} />
            <meshBasicMaterial color={ISOMETRIC_PALETTE.indigo} transparent opacity={0.34} />
          </mesh>
          {TACTICAL_MODULES.map((mod, idx) => {
            const x = startX + idx * spacing;
            const isSelected = mod.id === selectedSolusiId;
            const isHovered = mod.id === hoveredId;
            return (
              <group key={mod.id}>
                {isSelected && <SelectedBeaconRing x={x} />}
                <AnimatedPillar
                  x={x}
                  width={0.62}
                  depth={0.62}
                  targetHeight={mod.worldHeight}
                  color={isSelected ? ISOMETRIC_PALETTE.indigo : mod.accentColor}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectSolusi?.(mod.id)}
                  onHover={(h) => setHoveredId(h ? mod.id : null)}
                />
                {isSelected ? (
                  <PillarCalloutPill
                    x={x}
                    y={mod.worldHeight + 0.5}
                    label={`${mod.code} · ${mod.targetKpi}`}
                    highlight
                  />
                ) : (
                  <Text
                    position={[x, mod.worldHeight + 0.28, 0]}
                    fontSize={0.18}
                    color={ISOMETRIC_PALETTE.muted}
                    anchorX="center"
                    anchorY="middle"
                  >
                    {mod.code}
                  </Text>
                )}
                <Text
                  position={[x, 0.02, 1.38]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={0.175}
                  color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.ink}
                  anchorX="center"
                  anchorY="middle"
                >
                  {mod.title.split(" ")[0]}
                </Text>
              </group>
            );
          })}
        </group>
      ) : mode === "sintesis" ? (
        <group>
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[10.4, 0.06]} />
            <meshBasicMaterial color={ISOMETRIC_PALETTE.indigo} transparent opacity={0.38} />
          </mesh>
          {sintesisNodes.map((node, idx) => {
            const x = startX + idx * spacing;
            const isSelected = node.id === selectedSintesisId;
            const isHovered = node.id === hoveredId;
            return (
              <group key={node.id}>
                {isSelected && <SelectedBeaconRing x={x} />}
                <AnimatedPillar
                  x={x}
                  width={0.86}
                  depth={0.86}
                  targetHeight={node.height}
                  color={node.color}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectSintesis?.(node.id)}
                  onHover={(h) => setHoveredId(h ? node.id : null)}
                />
                <Text
                  position={[x, node.height + 0.3, 0]}
                  fontSize={isSelected ? 0.25 : 0.2}
                  color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.ink}
                  anchorX="center"
                  anchorY="middle"
                >
                  {node.top}
                </Text>
                <Text
                  position={[x, 0.02, 1.38]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={0.22}
                  color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                  anchorX="center"
                  anchorY="middle"
                >
                  {node.label}
                </Text>
              </group>
            );
          })}
        </group>
      ) : mode === "un" ? (
        unCohorts.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedUnId;
          const isHovered = item.id === hoveredId;
          const height = (item.rataRata / maxMetric) * 3.55;
          const barColor = isSelected
            ? ISOMETRIC_PALETTE.indigo
            : PILLAR_CYCLE[idx % PILLAR_CYCLE.length];

          return (
            <group key={item.id}>
              <AnimatedPillar
                x={x}
                width={0.92}
                depth={0.92}
                targetHeight={height}
                color={barColor}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectUn(item.id)}
                onHover={(h) => setHoveredId(h ? item.id : null)}
              />

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.23}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.shortLabel}
              </Text>
            </group>
          );
        })
      ) : mode === "kelas" ? (
        classRows.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.kelas === selectedClassId;
          const isHovered = item.kelas === hoveredId;
          const maxWorldHeight = 3.55;
          const hMale = (item.laki / maxMetric) * maxWorldHeight;
          const hFemale = (item.perempuan / maxMetric) * maxWorldHeight;

          return (
            <group key={item.kelas}>
              <AnimatedPillar
                x={x - 0.26}
                z={0.14}
                width={0.44}
                depth={0.44}
                targetHeight={hMale}
                color={ISOMETRIC_PALETTE.sky}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectClass(item.kelas)}
                onHover={(h) => setHoveredId(h ? item.kelas : null)}
              />
              <AnimatedPillar
                x={x + 0.26}
                z={-0.14}
                width={0.44}
                depth={0.44}
                targetHeight={hFemale}
                color={ISOMETRIC_PALETTE.coral}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectClass(item.kelas)}
                onHover={(h) => setHoveredId(h ? item.kelas : null)}
              />

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.21}
                color={isSelected ? ISOMETRIC_PALETTE.ink : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.kelas}
              </Text>
            </group>
          );
        })
      ) : mode === "btq" ? (
        btqSubjects.map((subj, idx) => {
          const x = startX + idx * spacing;
          const a3 = btqGraded[0];
          const a4 = btqGraded[1];
          const v3 = a3?.subjects?.[subj.key].avg ?? 0;
          const v4 = a4?.subjects?.[subj.key].avg ?? 0;
          const maxWorldHeight = 3.55;
          const h3 = (v3 / maxMetric) * maxWorldHeight;
          const h4 = (v4 / maxMetric) * maxWorldHeight;

          return (
            <group key={subj.key}>
              <AnimatedPillar
                x={x - 0.34}
                z={0.14}
                width={0.54}
                depth={0.54}
                targetHeight={h3}
                color={ISOMETRIC_PALETTE.sky}
                isSelected={selectedBtqId === a3?.id}
                isHovered={hoveredId === `${subj.key}-3`}
                onClick={() => a3 && onSelectBtq(a3.id)}
                onHover={(h) => setHoveredId(h ? `${subj.key}-3` : null)}
              />
              <AnimatedPillar
                x={x + 0.34}
                z={-0.14}
                width={0.54}
                depth={0.54}
                targetHeight={h4}
                color={ISOMETRIC_PALETTE.indigo}
                isSelected={selectedBtqId === a4?.id}
                isHovered={hoveredId === `${subj.key}-4`}
                onClick={() => a4 && onSelectBtq(a4.id)}
                onHover={(h) => setHoveredId(h ? `${subj.key}-4` : null)}
              />

              <Text
                position={[x - 0.34, h3 + 0.24, 0.14]}
                fontSize={0.2}
                color={ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {v3.toFixed(1)}
              </Text>
              <Text
                position={[x + 0.34, h4 + 0.26, -0.14]}
                fontSize={0.22}
                color={ISOMETRIC_PALETTE.indigo}
                anchorX="center"
                anchorY="middle"
              >
                {v4.toFixed(1)}
              </Text>

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.22}
                color={ISOMETRIC_PALETTE.ink}
                anchorX="center"
                anchorY="middle"
              >
                {subj.label}
              </Text>
            </group>
          );
        })
      ) : mode === "beasiswa" ? (
        beasiswaYears.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedBeasiswaId;
          const isHovered = item.id === hoveredId;
          const maxWorldHeight = 3.55;

          const segments = [
            { key: "pip", val: item.pip, color: ISOMETRIC_PALETTE.indigo },
            { key: "tahfidz", val: item.tahfidz, color: ISOMETRIC_PALETTE.sky },
            { key: "baznas", val: item.baznas, color: ISOMETRIC_PALETTE.coral },
            { key: "spm", val: item.spm, color: ISOMETRIC_PALETTE.lavender },
          ].filter((s) => s.val > 0);

          let runningY = 0;
          const stacked = segments.map((seg) => {
            const h = (seg.val / maxMetric) * maxWorldHeight;
            const y0 = runningY;
            runningY += h;
            return { ...seg, h, y0 };
          });

          return (
            <group key={item.id}>
              {isSelected && <SelectedBeaconRing x={x} />}
              {stacked.map((seg) => (
                <AnimatedPillar
                  key={seg.key}
                  x={x}
                  yOffset={seg.y0}
                  width={0.76}
                  depth={0.76}
                  targetHeight={seg.h}
                  color={seg.color}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectBeasiswa(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
              ))}

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.22}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.tahun}
              </Text>
            </group>
          );
        })
      ) : mode === "mutasiKeluar" ? (
        mutasiKeluarRows.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedMutasiKeluarId;
          const isHovered = item.id === hoveredId;
          const maxWorldHeight = 3.55;
          const hGanjil =
            item.ganjil > 0 ? (item.ganjil / maxMetric) * maxWorldHeight : 0;
          const hGenap =
            item.genap > 0 ? (item.genap / maxMetric) * maxWorldHeight : 0;
          const totalHeight = Math.max(0.14, hGanjil + hGenap);

          return (
            <group key={item.id}>
              {isSelected && <SelectedBeaconRing x={x} />}
              {item.ganjil > 0 && (
                <AnimatedPillar
                  x={x}
                  yOffset={0}
                  width={0.68}
                  depth={0.68}
                  targetHeight={hGanjil}
                  color={ISOMETRIC_PALETTE.indigo}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectMutasiKeluar(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
              )}
              {item.genap > 0 && (
                <AnimatedPillar
                  x={x}
                  yOffset={hGanjil}
                  width={0.68}
                  depth={0.68}
                  targetHeight={hGenap}
                  color={ISOMETRIC_PALETTE.sky}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectMutasiKeluar(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
              )}

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.21}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.shortLabel}
              </Text>
            </group>
          );
        })
      ) : mode === "mutasi" ? (
        mutasiRows.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedMutasiId;
          const isHovered = item.id === hoveredId;
          const maxWorldHeight = 3.55;
          const hMale = item.laki > 0 ? (item.laki / maxMetric) * maxWorldHeight : 0;
          const hFemale =
            item.perempuan > 0 ? (item.perempuan / maxMetric) * maxWorldHeight : 0;
          const totalHeight = Math.max(0.14, hMale + hFemale);

          return (
            <group key={item.id}>
              {isSelected && <SelectedBeaconRing x={x} />}
              {item.laki > 0 && (
                <AnimatedPillar
                  x={x}
                  yOffset={0}
                  width={0.64}
                  depth={0.64}
                  targetHeight={hMale}
                  color={ISOMETRIC_PALETTE.sky}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectMutasi(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
              )}
              {item.perempuan > 0 && (
                <AnimatedPillar
                  x={x}
                  yOffset={hMale}
                  width={0.64}
                  depth={0.64}
                  targetHeight={hFemale}
                  color={ISOMETRIC_PALETTE.coral}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectMutasi(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
              )}

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.2}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.tahunAjaran.replace("20", "").replace("/20", "/")}
              </Text>
            </group>
          );
        })
      ) : mode === "intake" ? (
        intakeYears.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedIntakeId;
          const isHovered = item.id === hoveredId;
          const maxWorldHeight = 3.55;
          const height = (item.total / maxMetric) * maxWorldHeight;
          const cycleColor = PILLAR_CYCLE[idx % PILLAR_CYCLE.length];
          const barColor = isSelected ? ISOMETRIC_PALETTE.indigo : cycleColor;

          return (
            <group key={item.id}>
              {isSelected && <SelectedBeaconRing x={x} />}
              <AnimatedPillar
                x={x}
                width={0.64}
                depth={0.64}
                targetHeight={height}
                color={barColor}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectIntake(item.id)}
                onHover={(h) => setHoveredId(h ? item.id : null)}
              />

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.2}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.shortLabel}
              </Text>
            </group>
          );
        })
      ) : (
        periods.map((item, idx) => {
          const x = startX + idx * spacing;
          const isSelected = item.id === selectedId;
          const isHovered = item.id === hoveredId;
          const maxWorldHeight = 3.55;

          if (mode === "pd") {
            const height = (item.pd.total / maxMetric) * maxWorldHeight;
            const cycleColor = PILLAR_CYCLE[idx % PILLAR_CYCLE.length];
            const barColor = isSelected ? ISOMETRIC_PALETTE.indigo : cycleColor;
            const pillarWidth = periods.length > 12 ? 0.44 : 0.6;

            return (
              <group key={item.id}>
                {isSelected && <SelectedBeaconRing x={x} />}
                <AnimatedPillar
                  x={x}
                  width={pillarWidth}
                  depth={pillarWidth}
                  targetHeight={height}
                  color={barColor}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectPeriod(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />

                <Text
                  position={[x, 0.02, 1.38]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={periods.length > 12 ? 0.14 : 0.18}
                  color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                  anchorX="center"
                  anchorY="middle"
                >
                  {item.shortLabel}
                </Text>
              </group>
            );
          }

          if (mode === "gender") {
            const hMale = (item.pd.laki / maxMetric) * maxWorldHeight;
            const hFemale = (item.pd.perempuan / maxMetric) * maxWorldHeight;
            const pairW = periods.length > 12 ? 0.24 : 0.32;
            const dx = periods.length > 12 ? 0.14 : 0.19;

            return (
              <group key={item.id}>
                <AnimatedPillar
                  x={x - dx}
                  z={0.14}
                  width={pairW}
                  depth={pairW}
                  targetHeight={hMale}
                  color={isSelected ? "#2C7CE8" : ISOMETRIC_PALETTE.sky}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectPeriod(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />
                <AnimatedPillar
                  x={x + dx}
                  z={-0.14}
                  width={pairW}
                  depth={pairW}
                  targetHeight={hFemale}
                  color={isSelected ? "#E03864" : ISOMETRIC_PALETTE.coral}
                  isSelected={isSelected}
                  isHovered={isHovered}
                  onClick={() => onSelectPeriod(item.id)}
                  onHover={(h) => setHoveredId(h ? item.id : null)}
                />

                <Text
                  position={[x, Math.max(hMale, hFemale) + 0.28, 0]}
                  fontSize={isSelected ? 0.2 : periods.length > 12 ? 0.13 : 0.17}
                  color={isSelected ? ISOMETRIC_PALETTE.ink : ISOMETRIC_PALETTE.muted}
                  anchorX="center"
                  anchorY="middle"
                >
                  {`L${item.pd.laki}·P${item.pd.perempuan}`}
                </Text>

                <Text
                  position={[x, 0.02, 1.38]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  fontSize={periods.length > 12 ? 0.14 : 0.18}
                  color={isSelected ? ISOMETRIC_PALETTE.ink : ISOMETRIC_PALETTE.muted}
                  anchorX="center"
                  anchorY="middle"
                >
                  {item.shortLabel}
                </Text>
              </group>
            );
          }

          // PTK mode
          const hGuru = (item.guru.total / maxMetric) * maxWorldHeight;
          const hTendik = (item.tendik.total / maxMetric) * maxWorldHeight;
          const ptkW = periods.length > 12 ? 0.24 : 0.32;
          const ptkDx = periods.length > 12 ? 0.14 : 0.19;

          return (
            <group key={item.id}>
              <AnimatedPillar
                x={x - ptkDx}
                z={0.14}
                width={ptkW}
                depth={ptkW}
                targetHeight={hGuru}
                color={isSelected ? ISOMETRIC_PALETTE.indigoDeep : ISOMETRIC_PALETTE.indigo}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectPeriod(item.id)}
                onHover={(h) => setHoveredId(h ? item.id : null)}
              />
              <AnimatedPillar
                x={x + ptkDx}
                z={-0.14}
                width={ptkW}
                depth={ptkW}
                targetHeight={hTendik}
                color={isSelected ? "#9E9CD3" : ISOMETRIC_PALETTE.lavender}
                isSelected={isSelected}
                isHovered={isHovered}
                onClick={() => onSelectPeriod(item.id)}
                onHover={(h) => setHoveredId(h ? item.id : null)}
              />

              <Text
                position={[x, Math.max(hGuru, hTendik) + 0.28, 0]}
                fontSize={isSelected ? 0.2 : periods.length > 12 ? 0.14 : 0.17}
                color={isSelected ? ISOMETRIC_PALETTE.indigo : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {`${item.guru.total}+${item.tendik.total}`}
              </Text>

              <Text
                position={[x, 0.02, 1.38]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={periods.length > 12 ? 0.14 : 0.18}
                color={isSelected ? ISOMETRIC_PALETTE.ink : ISOMETRIC_PALETTE.muted}
                anchorX="center"
                anchorY="middle"
              >
                {item.shortLabel}
              </Text>
            </group>
          );
        })
      )}
    </>
  );
}

export default function DapodikThreeStage(props: DapodikThreeStageProps) {
  const activePeriod =
    props.periods.find((p) => p.id === props.selectedId) ??
    props.periods[props.periods.length - 1];
  const activeIntake =
    props.intakeYears.find((y) => y.id === props.selectedIntakeId) ??
    props.intakeYears[props.intakeYears.length - 1];
  const activeMutasi =
    props.mutasiRows.find((m) => m.id === props.selectedMutasiId) ??
    props.mutasiRows[props.mutasiRows.length - 1];
  const activeMutasiKeluar =
    props.mutasiKeluarRows.find((m) => m.id === props.selectedMutasiKeluarId) ??
    props.mutasiKeluarRows[props.mutasiKeluarRows.length - 1];
  const activeBeasiswa =
    props.beasiswaYears.find((y) => y.id === props.selectedBeasiswaId) ??
    props.beasiswaYears[props.beasiswaYears.length - 1];
  const activeBtq =
    props.btqCohorts.find((c) => c.id === props.selectedBtqId) ??
    props.btqCohorts[props.btqCohorts.length - 1];
  const activeUn =
    props.unCohorts.find((c) => c.id === props.selectedUnId) ??
    props.unCohorts[props.unCohorts.length - 1];
  const activeClass =
    props.classRows.find((c) => c.kelas === props.selectedClassId) ??
    props.classRows[0];

  const visualAnalysis = useMemo(() => {
    const m = props.mode;
    if (m === "pd" && props.periods.length >= 2) {
      const base = props.periods[0];
      const latest = props.periods[props.periods.length - 1];
      const prev = props.periods[props.periods.length - 2];
      const peak = Math.max(...props.periods.map((p) => p.pd.total));
      const vsBasePct = ((latest.pd.total - base.pd.total) / Math.max(1, base.pd.total)) * 100;
      const stepDelta = latest.pd.total - prev.pd.total;
      return {
        regime: stepDelta > 0 ? "FASE NAIK ↗" : stepDelta < 0 ? "FASE KOREKSI ↘" : "STABIL →",
        tone: stepDelta > 0 ? "up" : "down",
        vsBase: `${vsBasePct >= 0 ? "+" : ""}${vsBasePct.toFixed(1)}% vs Base ${base.pd.total}`,
        latestStep: `${stepDelta >= 0 ? "+" : ""}${stepDelta} vs ${prev.shortLabel}`,
        ratioPeak: latest.pd.total / Math.max(1, peak),
        peakLabel: `Puncak ${peak}`,
      };
    }
    if (m === "intake" && props.intakeYears.length >= 2) {
      const base = props.intakeYears[0];
      const latest = props.intakeYears[props.intakeYears.length - 1];
      const prev = props.intakeYears[props.intakeYears.length - 2];
      const peak = Math.max(...props.intakeYears.map((y) => y.total));
      const vsBase = latest.total - base.total;
      const stepDelta = latest.total - prev.total;
      return {
        regime: stepDelta >= 0 && vsBase > 0 ? "FASE NAIK ↗" : "FASE MENURUN ↘",
        tone: stepDelta >= 0 && vsBase > 0 ? "up" : "down",
        vsBase: `${vsBase >= 0 ? "+" : ""}${vsBase} vs Base ${base.total}`,
        latestStep: `${latest.yoyPct ?? 0}% YoY vs ${prev.shortLabel}`,
        ratioPeak: latest.total / Math.max(1, peak),
        peakLabel: `Puncak ${peak}`,
      };
    }
    if (m === "mutasiKeluar" && props.mutasiKeluarRows.length >= 2) {
      const base = props.mutasiKeluarRows[0];
      const latest = props.mutasiKeluarRows[props.mutasiKeluarRows.length - 1];
      const peak = Math.max(...props.mutasiKeluarRows.map((r) => r.total));
      const vsBasePct = ((latest.total - base.total) / Math.max(1, base.total)) * 100;
      return {
        regime: latest.total <= base.total ? "MEMBAIK (TURUN) ↘" : "WASPADA NAIK ↗",
        tone: latest.total <= base.total ? "good" : "down",
        vsBase: `${vsBasePct.toFixed(1)}% vs Base ${base.total}`,
        latestStep: `Turun dari puncak ${peak} (23/24)`,
        ratioPeak: latest.total / Math.max(1, peak),
        peakLabel: `Puncak ${peak}`,
      };
    }
    if (m === "mutasi" && props.mutasiRows.length >= 2) {
      const base = props.mutasiRows[0];
      const latest = props.mutasiRows[props.mutasiRows.length - 1];
      const peak = Math.max(...props.mutasiRows.map((r) => r.total));
      return {
        regime: latest.total <= base.total ? "TERKENDALI ↘" : "MENINGKAT ↗",
        tone: latest.total <= base.total ? "good" : "down",
        vsBase: `${latest.total} vs Base ${base.total}`,
        latestStep: `Sem. 1 berjalan (${latest.tahunAjaran})`,
        ratioPeak: latest.total / Math.max(1, peak),
        peakLabel: `Puncak ${peak}`,
      };
    }
    if (m === "beasiswa" && props.beasiswaYears.length >= 2) {
      const base = props.beasiswaYears[0];
      const latest = props.beasiswaYears[props.beasiswaYears.length - 1];
      return {
        regime: "FASE EKSPANSI ↗",
        tone: "up",
        vsBase: `+${latest.total - base.total} vs Base ${base.total}`,
        latestStep: `+${latest.yoyPct ?? 0}% YoY di ${latest.tahun}`,
        ratioPeak: 1,
        peakLabel: `Puncak ${latest.total}`,
      };
    }
    if (m === "un" && props.unCohorts.length >= 2) {
      const base = props.unCohorts[0];
      const latest = props.unCohorts[props.unCohorts.length - 1];
      const peak = Math.max(...props.unCohorts.map((u) => u.rataRata));
      const diffBase = latest.rataRata - base.rataRata;
      return {
        regime: (latest.yoyDelta ?? 0) >= 0 ? "FASE NAIK ↗" : "FASE MENURUN ↘",
        tone: (latest.yoyDelta ?? 0) >= 0 ? "up" : "down",
        vsBase: `${diffBase >= 0 ? "+" : ""}${diffBase.toFixed(1)} vs Base ${base.rataRata.toFixed(1)}`,
        latestStep: `${(latest.yoyDelta ?? 0) >= 0 ? "+" : ""}${(latest.yoyDelta ?? 0).toFixed(2)} YoY`,
        ratioPeak: latest.rataRata / Math.max(1, peak),
        peakLabel: `Puncak ${peak.toFixed(1)}`,
      };
    }
    if (m === "btq") {
      const graded = props.btqCohorts.filter((c) => c.hasGrades && c.rataRataUmum);
      if (graded.length >= 2) {
        const base = graded[0];
        const latest = graded[graded.length - 1];
        const d = (latest.rataRataUmum ?? 0) - (base.rataRataUmum ?? 0);
        return {
          regime: "FASE NAIK ↗",
          tone: "up",
          vsBase: `+${d.toFixed(1)} vs Base ${base.angkatan} (${base.rataRataUmum?.toFixed(1)})`,
          latestStep: `Mumtaz ${latest.predikatDistribusi?.mumtazPct}%`,
          ratioPeak: 1,
          peakLabel: `Puncak ${latest.rataRataUmum?.toFixed(1)}`,
        };
      }
    }
    if (m === "ptk" && props.periods.length >= 1) {
      const latest = props.periods[props.periods.length - 1];
      return {
        regime: "FASE STABIL IDEAL →",
        tone: "good",
        vsBase: `0% (Konstan ${latest.ptk.total} PTK)`,
        latestStep: `Rasio 1:${latest.rasioPdPerGuru.toFixed(1)}`,
        ratioPeak: 1,
        peakLabel: "Target Ideal",
      };
    }
    if (m === "kelas" && props.classRows.length > 0) {
      const avg = props.classRows.reduce((s, r) => s + r.total, 0) / props.classRows.length;
      return {
        regime: activeClass && activeClass.total >= avg ? "DI ATAS RATA-RATA ↗" : "DI BAWAH RATA-RATA ↘",
        tone: activeClass && activeClass.total >= avg ? "good" : "down",
        vsBase: `${activeClass?.total ?? 0} vs Rata ${avg.toFixed(1)}`,
        latestStep: `6 Rombel aktif`,
        ratioPeak: (activeClass?.total ?? 0) / Math.max(...props.classRows.map((c) => c.total), 1),
        peakLabel: `Max ${Math.max(...props.classRows.map((c) => c.total))}`,
      };
    }
    if (m === "solusi") {
      const mod = TACTICAL_MODULES.find((t) => t.id === props.selectedSolusiId) ?? TACTICAL_MODULES[0];
      return {
        regime: `${mod.statusTag.toUpperCase()} ↗`,
        tone: mod.accentColor === "#10B981" ? "good" : "up",
        vsBase: `${mod.code} · ${mod.title}`,
        latestStep: `Target: ${mod.targetKpi}`,
        ratioPeak: mod.worldHeight / 3.6,
        peakLabel: `10 Modul Solusi`,
      };
    }
    if (m === "sintesis" && props.periods.length > 0) {
      const base = props.periods[0];
      const latest = props.periods[props.periods.length - 1];
      return {
        regime: "PEMULIHAN RETENSI ↗",
        tone: "up",
        vsBase: `PD ${latest.pd.total} vs Base ${base.pd.total}`,
        latestStep: `BTQ 90.1 · PTK 1:${latest.rasioPdPerGuru.toFixed(1)}`,
        ratioPeak: latest.pd.total / Math.max(...props.periods.map((p) => p.pd.total), 1),
        peakLabel: "Skor Terpadu",
      };
    }
    return null;
  }, [props, activeClass]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200/75 bg-white ${
        props.heightClass ?? "h-[385px]"
      }`}
    >
      {/* Borderless radial-faded dashed grid strictly behind the 3D diagram area */}
      <div
        className="bg-diagram-grid-faded pointer-events-none absolute inset-0"
        aria-hidden="true"
      />
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_POSITIONS[props.preset], fov: 38 }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping }}
        className="relative z-10"
      >
        <SceneContent {...props} />
      </Canvas>

      {/* Visual Trajectory & Base Comparison Analyzer Badge */}
      {visualAnalysis && (
        <div className="pointer-events-none absolute top-3 right-3 max-w-[240px] rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-xs backdrop-blur">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#64748B]">
              Analisa Visual
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold ${
                visualAnalysis.tone === "down"
                  ? "bg-[#FFF1F4] text-[#E11D48]"
                  : visualAnalysis.tone === "good"
                    ? "bg-[#ECFDF5] text-[#059669]"
                    : "bg-[#EFF6FF] text-[#1D4ED8]"
              }`}
            >
              {visualAnalysis.regime}
            </span>
          </div>
          <p className="mt-1 font-mono text-[10.5px] font-semibold text-[#18182F] tabular-nums">
            {visualAnalysis.vsBase}
          </p>
          <p className="text-[10px] text-[#525470]">{visualAnalysis.latestStep}</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(8, visualAnalysis.ratioPeak * 100))}%`,
                  backgroundColor:
                    visualAnalysis.tone === "down"
                      ? "#E11D48"
                      : visualAnalysis.tone === "good"
                        ? "#059669"
                        : "#2563EB",
                }}
              />
            </div>
            <span className="font-mono text-[9px] text-[#64748B]">
              {visualAnalysis.peakLabel}
            </span>
          </div>
        </div>
      )}

      {/* Pure React top-left HUD badge */}
      <div className="pointer-events-none absolute top-3 left-3 rounded-xl border border-slate-200/90 bg-white/95 px-3 py-2 shadow-xs backdrop-blur">
        {props.mode === "solusi" ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              Roadmap 10 Modul Solusi Taktis &amp; Harapan Evaluasi
            </div>
            <div className="text-[11px] text-[#525470]">
              Klik pilar modul 01–10 untuk membaca solusi &amp; target KPI
            </div>
          </div>
        ) : props.mode === "sintesis" ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              Sintesis Ilmiah 7 Sumber · Variabel X₁–X₄ → Y₁–Y₂
            </div>
            <div className="text-[11px] text-[#525470]">
              Klik pilar variabel untuk inspeksi evaluasi &amp; proyeksi strategis
            </div>
          </div>
        ) : props.mode === "un" && activeUn ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              Rata-rata {activeUn.rataRata.toFixed(2)} · {activeUn.jumlahPeserta} Siswa
            </div>
            <div className="text-[11px] text-[#525470]">
              TP {activeUn.tahunAjaran} · {activeUn.jumlahMapel} Mapel
              {activeUn.yoyDelta !== null
                ? ` · ${activeUn.yoyDelta >= 0 ? "+" : ""}${activeUn.yoyDelta.toFixed(2)} YoY`
                : ""}
            </div>
          </div>
        ) : props.mode === "kelas" && activeClass ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeClass.kelas} · {activeClass.total} Siswa ({activeClass.sharePct}%)
            </div>
            <div className="text-[11px] text-[#525470]">
              Laki-laki {activeClass.laki} · Perempuan {activeClass.perempuan} (TP 2024/2025)
            </div>
          </div>
        ) : props.mode === "btq" && activeBtq ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeBtq.angkatan} ({activeBtq.tahun}) · {activeBtq.jumlahLulusan} Lulusan
            </div>
            <div className="text-[11px] text-[#525470]">
              {activeBtq.rataRataUmum !== null
                ? `Rata-rata Muatan Lokal ${activeBtq.rataRataUmum.toFixed(1)}`
                : "Sertifikat Kelulusan BTQ"}
            </div>
          </div>
        ) : props.mode === "beasiswa" && activeBeasiswa ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeBeasiswa.total} Penerima · {activeBeasiswa.sharePct}% dari 77
            </div>
            <div className="text-[11px] text-[#525470]">
              Tahun {activeBeasiswa.tahun}
              {activeBeasiswa.yoyPct !== null
                ? ` · ${activeBeasiswa.yoyPct >= 0 ? "+" : ""}${activeBeasiswa.yoyPct}% YoY`
                : ""}
            </div>
          </div>
        ) : props.mode === "mutasiKeluar" && activeMutasiKeluar ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeMutasiKeluar.total} Keluar · Ganjil {activeMutasiKeluar.ganjil} · Genap{" "}
              {activeMutasiKeluar.genap}
            </div>
            <div className="text-[11px] text-[#525470]">
              TP {activeMutasiKeluar.tahunAjaran} (L {activeMutasiKeluar.laki} · P{" "}
              {activeMutasiKeluar.perempuan})
            </div>
          </div>
        ) : props.mode === "mutasi" && activeMutasi ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeMutasi.total} Mutasi · L {activeMutasi.laki} · P{" "}
              {activeMutasi.perempuan}
            </div>
            <div className="text-[11px] text-[#525470]">
              TP {activeMutasi.tahunAjaran}
            </div>
          </div>
        ) : props.mode === "intake" && activeIntake ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {activeIntake.total} Masuk · {activeIntake.shareOf10YearPct}% dari 10 thn
            </div>
            <div className="text-[11px] text-[#525470]">
              TP {activeIntake.tahunAjaran}
              {activeIntake.yoyPct !== null
                ? ` · ${activeIntake.yoyPct >= 0 ? "+" : ""}${activeIntake.yoyPct}% YoY`
                : ""}
            </div>
          </div>
        ) : activePeriod ? (
          <div>
            <div className="font-mono text-xs font-semibold text-[#5B3DF5] tabular-nums">
              {props.mode === "pd" && `${activePeriod.pd.total} Peserta Didik`}
              {props.mode === "donut" &&
                `Total ${activePeriod.pd.total + activePeriod.ptk.total} Civitas`}
              {props.mode === "gender" &&
                `L ${activePeriod.pd.laki} · P ${activePeriod.pd.perempuan}`}
              {props.mode === "ptk" &&
                `Guru ${activePeriod.guru.total} · Tendik ${activePeriod.tendik.total}`}
            </div>
            <div className="text-[11px] text-[#525470]">{activePeriod.period}</div>
          </div>
        ) : null}
      </div>

      {props.mode === "sintesis" && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Input PPDB &amp; Populasi (X₁, Y₁)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
            Risiko Mutasi Keluar (X₂)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Keunggulan PTK &amp; Mutu BTQ (X₃, Y₂)
          </span>
        </div>
      )}

      {props.mode === "mutasiKeluar" && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Semester Ganjil
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Semester Genap
          </span>
        </div>
      )}

      {(props.mode === "kelas" || props.mode === "mutasi") && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Laki-laki
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
            Perempuan
          </span>
        </div>
      )}

      {props.mode === "btq" && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Angkatan 3 (2023)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            Angkatan 4 (2024)
          </span>
        </div>
      )}

      {props.mode === "beasiswa" && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#5B3DF5]" />
            PIP
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#4796F8]" />
            Tahfidz
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F44E77]" />
            BAZNAS
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#BDBCE4]" />
            SPM
          </span>
        </div>
      )}

      {props.mode === "donut" && activePeriod && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-2 text-[11px] shadow-xs backdrop-blur">
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5B3DF5]" />
            PD Perempuan:{" "}
            <strong className="font-mono tabular-nums">{activePeriod.pd.perempuan}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4796F8]" />
            PD Laki-laki:{" "}
            <strong className="font-mono tabular-nums">{activePeriod.pd.laki}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F44E77]" />
            Guru: <strong className="font-mono tabular-nums">{activePeriod.guru.total}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#18182F]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#BDBCE4]" />
            Tendik: <strong className="font-mono tabular-nums">{activePeriod.tendik.total}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
