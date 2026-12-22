"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Layers,
  Maximize2,
  Minimize2,
  Printer,
  RotateCw,
} from "lucide-react";
import EngineeringPieMenu, {
  EngineeringPieIcon,
  type PieSlideItem,
} from "@/components/EngineeringPieMenu";
import {
  beasiswaData,
  btqData,
  dapodikData,
  getBeasiswaSummary,
  getBtqSummary,
  getDapodikSummary,
  getKeadaanSiswaSummary,
  getSiswaMasukSummary,
  getUnSummary,
  keadaanSiswaData,
  siswaMasukData,
  unData,
  UPCOMING_MODULES,
  type BeasiswaYear,
  type BtqCohort,
  type ClassBreakdownRow,
  type DapodikPeriod,
  type MutasiYearRow,
  type SiswaMasukYear,
  type UnCohort,
} from "@/lib/evaluasi";
import type {
  CameraPreset,
  ThreeMetricMode,
} from "@/components/DapodikThreeStage";
import {
  BeasiswaStackedChart,
  BtqSubjectComparisonChart,
  ClassDistributionChart,
  GenderCompositionChart,
  IntakeGrowthChart,
  IntakePercentageSplitChart,
  MutasiYearlyChart,
  StaffingRatioChart,
  StudentTrendChart,
  UnCohortTrendChart,
} from "@/components/EvaluationCharts";

const DapodikThreeStage = dynamic(
  () => import("@/components/DapodikThreeStage"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[385px] w-full items-center justify-center rounded-xl border border-slate-200/80 bg-white">
        <div className="text-center">
          <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-[#BDBCE4] border-t-[#5B3DF5]" />
          <p className="font-mono text-[11px] text-[#525470]">
            MEMUAT STAGE 3D...
          </p>
        </div>
      </div>
    ),
  }
);

const SLIDES = [
  { id: "overview", code: "01", shortLabel: "Ringkasan", title: "Ringkasan Eksekutif" },
  { id: "intake-mutasi", code: "02", shortLabel: "Masuk & Mutasi", title: "Siswa Masuk & Mutasi (2015–2025)" },
  { id: "kelas-dapodik", code: "03", shortLabel: "Kelas & Dapodik", title: "Sebaran Kelas 1–6 & Dapodik PD" },
  { id: "graduation", code: "04", shortLabel: "UN & BTQ", title: "Kelulusan UN Kelas VI & BTQ" },
  { id: "beasiswa", code: "05", shortLabel: "Beasiswa", title: "Program Beasiswa (2018–2024)" },
  { id: "ptk", code: "06", shortLabel: "PTK & Roadmap", title: "Kepegawaian (PTK) & Roadmap" },
] as const;

type SlideId = (typeof SLIDES)[number]["id"];
type VisualMode = "3d" | "2d";
type IntakeMutasiSubTab = "intake" | "mutasi";
type KelasDapodikSubTab = "kelas" | "dapodik";
type GradSubTab = "un" | "btq";
type PanelViewMode = "chart" | "table";

interface TelemetryItem {
  label: string;
  value: string | number;
  delta?: string;
  deltaColor?: string;
  sub: string;
  accent: string;
}

/** Flat architectural specification band displaying key slide telemetry. */
function MetricStrip({
  items,
  cols = 4,
}: {
  items: TelemetryItem[];
  cols?: 3 | 4;
}) {
  return (
    <div
      className={`grid grid-cols-2 divide-y divide-slate-200/80 border-y border-slate-200/80 bg-[#F7F8FC]/45 sm:divide-x sm:divide-y-0 ${
        cols === 3 ? "sm:grid-cols-3" : "lg:grid-cols-4"
      }`}
    >
      {items.map((item) => (
        <div key={item.label} className="px-4 py-2.5 first:pl-2 last:pr-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-0.5 rounded-full"
              style={{ backgroundColor: item.accent }}
            />
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#8386A3]">
              {item.label}
            </span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tracking-tight text-[#18182F] tabular-nums">
              {item.value}
            </span>
            {item.delta && (
              <span
                className="font-mono text-[11px] font-medium tabular-nums"
                style={{ color: item.deltaColor ?? "#5B3DF5" }}
              >
                {item.delta}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#525470]">{item.sub}</p>
        </div>
      ))}
    </div>
  );
}

/** Executive takeaway strip rendered at the bottom of every slide. */
function SlideConclusion({
  code,
  text,
}: {
  code: string;
  text: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#5B3DF5]/20 bg-[#F4F2FF]/65 px-4 py-2.5">
      <span className="mt-0.5 inline-flex shrink-0 items-center rounded bg-[#5B3DF5] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white">
        KESIMPULAN {code}
      </span>
      <p className="text-xs leading-relaxed text-[#18182F]">{text}</p>
    </div>
  );
}

export default function PresentationDeck() {
  const periods = dapodikData.periods;
  const intakeYears = siswaMasukData.years;
  const mutasiYears = keadaanSiswaData.mutasiYears;
  const beasiswaYears = beasiswaData.years;
  const btqCohorts = btqData.cohorts;
  const unCohorts = unData.cohorts;
  const classRows = keadaanSiswaData.latestByClass;

  const summary = useMemo(() => getDapodikSummary(periods), [periods]);
  const intakeSummary = useMemo(
    () => getSiswaMasukSummary(intakeYears),
    [intakeYears]
  );
  const beasiswaSummary = useMemo(
    () => getBeasiswaSummary(beasiswaYears),
    [beasiswaYears]
  );
  const btqSummary = useMemo(() => getBtqSummary(btqCohorts), [btqCohorts]);
  const unSummary = useMemo(() => getUnSummary(unCohorts), [unCohorts]);
  const keadaanSummary = useMemo(
    () => getKeadaanSiswaSummary(keadaanSiswaData),
    []
  );

  const [activeSlide, setActiveSlide] = useState<SlideId>("overview");
  const [visualMode, setVisualMode] = useState<VisualMode>("3d");

  const [intakeMutasiTab, setIntakeMutasiTab] =
    useState<IntakeMutasiSubTab>("intake");
  const [kelasDapodikTab, setKelasDapodikTab] =
    useState<KelasDapodikSubTab>("kelas");
  const [gradTab, setGradTab] = useState<GradSubTab>("un");

  const [dapodikThreeSubMode, setDapodikThreeSubMode] = useState<"pd" | "gender">(
    "pd"
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("isometric");
  const [autoRotate3D, setAutoRotate3D] = useState<boolean>(true);

  const [intakeView, setIntakeView] = useState<PanelViewMode>("chart");
  const [beasiswaView, setBeasiswaView] = useState<PanelViewMode>("chart");
  const [dapodikView, setDapodikView] = useState<PanelViewMode>("chart");
  const [semesterFilter, setSemesterFilter] = useState<"all" | "s1" | "s2">(
    "all"
  );

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    summary.latest.id
  );
  const [selectedIntakeId, setSelectedIntakeId] = useState<string>(
    intakeSummary.latest.id
  );
  const [selectedMutasiId, setSelectedMutasiId] = useState<string>(
    mutasiYears[mutasiYears.length - 1].id
  );
  const [selectedBeasiswaId, setSelectedBeasiswaId] = useState<string>(
    beasiswaSummary.latest.id
  );
  const [selectedBtqId, setSelectedBtqId] = useState<string>(
    btqSummary.latest.id
  );
  const [selectedUnId, setSelectedUnId] = useState<string>(unSummary.latest.id);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    classRows[0]?.kelas ?? "Kelas 1"
  );

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pieOpen, setPieOpen] = useState<boolean>(false);
  const [pieAnchor, setPieAnchor] = useState<{ x: number; y: number } | null>(
    null
  );

  const activeSlideIndex = SLIDES.findIndex((s) => s.id === activeSlide);

  const pieSlides: PieSlideItem[] = useMemo(
    () => [
      { ...SLIDES[0], metric: `${summary.latest.pd.total} PD` },
      {
        ...SLIDES[1],
        metric: `${intakeSummary.totalMasuk} / ${keadaanSummary.totalMutasi}`,
      },
      { ...SLIDES[2], metric: `6 Kls · 11 Sem` },
      {
        ...SLIDES[3],
        metric: `${unSummary.totalPeserta} · ${btqSummary.totalLulusan}`,
      },
      { ...SLIDES[4], metric: `${beasiswaSummary.totalPenerima} Anak` },
      { ...SLIDES[5], metric: `${summary.latest.ptk.total} PTK` },
    ],
    [
      summary.latest.pd.total,
      summary.latest.ptk.total,
      intakeSummary.totalMasuk,
      keadaanSummary.totalMutasi,
      unSummary.totalPeserta,
      btqSummary.totalLulusan,
      beasiswaSummary.totalPenerima,
    ]
  );

  const selectedPeriod: DapodikPeriod = useMemo(
    () => periods.find((p) => p.id === selectedPeriodId) ?? summary.latest,
    [periods, selectedPeriodId, summary.latest]
  );
  const selectedIntake: SiswaMasukYear = useMemo(
    () =>
      intakeYears.find((y) => y.id === selectedIntakeId) ?? intakeSummary.latest,
    [intakeYears, selectedIntakeId, intakeSummary.latest]
  );
  const selectedMutasi: MutasiYearRow = useMemo(
    () =>
      mutasiYears.find((m) => m.id === selectedMutasiId) ??
      mutasiYears[mutasiYears.length - 1],
    [mutasiYears, selectedMutasiId]
  );
  const selectedBeasiswa: BeasiswaYear = useMemo(
    () =>
      beasiswaYears.find((y) => y.id === selectedBeasiswaId) ??
      beasiswaSummary.latest,
    [beasiswaYears, selectedBeasiswaId, beasiswaSummary.latest]
  );
  const selectedBtq: BtqCohort = useMemo(
    () => btqCohorts.find((c) => c.id === selectedBtqId) ?? btqSummary.latest,
    [btqCohorts, selectedBtqId, btqSummary.latest]
  );
  const selectedUn: UnCohort = useMemo(
    () => unCohorts.find((c) => c.id === selectedUnId) ?? unSummary.latest,
    [unCohorts, selectedUnId, unSummary.latest]
  );
  const selectedClass: ClassBreakdownRow = useMemo(
    () => classRows.find((c) => c.kelas === selectedClassId) ?? classRows[0],
    [classRows, selectedClassId]
  );

  const selectedIndex = periods.findIndex((p) => p.id === selectedPeriod.id);
  const prevSelectedPeriod =
    selectedIndex > 0 ? periods[selectedIndex - 1] : null;
  const pdDeltaFromPrev = prevSelectedPeriod
    ? selectedPeriod.pd.total - prevSelectedPeriod.pd.total
    : 0;

  const filteredTablePeriods = useMemo(() => {
    if (semesterFilter === "s1") {
      return periods.filter((p) => p.semester.includes("1"));
    }
    if (semesterFilter === "s2") {
      return periods.filter((p) => p.semester.includes("2"));
    }
    return periods;
  }, [periods, semesterFilter]);

  const goToSlide = useCallback((direction: -1 | 1) => {
    setActiveSlide((current) => {
      const idx = SLIDES.findIndex((s) => s.id === current);
      const nextIdx = Math.max(0, Math.min(SLIDES.length - 1, idx + direction));
      return SLIDES[nextIdx].id;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "Escape") {
        setPieOpen(false);
        return;
      }
      if (e.key.toLowerCase() === "m" || e.code === "Space") {
        e.preventDefault();
        setPieAnchor(null);
        setPieOpen((v) => !v);
        return;
      }
      if (e.key.toLowerCase() === "v") {
        setVisualMode((m) => (m === "3d" ? "2d" : "3d"));
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= SLIDES.length) {
        setActiveSlide(SLIDES[num - 1].id);
        setPieOpen(false);
        return;
      }
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        goToSlide(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        goToSlide(-1);
      } else if (e.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [goToSlide, toggleFullscreen]);

  const malePercent = Math.round(
    (selectedPeriod.pd.laki / Math.max(1, selectedPeriod.pd.total)) * 100
  );
  const femalePercent = 100 - malePercent;

  const renderThreeViewport = (
    mode: ThreeMetricMode,
    selectorStrip: React.ReactNode,
    inspector: React.ReactNode,
    extraControls?: React.ReactNode
  ) => (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-2.5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {extraControls}
          </div>
          <div className="flex items-center gap-1">
            {(
              [
                { id: "isometric", label: "Isometrik" },
                { id: "front", label: "Depan" },
                { id: "top", label: "Atas" },
              ] as const
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCameraPreset(cam.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  cameraPreset === cam.id
                    ? "bg-[#18182F] text-white"
                    : "border border-slate-200 bg-white text-[#525470] hover:bg-[#F7F8FC]"
                }`}
              >
                {cam.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAutoRotate3D((v) => !v)}
              title="Putar Otomatis 3D"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                autoRotate3D
                  ? "border-[#5B3DF5]/30 bg-[#F4F2FF] text-[#5B3DF5]"
                  : "border-slate-200 bg-white text-[#525470]"
              }`}
            >
              <RotateCw className="h-3 w-3" strokeWidth={1.8} />
              Orbit
            </button>
          </div>
        </div>

        <DapodikThreeStage
          periods={periods}
          intakeYears={intakeYears}
          mutasiRows={mutasiYears}
          beasiswaYears={beasiswaYears}
          btqCohorts={btqCohorts}
          unCohorts={unCohorts}
          classRows={classRows}
          selectedId={selectedPeriod.id}
          selectedIntakeId={selectedIntake.id}
          selectedMutasiId={selectedMutasi.id}
          selectedBeasiswaId={selectedBeasiswa.id}
          selectedBtqId={selectedBtq.id}
          selectedUnId={selectedUn.id}
          selectedClassId={selectedClass.kelas}
          onSelectPeriod={setSelectedPeriodId}
          onSelectIntake={setSelectedIntakeId}
          onSelectMutasi={setSelectedMutasiId}
          onSelectBeasiswa={setSelectedBeasiswaId}
          onSelectBtq={setSelectedBtqId}
          onSelectUn={setSelectedUnId}
          onSelectClass={setSelectedClassId}
          mode={mode}
          preset={cameraPreset}
          autoRotate={autoRotate3D}
          heightClass="h-[305px]"
        />

        {selectorStrip}
      </div>

      <aside className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-4">
        {inspector}
      </aside>
    </div>
  );

  const periodChipStrip = (
    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
      <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
        Periode:
      </span>
      {periods.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setSelectedPeriodId(item.id)}
          className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
            item.id === selectedPeriod.id
              ? "bg-[#5B3DF5] font-medium text-white"
              : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
          }`}
        >
          {item.shortLabel}
        </button>
      ))}
    </div>
  );

  const dapodikInspector = (
    <>
      <div className="space-y-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
            Telemetri Dapodik
          </p>
          <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
            {selectedPeriod.period}
          </h3>
          <p className="mt-0.5 text-xs text-[#8386A3]">
            {prevSelectedPeriod
              ? `${pdDeltaFromPrev >= 0 ? "+" : ""}${pdDeltaFromPrev} PD vs ${prevSelectedPeriod.shortLabel}`
              : "Periode awal pencatatan"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[#525470]">Peserta Didik</span>
            <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
              {selectedPeriod.pd.total}
            </span>
          </div>
          <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
            <div className="h-full bg-[#4796F8]" style={{ width: `${malePercent}%` }} />
            <div className="h-full bg-[#F44E77]" style={{ width: `${femalePercent}%` }} />
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[#2873D9]">
              L {selectedPeriod.pd.laki} ({malePercent}%)
            </span>
            <span className="text-[#D93660]">
              P {selectedPeriod.pd.perempuan} ({femalePercent}%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <p className="text-[10.5px] text-[#8386A3]">Guru</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#5B3DF5] tabular-nums">
              {selectedPeriod.guru.total}
            </p>
            <p className="font-mono text-[10.5px] text-[#525470]">
              L {selectedPeriod.guru.laki} · P {selectedPeriod.guru.perempuan}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
            <p className="text-[10.5px] text-[#8386A3]">Tendik</p>
            <p className="mt-0.5 font-mono text-lg font-semibold text-[#18182F] tabular-nums">
              {selectedPeriod.tendik.total}
            </p>
            <p className="font-mono text-[10.5px] text-[#525470]">
              L {selectedPeriod.tendik.laki} · P {selectedPeriod.tendik.perempuan}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs">
          <span className="text-[#525470]">Total PTK · Rasio PD:Guru</span>
          <span className="font-mono font-semibold text-[#18182F] tabular-nums">
            {selectedPeriod.ptk.total} · 1:{selectedPeriod.rasioPdPerGuru.toFixed(1)}
          </span>
        </div>
      </div>
      <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
        Sumber: {dapodikData.sourceFile}
      </p>
    </>
  );

  return (
    <div
      onContextMenu={(e) => {
        if ((e.target as HTMLElement)?.tagName === "CANVAS") return;
        e.preventDefault();
        setPieAnchor({ x: e.clientX, y: e.clientY });
        setPieOpen(true);
      }}
      className="mx-auto flex min-h-dvh max-w-[1400px] flex-col px-4 pt-3 pb-20 sm:px-6"
    >
      {/* Top Architectural Masthead with Global 3D / 2D Mode Switch */}
      <header className="no-print mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1 py-0.5 lg:flex-nowrap">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 shrink-0 items-center rounded-md bg-[#5B3DF5] px-2 font-mono text-[11px] font-semibold text-white">
            {SLIDES[activeSlideIndex].code}
          </span>
          <span className="truncate text-xs font-semibold tracking-tight text-[#18182F] sm:text-sm">
            {SLIDES[activeSlideIndex].title}
          </span>
          <span className="hidden text-xs text-slate-300 lg:inline">/</span>
          <span className="hidden truncate font-mono text-[10.5px] uppercase tracking-wider text-[#8386A3] xl:inline">
            {dapodikData.unit}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Pure 3D vs Pure 2D Mode Toggle */}
          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F7F8FC] p-0.5"
            role="group"
            aria-label="Mode Visualisasi Slide"
          >
            <button
              type="button"
              onClick={() => setVisualMode("3d")}
              title="Semua Slide Mode 3D (Tombol V)"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                visualMode === "3d"
                  ? "bg-[#5B3DF5] text-white shadow-xs"
                  : "text-[#525470] hover:text-[#18182F]"
              }`}
            >
              <Box className="h-3 w-3" strokeWidth={1.8} />
              Mode 3D
            </button>
            <button
              type="button"
              onClick={() => setVisualMode("2d")}
              title="Semua Slide Mode 2D (Tombol V)"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
                visualMode === "2d"
                  ? "bg-[#18182F] text-white shadow-xs"
                  : "text-[#525470] hover:text-[#18182F]"
              }`}
            >
              <Layers className="h-3 w-3" strokeWidth={1.8} />
              Mode 2D
            </button>
          </div>

          <div className="hidden items-center gap-1 sm:flex" aria-label="Progress Slide">
            {SLIDES.map((s) => {
              const active = s.id === activeSlide;
              return (
                <button
                  key={s.id}
                  type="button"
                  title={`${s.code} ${s.shortLabel}`}
                  onClick={() => setActiveSlide(s.id)}
                  className={`h-1.5 rounded-full transition-all ${
                    active
                      ? "w-6 bg-[#5B3DF5]"
                      : "w-2.5 bg-[#BDBCE4]/60 hover:bg-[#5B3DF5]/50"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#525470] transition-colors hover:bg-[#F7F8FC]"
            title="Cetak / PDF"
          >
            <Printer className="h-3.5 w-3.5 shrink-0 text-[#8386A3]" strokeWidth={1.6} />
            PDF
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#18182F] px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-[#29294D]"
            title="Layar Penuh (F)"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? "Keluar" : "Layar Penuh"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Slide Canvas Board */}
      <main className="flex flex-1 flex-col rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-[0_8px_32px_rgba(24,24,47,0.04)] sm:p-5">
        <AnimatePresence mode="wait">
          {/* SLIDE 01: RINGKASAN EKSEKUTIF */}
          {activeSlide === "overview" && (
            <motion.section
              key={`overview-${visualMode}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3DF5]">
                    {dapodikData.foundation}
                  </p>
                  <h1 className="text-xl font-semibold tracking-tight text-[#18182F] sm:text-2xl">
                    Evaluasi Peserta Didik, Kelulusan, Beasiswa &amp; PTK
                  </h1>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#5B3DF5]/20 bg-[#F4F2FF] px-3 py-1 font-mono text-[11px] font-medium text-[#5B3DF5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5B3DF5]" />
                  {visualMode === "3d" ? "3D HOLOGRAPHIC OVERVIEW" : "6 SUMBER TERAUDIT"}
                </span>
              </div>

              <MetricStrip
                items={[
                  {
                    label: "Peserta Didik Aktif",
                    value: summary.latest.pd.total,
                    delta: `${summary.deltaLatestPd >= 0 ? "+" : ""}${summary.deltaLatestPd} vs ${summary.previous.shortLabel}`,
                    deltaColor: "#D93660",
                    sub: `${summary.latest.period} · ${keadaanSummary.largestClass.kelas} (${keadaanSummary.largestClass.total})`,
                    accent: "#5B3DF5",
                  },
                  {
                    label: "Siswa Masuk (10 Thn)",
                    value: intakeSummary.totalMasuk,
                    delta: `Mutasi ${keadaanSummary.totalMutasi}`,
                    deltaColor: "#2873D9",
                    sub: `24/25: ${intakeSummary.latest.total} · Puncak ${intakeSummary.peakYear.total} (${intakeSummary.peakYear.shortLabel})`,
                    accent: "#4796F8",
                  },
                  {
                    label: "Kelulusan UN & BTQ",
                    value: unSummary.totalPeserta,
                    delta: `UN ${unSummary.latest.rataRata.toFixed(1)} · BTQ ${btqSummary.totalLulusan}`,
                    deltaColor: "#D93660",
                    sub: `Avg BTQ A4: ${btqSummary.latest.rataRataUmum?.toFixed(1)}`,
                    accent: "#F44E77",
                  },
                  {
                    label: "Beasiswa & PTK",
                    value: beasiswaSummary.totalPenerima,
                    delta: `${summary.latest.ptk.total} PTK (1:${summary.latest.rasioPdPerGuru.toFixed(1)})`,
                    deltaColor: "#5B3DF5",
                    sub: `${beasiswaSummary.categories[0].label} ${beasiswaSummary.categories[0].pct}% · ${beasiswaSummary.latest.total} di 2024`,
                    accent: "#7E7BB8",
                  },
                ]}
              />

              {visualMode === "3d" ? (
                renderThreeViewport(
                  "donut",
                  periodChipStrip,
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Cakupan 6 Sumber Terpadu
                      </h3>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10.5px] text-[#5B3DF5]">
                        {selectedPeriod.pd.total + selectedPeriod.ptk.total} Civitas
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {[
                        { t: `Dapodik (${periods.length} sem · 88 PD · 12 PTK)`, c: "#5B3DF5" },
                        { t: `Siswa Masuk 10 Thn (${intakeSummary.totalMasuk} siswa)`, c: "#4796F8" },
                        { t: `Kelas 1–6 & Mutasi (${keadaanSummary.totalMutasi} mutasi)`, c: "#4796F8" },
                        { t: `Program Beasiswa (${beasiswaSummary.totalPenerima} · 60 usulan)`, c: "#F44E77" },
                        { t: `Nilai UN Kelas VI (${unSummary.totalPeserta} siswa)`, c: "#F44E77" },
                        { t: `Sertifikasi BTQ (${btqSummary.totalLulusan} lulusan A2–A4)`, c: "#5B3DF5" },
                      ].map((src) => (
                        <div
                          key={src.t}
                          className="flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: src.c }} />
                          <span className="truncate text-[11.5px] font-medium text-[#18182F]">
                            {src.t}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>,
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3DF5]">
                    Hologram Civitas 3D ({selectedPeriod.shortLabel})
                  </span>
                )
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Kurva Perkembangan Peserta Didik (Dapodik)
                      </h3>
                      <span className="font-mono text-[11px] text-[#8386A3]">
                        11 Semester
                      </span>
                    </div>
                    <StudentTrendChart
                      periods={periods}
                      selectedId={selectedPeriod.id}
                      onSelectPeriod={setSelectedPeriodId}
                    />
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Status Kelengkapan Data Evaluasi
                      </h3>
                      <span className="rounded-md border border-[#BDBCE4]/60 bg-white px-2 py-0.5 font-mono text-[11px] text-[#525470]">
                        6 Sumber Aktif
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        {
                          title: `Dapodik PD, Guru, Tendik & PTK (${periods.length} sem.)`,
                          sub: dapodikData.sourceFile,
                          color: "#5B3DF5",
                        },
                        {
                          title: `Siswa Masuk 10 Tahun (${intakeSummary.totalMasuk} siswa)`,
                          sub: siswaMasukData.sourceFile,
                          color: "#4796F8",
                        },
                        {
                          title: "Keadaan Murid Kelas 1–6 & Mutasi (10 Tahun)",
                          sub: keadaanSiswaData.sourceFile,
                          color: "#4796F8",
                        },
                        {
                          title: `Program Beasiswa (${beasiswaSummary.totalPenerima} penerima · 60 usulan)`,
                          sub: beasiswaData.sourceFile,
                          color: "#F44E77",
                        },
                        {
                          title: `Nilai UN Kelas VI (${unSummary.totalPeserta} siswa, 4 angkatan)`,
                          sub: unData.sourceFile,
                          color: "#F44E77",
                        },
                        {
                          title: `Sertifikasi & Nilai BTQ (${btqSummary.totalLulusan} lulusan A2–A4)`,
                          sub: btqData.sourceFile,
                          color: "#5B3DF5",
                        },
                      ].map((src) => (
                        <div
                          key={src.title}
                          className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            style={{ color: src.color }}
                            strokeWidth={1.8}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#18182F]">{src.title}</p>
                            <p className="truncate text-[10px] text-[#8386A3]">{src.sub}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <SlideConclusion
                code="01"
                text={`PD aktif saat ini 88 siswa (-16.2% vs 23/24 S2) pasca puncak 117 di 22/23; di sisi mutu, rata-rata BTQ A4 melonjak ke 90.1 (61.9% Mumtaz) dan beasiswa mencapai puncak 30 anak di 2024. Fokus 2025/2026: akselerasi PPDB dan penguatan retensi kelas awal.`}
              />
            </motion.section>
          )}

          {/* SLIDE 02: SISWA MASUK & MUTASI */}
          {activeSlide === "intake-mutasi" && (
            <motion.section
              key={`intake-mutasi-${visualMode}-${intakeMutasiTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "intake", label: "Siswa Masuk (10 Tahun)" },
                      { id: "mutasi", label: "Mutasi Murid (2015–2025)" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setIntakeMutasiTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        intakeMutasiTab === t.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {visualMode === "2d" && intakeMutasiTab === "intake" && (
                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
                    {(
                      [
                        { id: "chart", label: "Visual" },
                        { id: "table", label: "Matriks Data" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setIntakeView(m.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          intakeView === m.id
                            ? "bg-white text-[#5B3DF5] shadow-xs"
                            : "text-[#525470] hover:text-[#18182F]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {intakeMutasiTab === "intake" ? (
                <>
                  <MetricStrip
                    items={[
                      {
                        label: "Total Masuk 10 Tahun",
                        value: intakeSummary.totalMasuk,
                        delta: `${intakeSummary.avgPerYear}/thn`,
                        sub: `L ${intakeSummary.totalLaki} (${intakeSummary.lakiPctTotal}%) · P ${intakeSummary.totalPerempuan} (${intakeSummary.perempuanPctTotal}%)`,
                        accent: "#5B3DF5",
                      },
                      {
                        label: "Puncak Penerimaan",
                        value: intakeSummary.peakYear.total,
                        delta: `${intakeSummary.peakYear.shareOf10YearPct}% total`,
                        deltaColor: "#2873D9",
                        sub: `TP ${intakeSummary.peakYear.tahunAjaran}`,
                        accent: "#4796F8",
                      },
                      {
                        label: `Terkini (${intakeSummary.latest.shortLabel})`,
                        value: intakeSummary.latest.total,
                        delta: `${intakeSummary.latest.yoyPct}% YoY`,
                        deltaColor: "#D93660",
                        sub: `L ${intakeSummary.latest.laki} · P ${intakeSummary.latest.perempuan}`,
                        accent: "#F44E77",
                      },
                      {
                        label: `vs Puncak ${intakeSummary.peakYear.shortLabel}`,
                        value: `${intakeSummary.dropFromPeakPct}%`,
                        delta: `${intakeSummary.latest.total - intakeSummary.peakYear.total} siswa`,
                        deltaColor: "#D93660",
                        sub: `${intakeSummary.peakYear.total} → ${intakeSummary.latest.total}`,
                        accent: "#BDBCE4",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "intake",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Tahun Masuk:
                        </span>
                        {intakeYears.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedIntakeId(item.id)}
                            className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                              item.id === selectedIntake.id
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {item.shortLabel}
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-4">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor Siswa Masuk
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              TP {selectedIntake.tahunAjaran}
                            </h3>
                            <p className="text-xs text-[#8386A3]">
                              {selectedIntake.yoyPct !== null
                                ? `${selectedIntake.yoyPct >= 0 ? "+" : ""}${selectedIntake.yoyPct}% (${selectedIntake.yoyDelta! >= 0 ? "+" : ""}${selectedIntake.yoyDelta} siswa YoY)`
                                : "Tahun awal pencatatan"}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Total Masuk</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedIntake.total}
                              </span>
                            </div>
                            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                              <div className="h-full bg-[#4796F8]" style={{ width: `${selectedIntake.lakiPct}%` }} />
                              <div className="h-full bg-[#F44E77]" style={{ width: `${selectedIntake.perempuanPct}%` }} />
                            </div>
                            <div className="mt-2 flex items-center justify-between font-mono text-[11px]">
                              <span className="text-[#2873D9]">
                                L: {selectedIntake.laki} ({selectedIntake.lakiPct}%)
                              </span>
                              <span className="text-[#D93660]">
                                P: {selectedIntake.perempuan} ({selectedIntake.perempuanPct}%)
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                              <p className="text-[10.5px] text-[#8386A3]">Porsi 10 Thn</p>
                              <p className="mt-0.5 font-mono text-lg font-semibold text-[#5B3DF5] tabular-nums">
                                {selectedIntake.shareOf10YearPct}%
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                              <p className="text-[10.5px] text-[#8386A3]">vs Puncak</p>
                              <p className="mt-0.5 font-mono text-lg font-semibold text-[#18182F] tabular-nums">
                                {selectedIntake.vsPeakPct}%
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {siswaMasukData.sourceFile}
                        </p>
                      </>
                    )
                  ) : intakeView === "chart" ? (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tren Siswa Masuk &amp; Pertumbuhan YoY (%)
                        </h3>
                        <IntakeGrowthChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-5">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Rasio Gender (%) &amp; Capaian vs Puncak
                        </h3>
                        <IntakePercentageSplitChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[#8386A3]">
                              <th className="py-1.5 pr-4 font-medium">Tahun Ajaran</th>
                              <th className="px-3 py-1.5 text-right font-medium">L</th>
                              <th className="px-3 py-1.5 text-right font-medium">P</th>
                              <th className="px-3 py-1.5 text-right font-medium">Total</th>
                              <th className="px-3 py-1.5 text-right font-medium">L (%)</th>
                              <th className="px-3 py-1.5 text-right font-medium">P (%)</th>
                              <th className="px-3 py-1.5 text-right font-medium">YoY (%)</th>
                              <th className="px-3 py-1.5 text-right font-medium">Porsi</th>
                              <th className="pl-3 py-1.5 text-right font-medium">vs Puncak</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {intakeYears.map((row) => (
                              <tr
                                key={row.id}
                                onClick={() => setSelectedIntakeId(row.id)}
                                className={`cursor-pointer ${
                                  row.id === selectedIntake.id ? "bg-[#F4F2FF] font-medium" : "hover:bg-[#F7F8FC]"
                                }`}
                              >
                                <td className="py-1.5 pr-4 text-[#18182F]">{row.tahunAjaran}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#2873D9]">{row.laki}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#D93660]">{row.perempuan}</td>
                                <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#5B3DF5]">{row.total}</td>
                                <td className="px-3 py-1.5 text-right font-mono">{row.lakiPct.toFixed(1)}%</td>
                                <td className="px-3 py-1.5 text-right font-mono">{row.perempuanPct.toFixed(1)}%</td>
                                <td className="px-3 py-1.5 text-right font-mono">
                                  {row.yoyPct === null ? "—" : `${row.yoyPct >= 0 ? "+" : ""}${row.yoyPct.toFixed(1)}%`}
                                </td>
                                <td className="px-3 py-1.5 text-right font-mono">{row.shareOf10YearPct.toFixed(1)}%</td>
                                <td className="pl-3 py-1.5 text-right font-mono">{row.vsPeakPct.toFixed(1)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="02"
                    text={`Penerimaan siswa baru selama 10 tahun mencapai 177 anak (rata-rata 17.7/thn; puncak 28 anak di 22/23), namun turun -57.1% ke 12 anak di 24/25. Perlu penguatan strategi PPDB agar kapasitas 6 rombel kembali optimal.`}
                  />
                </>
              ) : (
                <>
                  <MetricStrip
                    cols={3}
                    items={[
                      {
                        label: "Total Mutasi (10 Thn)",
                        value: keadaanSummary.totalMutasi,
                        sub: "Akumulasi L + P (2015–2025)",
                        accent: "#5B3DF5",
                      },
                      {
                        label: "Mutasi Tertinggi",
                        value: keadaanSummary.peakMutasi.total,
                        sub: `TP ${keadaanSummary.peakMutasi.tahunAjaran} (L ${keadaanSummary.peakMutasi.laki} · P ${keadaanSummary.peakMutasi.perempuan})`,
                        accent: "#4796F8",
                      },
                      {
                        label: "Mutasi 24/25 (Sem. 1)",
                        value: mutasiYears[mutasiYears.length - 1].total,
                        sub: "2 siswa laki-laki (Jul & Ags)",
                        accent: "#F44E77",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "mutasi",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Tahun Mutasi:
                        </span>
                        {mutasiYears.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMutasiId(m.id)}
                            className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                              m.id === selectedMutasi.id
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {m.tahunAjaran.replace("20", "").replace("/20", "/")}
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-4">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor Mutasi Murid
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              TP {selectedMutasi.tahunAjaran}
                            </h3>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Total Mutasi</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedMutasi.total}
                              </span>
                            </div>
                            <div className="mt-2.5 flex items-center justify-between font-mono text-xs">
                              <span className="text-[#2873D9]">Laki-laki: {selectedMutasi.laki}</span>
                              <span className="text-[#D93660]">Perempuan: {selectedMutasi.perempuan}</span>
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                              Status Audit Excel
                            </p>
                            <p className="mt-1 font-medium text-[#18182F]">
                              {selectedMutasi.auditNote ?? "Sinkron penuh (L + P)"}
                            </p>
                          </div>
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {keadaanSiswaData.sourceFile}
                        </p>
                      </>
                    )
                  ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-6">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tren Mutasi Murid per Tahun (2015–2025)
                        </h3>
                        <p className="text-xs text-[#8386A3]">
                          Sumber: {keadaanSiswaData.sourceFile} (L + P)
                        </p>
                        <MutasiYearlyChart rows={mutasiYears} />
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
                        <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                          Audit Tabel Mutasi &amp; Catatan Konsistensi Excel
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-[#8386A3]">
                                <th className="py-1.5 pr-3 font-medium">Tahun Ajaran</th>
                                <th className="px-2 py-1.5 text-right font-medium">LK</th>
                                <th className="px-2 py-1.5 text-right font-medium">PR</th>
                                <th className="px-2 py-1.5 text-right font-medium">Total</th>
                                <th className="pl-3 py-1.5 font-medium">Audit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {mutasiYears.map((m) => (
                                <tr key={m.id} className="hover:bg-[#F7F8FC]">
                                  <td className="py-1.5 pr-3 font-medium text-[#18182F]">{m.tahunAjaran}</td>
                                  <td className="px-2 py-1.5 text-right font-mono text-[#2873D9]">{m.laki}</td>
                                  <td className="px-2 py-1.5 text-right font-mono text-[#D93660]">{m.perempuan}</td>
                                  <td className="px-2 py-1.5 text-right font-mono font-semibold text-[#5B3DF5]">{m.total}</td>
                                  <td className="pl-3 py-1.5 text-[11px]">
                                    {m.auditNote ? (
                                      <span className="rounded bg-[#FFF1F4] px-1.5 py-0.5 text-[#D93660]">{m.auditNote}</span>
                                    ) : (
                                      <span className="text-[#8386A3]">Sinkron</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="02"
                    text={`Total mutasi 10 tahun mencapai 55 siswa dengan puncak 14 anak di 22/23; pada Sem. 1 24/25 baru tercatat 2 mutasi. Pemisahan catatan mutasi masuk dan mutasi keluar disarankan untuk analisa retensi lebih akurat.`}
                  />
                </>
              )}
            </motion.section>
          )}

          {/* SLIDE 03: SEBARAN KELAS 1-6 & DAPODIK PD */}
          {activeSlide === "kelas-dapodik" && (
            <motion.section
              key={`kelas-dapodik-${visualMode}-${kelasDapodikTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "kelas", label: "Sebaran Kelas 1–6 (24/25)" },
                      { id: "dapodik", label: "Tren Dapodik PD & Gender (11 Sem)" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setKelasDapodikTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        kelasDapodikTab === t.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {visualMode === "2d" && kelasDapodikTab === "dapodik" && (
                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
                    {(
                      [
                        { id: "chart", label: "Visual" },
                        { id: "table", label: "Matriks Data" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDapodikView(m.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          dapodikView === m.id
                            ? "bg-white text-[#5B3DF5] shadow-xs"
                            : "text-[#525470] hover:text-[#18182F]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {kelasDapodikTab === "kelas" ? (
                <>
                  <MetricStrip
                    items={[
                      {
                        label: "Total Aktif 2024/2025",
                        value: keadaanSummary.totalLatestStudents,
                        sub: "6 rombel (Kelas 1–6)",
                        accent: "#5B3DF5",
                      },
                      {
                        label: "Rombel Terpadat",
                        value: keadaanSummary.largestClass.kelas,
                        delta: `${keadaanSummary.largestClass.total} siswa`,
                        deltaColor: "#2873D9",
                        sub: `${keadaanSummary.largestClass.sharePct}% porsi sekolah`,
                        accent: "#4796F8",
                      },
                      {
                        label: "Puncak Historis Juli",
                        value: keadaanSummary.peakYear.juli.total,
                        sub: `TP ${keadaanSummary.peakYear.tahunAjaran}`,
                        accent: "#F44E77",
                      },
                      {
                        label: "Tahun Awal (15/16)",
                        value: keadaanSiswaData.yearlyHistory[0].juli.total,
                        sub: "Baseline pendirian unit",
                        accent: "#BDBCE4",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "kelas",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Rombel:
                        </span>
                        {classRows.map((item) => (
                          <button
                            key={item.kelas}
                            type="button"
                            onClick={() => setSelectedClassId(item.kelas)}
                            className={`rounded-md px-2.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                              item.kelas === selectedClass.kelas
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {item.kelas}
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-4">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor Rombel 24/25
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              {selectedClass.kelas}
                            </h3>
                            <p className="text-xs text-[#8386A3]">
                              Porsi {selectedClass.sharePct}% dari {keadaanSummary.totalLatestStudents} siswa
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Jumlah Siswa</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedClass.total}
                              </span>
                            </div>
                            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                              <div
                                className="h-full bg-[#4796F8]"
                                style={{ width: `${(selectedClass.laki / Math.max(1, selectedClass.total)) * 100}%` }}
                              />
                              <div
                                className="h-full bg-[#F44E77]"
                                style={{ width: `${(selectedClass.perempuan / Math.max(1, selectedClass.total)) * 100}%` }}
                              />
                            </div>
                            <div className="mt-2 flex items-center justify-between font-mono text-xs">
                              <span className="text-[#2873D9]">Laki-laki: {selectedClass.laki}</span>
                              <span className="text-[#D93660]">Perempuan: {selectedClass.perempuan}</span>
                            </div>
                          </div>
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {keadaanSiswaData.sourceFile}
                        </p>
                      </>
                    )
                  ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-5">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Sebaran Siswa per Kelas (TP 2024/2025)
                        </h3>
                        <ClassDistributionChart
                          rows={classRows}
                          selectedClass={selectedClass.kelas}
                          onSelectClass={setSelectedClassId}
                        />
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
                        <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                          Histori Keadaan Murid (2015–2025) · Juli / Des / Juni
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 text-[#8386A3]">
                                <th className="py-1.5 pr-3 font-medium">Tahun Ajaran</th>
                                <th className="px-3 py-1.5 text-right font-medium">Juli (L/P)</th>
                                <th className="px-3 py-1.5 text-right font-medium">Total Juli</th>
                                <th className="px-3 py-1.5 text-right font-medium">Total Des</th>
                                <th className="pl-3 py-1.5 text-right font-medium">Akhir Juni</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {keadaanSiswaData.yearlyHistory.map((row) => (
                                <tr key={row.id} className="hover:bg-[#F7F8FC]">
                                  <td className="py-1.5 pr-3 font-medium text-[#18182F]">{row.tahunAjaran}</td>
                                  <td className="px-3 py-1.5 text-right font-mono text-[#525470]">
                                    {row.juli.laki} / {row.juli.perempuan}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#5B3DF5]">{row.juli.total}</td>
                                  <td className="px-3 py-1.5 text-right font-mono text-[#18182F]">{row.desember.total}</td>
                                  <td className="pl-3 py-1.5 text-right font-mono text-[#525470]">
                                    {row.akhirTahun ? row.akhirTahun.total : "Sem. 1"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="03"
                    text={`Dari 88 siswa aktif TP 2024/2025, rombel terpadat berada di Kelas 3 (18 siswa; 20.5%) dan Kelas 2 (17 siswa), sedangkan Kelas 6 berjumlah 8 siswa (9.1%). Proyeksi kapasitas kelas menengah perlu disiapkan untuk tahun ajaran berikutnya.`}
                  />
                </>
              ) : (
                <>
                  <MetricStrip
                    items={[
                      {
                        label: "PD Aktif (24/25 S1)",
                        value: summary.latest.pd.total,
                        delta: `${summary.deltaLatestPd} vs ${summary.previous.shortLabel}`,
                        deltaColor: "#D93660",
                        sub: "Data resmi Dapodik",
                        accent: "#5B3DF5",
                      },
                      {
                        label: "Puncak Historis",
                        value: summary.peakPdPeriod.pd.total,
                        sub: summary.peakPdPeriod.period,
                        accent: "#4796F8",
                      },
                      {
                        label: "Komposisi Gender",
                        value: `${summary.latest.pd.perempuan}P / ${summary.latest.pd.laki}L`,
                        sub: `${Math.round((summary.latest.pd.perempuan / summary.latest.pd.total) * 100)}% P · ${Math.round((summary.latest.pd.laki / summary.latest.pd.total) * 100)}% L`,
                        accent: "#F44E77",
                      },
                      {
                        label: "Cakupan Semester",
                        value: periods.length,
                        sub: "2019/2020 S1 – 2024/2025 S1",
                        accent: "#BDBCE4",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      dapodikThreeSubMode,
                      periodChipStrip,
                      dapodikInspector,
                      <>
                        {(
                          [
                            { id: "pd", label: "Pilar Total PD" },
                            { id: "gender", label: "Gender L / P" },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setDapodikThreeSubMode(m.id)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              dapodikThreeSubMode === m.id
                                ? "bg-[#5B3DF5] text-white"
                                : "border border-slate-200 bg-white text-[#525470]"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </>
                    )
                  ) : dapodikView === "chart" ? (
                    <div className="grid gap-5 lg:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                        <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                          Perkembangan Peserta Didik (2019/2020 – 2024/2025)
                        </h3>
                        <StudentTrendChart
                          periods={periods}
                          selectedId={selectedPeriod.id}
                          onSelectPeriod={setSelectedPeriodId}
                        />
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                        <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                          Komposisi Gender Peserta Didik (L / P)
                        </h3>
                        <GenderCompositionChart
                          periods={periods}
                          selectedId={selectedPeriod.id}
                          onSelectPeriod={setSelectedPeriodId}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Matriks Resmi Dapodik ({periods.length} Semester)
                        </h3>
                        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-0.5">
                          {(
                            [
                              { id: "all", label: "Semua" },
                              { id: "s1", label: "Semester 1" },
                              { id: "s2", label: "Semester 2" },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setSemesterFilter(f.id)}
                              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                semesterFilter === f.id
                                  ? "bg-white text-[#5B3DF5] shadow-xs"
                                  : "text-[#525470]"
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[#8386A3]">
                              <th className="py-1.5 pr-4 font-medium">Tahun / Semester</th>
                              <th className="px-3 py-1.5 text-right font-medium">PD (L)</th>
                              <th className="px-3 py-1.5 text-right font-medium">PD (P)</th>
                              <th className="px-3 py-1.5 text-right font-medium">Total PD</th>
                              <th className="px-3 py-1.5 text-right font-medium">Guru</th>
                              <th className="px-3 py-1.5 text-right font-medium">Tendik</th>
                              <th className="px-3 py-1.5 text-right font-medium">PTK</th>
                              <th className="pl-3 py-1.5 text-right font-medium">Rasio PD:Guru</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredTablePeriods.map((row) => (
                              <tr
                                key={row.id}
                                onClick={() => setSelectedPeriodId(row.id)}
                                className={`cursor-pointer ${
                                  row.id === selectedPeriod.id ? "bg-[#F4F2FF] font-medium" : "hover:bg-[#F7F8FC]"
                                }`}
                              >
                                <td className="py-1.5 pr-4 text-[#18182F]">{row.period}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#2873D9]">{row.pd.laki}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#D93660]">{row.pd.perempuan}</td>
                                <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#5B3DF5]">{row.pd.total}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#525470]">{row.guru.total}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#525470]">{row.tendik.total}</td>
                                <td className="px-3 py-1.5 text-right font-mono text-[#18182F]">{row.ptk.total}</td>
                                <td className="pl-3 py-1.5 text-right font-mono text-[#525470]">1 : {row.rasioPdPerGuru.toFixed(1)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="03"
                    text={`Kurva Dapodik menunjukkan ekspansi dari 92 PD (19/20) hingga puncak 117 PD (22/23), lalu terkoreksi ke 88 PD pada 24/25 S1. Komposisi gender terjaga seimbang (56% Perempuan · 44% Laki-laki).`}
                  />
                </>
              )}
            </motion.section>
          )}

          {/* SLIDE 04: KELULUSAN UN & BTQ */}
          {activeSlide === "graduation" && (
            <motion.section
              key={`graduation-${visualMode}-${gradTab}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "un", label: "Nilai UN / UAS Kelas VI (2020–2024)" },
                      { id: "btq", label: "Sertifikasi & Nilai BTQ (Angkatan 2–4)" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setGradTab(t.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        gradTab === t.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {gradTab === "un" && (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#F44E77]/25 bg-[#FFF1F4] px-3 py-1 text-[11px] text-[#525470]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#F44E77]" />
                    <span>{unData.auditNote}</span>
                  </div>
                )}
              </div>

              {gradTab === "un" ? (
                <>
                  <MetricStrip
                    items={[
                      {
                        label: "Total Peserta Ujian",
                        value: unSummary.totalPeserta,
                        sub: "12 → 10 → 13 → 21 (4 thn)",
                        accent: "#5B3DF5",
                      },
                      {
                        label: `Rata-rata (${unSummary.latest.shortLabel})`,
                        value: unSummary.latest.rataRata.toFixed(2),
                        delta:
                          unSummary.latest.yoyDelta !== null
                            ? `${unSummary.latest.yoyDelta.toFixed(2)} YoY`
                            : undefined,
                        deltaColor: "#D93660",
                        sub: `21 siswa · Max ${unSummary.latest.nilaiTertinggi.toFixed(2)}`,
                        accent: "#F44E77",
                      },
                      {
                        label: "Puncak Angkatan",
                        value: unSummary.peakCohort.rataRata.toFixed(2),
                        delta: `TP ${unSummary.peakCohort.shortLabel}`,
                        deltaColor: "#2873D9",
                        sub: `${unSummary.peakCohort.jumlahPeserta} peserta · ${unSummary.peakCohort.jumlahMapel} mapel`,
                        accent: "#4796F8",
                      },
                      {
                        label: `Mapel Fokus (${unSummary.latest.shortLabel})`,
                        value: unSummary.weakestLatestSubject.avg.toFixed(1),
                        delta: unSummary.weakestLatestSubject.label,
                        deltaColor: "#D93660",
                        sub: `Tertinggi: ${unSummary.strongestLatestSubject.label} (${unSummary.strongestLatestSubject.avg.toFixed(1)})`,
                        accent: "#BDBCE4",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "un",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Tahun UN:
                        </span>
                        {unCohorts.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedUnId(item.id)}
                            className={`rounded-md px-2.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                              item.id === selectedUn.id
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {item.tahunAjaran}
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-3">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor Nilai UN Kelas VI
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              TP {selectedUn.tahunAjaran}
                            </h3>
                            <p className="text-xs text-[#8386A3]">
                              {selectedUn.jumlahPeserta} peserta · {selectedUn.jumlahMapel} mapel
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Rata-rata</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedUn.rataRata.toFixed(2)}
                              </span>
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-[#525470]">
                              Max {selectedUn.nilaiTertinggi.toFixed(2)} · Min {selectedUn.nilaiTerendah.toFixed(2)}
                            </p>
                          </div>
                          <div className="max-h-[165px] space-y-1 overflow-y-auto pr-1">
                            {Object.entries(selectedUn.subjects).map(([k, s]) => (
                              <div
                                key={k}
                                className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-xs"
                              >
                                <span className="font-medium text-[#18182F]">{s.label}</span>
                                <span className="font-mono font-semibold text-[#5B3DF5]">
                                  {s.avg.toFixed(1)}{" "}
                                  <span className="font-normal text-[#8386A3]">({s.min}–{s.max})</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {unData.sourceFile}
                        </p>
                      </>
                    )
                  ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-6">
                        <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                          Tren Rata-rata UN / UAS Kelas VI (2020–2024)
                        </h3>
                        <UnCohortTrendChart
                          cohorts={unCohorts}
                          selectedId={selectedUn.id}
                          onSelectCohort={setSelectedUnId}
                        />
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-6">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Rincian Mapel TP {selectedUn.tahunAjaran} ({selectedUn.jumlahPeserta} Siswa)
                        </h3>
                        <div className="space-y-2.5">
                          {Object.entries(selectedUn.subjects).map(([k, s]) => (
                            <div key={k} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-[#18182F]">{s.label}</span>
                                <span className="font-mono text-[#525470] tabular-nums">
                                  Avg <strong className="text-[#5B3DF5]">{s.avg.toFixed(1)}</strong>{" "}
                                  <span className="text-[#8386A3]">(Min {s.min} – Max {s.max})</span>
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${s.avg}%`,
                                    backgroundColor: s.avg < 50 ? "#F44E77" : "#5B3DF5",
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="04"
                    text={`Rata-rata 4 angkatan UN/UAS (56 lulusan) berada pada 55.2–63.7; capaian IPA (74.5) dan PAI (71.3) sangat kuat, sementara Matematika (37.8) dan B. Indonesia (47.0) perlu program pengayaan khusus Kelas VI.`}
                  />
                </>
              ) : (
                <>
                  <MetricStrip
                    items={[
                      {
                        label: "Total Lulusan BTQ",
                        value: btqSummary.totalLulusan,
                        delta: "Bersertifikat",
                        sub: "10 (A2) → 13 (A3) → 21 (A4)",
                        accent: "#5B3DF5",
                      },
                      {
                        label: "Rata-rata A4 (2024)",
                        value: btqSummary.latest.rataRataUmum?.toFixed(1) ?? "—",
                        delta: `+${btqSummary.avgDelta} vs A3`,
                        deltaColor: "#2873D9",
                        sub: `Angkatan 3: ${btqSummary.prevGraded.rataRataUmum?.toFixed(1)}`,
                        accent: "#4796F8",
                      },
                      {
                        label: "Predikat Mumtaz (≥90)",
                        value: `${btqSummary.latest.predikatDistribusi?.mumtazPct}%`,
                        delta: `${btqSummary.latest.predikatDistribusi?.mumtaz90Plus}/${btqSummary.latest.jumlahLulusan} siswa`,
                        sub: `Naik dari ${btqSummary.prevGraded.predikatDistribusi?.mumtazPct}% di ${btqSummary.prevGraded.angkatan}`,
                        accent: "#F44E77",
                      },
                      {
                        label: `Lonjakan (${btqSummary.topGainSubject.label})`,
                        value: btqSummary.topGainSubject.avg.toFixed(1),
                        delta: `+${btqSummary.topGainSubject.delta.toFixed(1)}`,
                        deltaColor: "#2873D9",
                        sub: `Top: ${btqSummary.topScoreSubject.label} (${btqSummary.topScoreSubject.avg.toFixed(1)})`,
                        accent: "#BDBCE4",
                      },
                    ]}
                  />

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "btq",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Angkatan BTQ:
                        </span>
                        {btqCohorts.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedBtqId(item.id)}
                            className={`rounded-md px-2.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                              item.id === selectedBtq.id
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {item.angkatan} ({item.tahun})
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-3">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor BTQ
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              {selectedBtq.angkatan} ({selectedBtq.tahun})
                            </h3>
                            <p className="text-xs text-[#8386A3]">Terbit: {selectedBtq.tanggal}</p>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Lulusan</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedBtq.jumlahLulusan}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#525470]">
                              {selectedBtq.rataRataUmum !== null
                                ? `Rata-rata ${selectedBtq.rataRataUmum.toFixed(1)} · ${selectedBtq.predikatDistribusi?.mumtazPct}% Mumtaz`
                                : "Sertifikat kelulusan tanpa nilai numerik"}
                            </p>
                          </div>
                          {selectedBtq.subjects && (
                            <div className="space-y-1.5">
                              {Object.entries(selectedBtq.subjects).map(([k, s]) => (
                                <div
                                  key={k}
                                  className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs"
                                >
                                  <span className="font-medium text-[#18182F]">{s.label}</span>
                                  <span className="font-mono font-semibold text-[#5B3DF5]">
                                    {s.avg.toFixed(1)}{" "}
                                    <span className="font-normal text-[#8386A3]">({s.min}–{s.max})</span>
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {btqData.sourceFile}
                        </p>
                      </>
                    )
                  ) : (
                    <div className="grid gap-5 lg:grid-cols-12">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Nilai Rata-rata 5 Mapel Muatan Lokal (A3 vs A4)
                        </h3>
                        <BtqSubjectComparisonChart cohorts={btqCohorts} />
                      </div>
                      <div className="space-y-4 lg:col-span-5">
                        <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                          <h3 className="text-sm font-semibold text-[#18182F]">
                            Jumlah Lulusan BTQ per Angkatan
                          </h3>
                          <div className="mt-3 space-y-3">
                            {btqCohorts.map((c, idx) => {
                              const colors = ["#BDBCE4", "#4796F8", "#5B3DF5"];
                              return (
                                <div key={c.id} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#18182F]">
                                      {c.angkatan} ({c.tahun})
                                    </span>
                                    <span className="font-mono text-[#525470]">
                                      {c.jumlahLulusan} anak ({c.sharePct}%)
                                    </span>
                                  </div>
                                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${c.sharePct}%`,
                                        backgroundColor: colors[idx % colors.length],
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                          <h3 className="text-sm font-semibold text-[#18182F]">
                            Distribusi Predikat Rata-rata (Angkatan 3 vs 4)
                          </h3>
                          <div className="mt-3 space-y-3 text-xs">
                            {btqCohorts
                              .filter((c) => c.predikatDistribusi)
                              .map((c) => {
                                const d = c.predikatDistribusi!;
                                return (
                                  <div key={c.id} className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-[#18182F]">
                                        {c.angkatan} ({c.tahun})
                                      </span>
                                      <span className="font-mono text-[11px] text-[#525470]">
                                        Mumtaz ≥90: {d.mumtazPct}% · 85–89: {d.sangatBaikPct}%
                                        {d.baikUnder85 > 0 ? ` · <85: ${d.baikPct}%` : ""}
                                      </span>
                                    </div>
                                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                                      <div style={{ width: `${d.mumtazPct}%` }} className="bg-[#5B3DF5]" />
                                      <div
                                        style={{ width: `${d.sangatBaikPct}%` }}
                                        className="border-l border-white bg-[#4796F8]"
                                      />
                                      {d.baikPct > 0 && (
                                        <div
                                          style={{ width: `${d.baikPct}%` }}
                                          className="border-l border-white bg-[#F44E77]"
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <SlideConclusion
                    code="04"
                    text={`Lulusan BTQ bertumbuh dari 10 (A2) menjadi 21 (A4) dengan rata-rata nilai naik +3.8 poin (86.3 → 90.1) dan lonjakan predikat Mumtaz ≥90 dari 30.8% ke 61.9%, ditopang perbaikan terbesar pada Kitabah (+12.7).`}
                  />
                </>
              )}
            </motion.section>
          )}

          {/* SLIDE 05: PROGRAM BEASISWA */}
          {activeSlide === "beasiswa" && (
            <motion.section
              key={`beasiswa-${visualMode}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full border border-[#F44E77]/30 bg-[#FFF1F4] px-3 py-0.5 text-[11px] font-medium text-[#D93660]">
                    Program Beasiswa (2018–2024)
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-[#18182F]">
                    Distribusi Penerima &amp; Realisasi PIP
                  </h2>
                </div>

                {visualMode === "2d" && (
                  <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
                    {(
                      [
                        { id: "chart", label: "Visual" },
                        { id: "table", label: "Matriks Data" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setBeasiswaView(m.id)}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          beasiswaView === m.id
                            ? "bg-white text-[#5B3DF5] shadow-xs"
                            : "text-[#525470] hover:text-[#18182F]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <MetricStrip
                items={[
                  {
                    label: "Total Penerima (18–24)",
                    value: beasiswaSummary.totalPenerima,
                    delta: "4 Program",
                    sub: "Akumulasi 7 tahun ajaran",
                    accent: "#5B3DF5",
                  },
                  {
                    label: "Puncak Tahun 2024",
                    value: beasiswaSummary.latest.total,
                    delta: `+${beasiswaSummary.latest.yoyPct}% YoY`,
                    deltaColor: "#2873D9",
                    sub: `${beasiswaSummary.latest.sharePct}% dari total 7 thn`,
                    accent: "#4796F8",
                  },
                  {
                    label: "Program Terbesar (PIP)",
                    value: beasiswaSummary.categories[0].total,
                    delta: `${beasiswaSummary.categories[0].pct}%`,
                    sub: `Tahfidz ${beasiswaSummary.categories[1].total} (${beasiswaSummary.categories[1].pct}%)`,
                    accent: "#F44E77",
                  },
                  {
                    label: "Usulan Kemdikbud 2024",
                    value: beasiswaData.pengusulan2024.total,
                    delta: `Realisasi ${((beasiswaSummary.latest.pip / Math.max(1, beasiswaData.pengusulan2024.total)) * 100).toFixed(1)}%`,
                    deltaColor: "#525470",
                    sub: `${beasiswaSummary.latest.pip}/${beasiswaData.pengusulan2024.total} penerima PIP 2024`,
                    accent: "#BDBCE4",
                  },
                ]}
              />

              {visualMode === "3d" ? (
                renderThreeViewport(
                  "beasiswa",
                  <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                    <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                      Tahun:
                    </span>
                    {beasiswaYears.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedBeasiswaId(item.id)}
                        className={`rounded-md px-2.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                          item.id === selectedBeasiswa.id
                            ? "bg-[#5B3DF5] font-medium text-white"
                            : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                        }`}
                      >
                        {item.tahun}
                      </button>
                    ))}
                  </div>,
                  <>
                    <div className="space-y-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                          Inspektor Beasiswa
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                          Tahun {selectedBeasiswa.tahun}
                        </h3>
                        <p className="text-xs text-[#8386A3]">
                          {selectedBeasiswa.yoyPct !== null
                            ? `${selectedBeasiswa.yoyPct >= 0 ? "+" : ""}${selectedBeasiswa.yoyPct}% (${selectedBeasiswa.yoyDelta! >= 0 ? "+" : ""}${selectedBeasiswa.yoyDelta} anak YoY)`
                            : "Tahun awal pencatatan"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Total Penerima</span>
                          <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                            {selectedBeasiswa.total}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#525470]">
                          Porsi {selectedBeasiswa.sharePct}% dari {beasiswaSummary.totalPenerima} penerima
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { label: "PIP", val: selectedBeasiswa.pip, c: "#5B3DF5" },
                          { label: "Tahfidz", val: selectedBeasiswa.tahfidz, c: "#4796F8" },
                          { label: "BAZNAS", val: selectedBeasiswa.baznas, c: "#F44E77" },
                          { label: "SPM", val: selectedBeasiswa.spm, c: "#18182F" },
                        ].map((k) => (
                          <div key={k.label} className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                            <p className="text-[10.5px] text-[#8386A3]">{k.label}</p>
                            <p className="font-mono text-lg font-semibold tabular-nums" style={{ color: k.c }}>
                              {k.val}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                      Sumber: {beasiswaData.sourceFile}
                    </p>
                  </>
                )
              ) : beasiswaView === "chart" ? (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                    <h3 className="text-sm font-semibold text-[#18182F]">
                      Tren Penerimaan Beasiswa per Program &amp; Pertumbuhan YoY (%)
                    </h3>
                    <BeasiswaStackedChart
                      years={beasiswaYears}
                      selectedId={selectedBeasiswa.id}
                      onSelectYear={setSelectedBeasiswaId}
                    />
                  </div>
                  <div className="space-y-4 lg:col-span-5">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Porsi per Jenis Beasiswa (Total {beasiswaSummary.totalPenerima})
                      </h3>
                      <div className="mt-3 space-y-2.5">
                        {beasiswaSummary.categories.map((cat) => (
                          <div key={cat.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#18182F]">{cat.label}</span>
                              <span className="font-mono text-[#525470]">
                                {cat.total} anak ({cat.pct}%)
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-[#18182F]">
                          {beasiswaData.pengusulan2024.title}
                        </h4>
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#5B3DF5]">
                          {beasiswaData.pengusulan2024.total} Usulan
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {beasiswaData.pengusulan2024.byClass.map((k) => (
                          <div
                            key={k.kelas}
                            className="rounded-lg border border-slate-200/80 bg-white px-2 py-1.5 text-center"
                          >
                            <div className="text-[10px] text-[#8386A3]">{k.kelas}</div>
                            <div className="font-mono text-sm font-semibold text-[#18182F]">{k.jumlah}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200/80 bg-white p-4">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[#8386A3]">
                          <th className="py-2 pr-4 font-medium">Tahun</th>
                          <th className="px-3 py-2 text-right font-medium">PIP</th>
                          <th className="px-3 py-2 text-right font-medium">Tahfidz</th>
                          <th className="px-3 py-2 text-right font-medium">BAZNAS</th>
                          <th className="px-3 py-2 text-right font-medium">SPM</th>
                          <th className="px-3 py-2 text-right font-medium">Total</th>
                          <th className="px-3 py-2 text-right font-medium">YoY (%)</th>
                          <th className="pl-3 py-2 text-right font-medium">Porsi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {beasiswaYears.map((row) => (
                          <tr
                            key={row.id}
                            onClick={() => setSelectedBeasiswaId(row.id)}
                            className={`cursor-pointer ${
                              row.id === selectedBeasiswa.id ? "bg-[#F4F2FF] font-medium" : "hover:bg-[#F7F8FC]"
                            }`}
                          >
                            <td className="py-2 pr-4 font-mono text-[#18182F]">{row.tahun}</td>
                            <td className="px-3 py-2 text-right font-mono text-[#5B3DF5]">{row.pip}</td>
                            <td className="px-3 py-2 text-right font-mono text-[#2873D9]">{row.tahfidz}</td>
                            <td className="px-3 py-2 text-right font-mono text-[#D93660]">{row.baznas}</td>
                            <td className="px-3 py-2 text-right font-mono text-[#525470]">{row.spm}</td>
                            <td className="px-3 py-2 text-right font-mono font-semibold text-[#18182F]">{row.total}</td>
                            <td className="px-3 py-2 text-right font-mono">
                              {row.yoyPct === null ? "—" : `${row.yoyPct >= 0 ? "+" : ""}${row.yoyPct.toFixed(1)}%`}
                            </td>
                            <td className="pl-3 py-2 text-right font-mono text-[#525470]">{row.sharePct.toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <SlideConclusion
                code="05"
                text={`Total 77 beasiswa tersalur selama 2018–2024 dengan lonjakan puncak +87.5% di tahun 2024 (30 penerima). PIP (51.9%) dan Tahfidz (27.3%) mendominasi, dengan realisasi PIP 2024 sebesar 41.7% (25 dari 60 usulan Kemdikbud).`}
              />
            </motion.section>
          )}

          {/* SLIDE 06: KEPEGAWAIAN (PTK) & ROADMAP */}
          {activeSlide === "ptk" && (
            <motion.section
              key={`ptk-${visualMode}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="flex flex-1 flex-col justify-between gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full border border-[#5B3DF5]/20 bg-[#F4F2FF] px-3 py-0.5 text-[11px] font-medium text-[#5B3DF5]">
                    Baseline Kepegawaian (2019–2025)
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-[#18182F]">
                    Guru, Tendik, Rasio Bimbingan &amp; Antrean Data No. 2
                  </h2>
                </div>
              </div>

              <MetricStrip
                items={[
                  {
                    label: "Total PTK Aktif",
                    value: summary.latest.ptk.total,
                    sub: `${summary.latest.period}`,
                    accent: "#5B3DF5",
                  },
                  {
                    label: "Guru Aktif",
                    value: summary.latest.guru.total,
                    sub: `L ${summary.latest.guru.laki} · P ${summary.latest.guru.perempuan}`,
                    accent: "#4796F8",
                  },
                  {
                    label: "Tenaga Kependidikan",
                    value: summary.latest.tendik.total,
                    sub: `L ${summary.latest.tendik.laki} · P ${summary.latest.tendik.perempuan}`,
                    accent: "#F44E77",
                  },
                  {
                    label: "Rasio PD : Guru",
                    value: `1 : ${summary.latest.rasioPdPerGuru.toFixed(1)}`,
                    delta: "Ideal",
                    deltaColor: "#2873D9",
                    sub: `${summary.latest.pd.total} PD / ${summary.latest.guru.total} Guru`,
                    accent: "#BDBCE4",
                  },
                ]}
              />

              {visualMode === "3d" ? (
                renderThreeViewport(
                  "ptk",
                  periodChipStrip,
                  <div className="space-y-3">
                    {dapodikInspector}
                  </div>
                )
              ) : (
                <div className="grid gap-5 lg:grid-cols-12">
                  <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                    <h3 className="mb-1 text-sm font-semibold text-[#18182F]">
                      Perkembangan Guru, Tendik &amp; Rasio Bimbingan
                    </h3>
                    <p className="mb-3 text-xs text-[#8386A3]">
                      Histori Dapodik 2019–2025
                    </p>
                    <StaffingRatioChart
                      periods={periods}
                      selectedId={selectedPeriod.id}
                      onSelectPeriod={setSelectedPeriodId}
                    />
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-5">
                    <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                      Status Sinkronisasi Modul Data
                    </h3>
                    <div className="space-y-2.5">
                      {UPCOMING_MODULES.map((mod) => {
                        const partial = mod.status === "Tersedia (Parsial)";
                        return (
                          <div
                            key={mod.id}
                            className="rounded-xl border border-slate-200/80 bg-white p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-medium text-[#8386A3]">
                                {mod.group}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                  partial
                                    ? "border border-[#5B3DF5]/20 bg-[#F4F2FF] text-[#5B3DF5]"
                                    : "border border-slate-200 bg-[#F7F8FC] text-[#525470]"
                                }`}
                              >
                                {mod.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#18182F]">{mod.title}</p>
                            <p className="mt-0.5 text-[11px] text-[#525470]">{mod.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <SlideConclusion
                code="06"
                text={`Sumber daya PTK stabil pada 12 personel (8 Guru · 4 Tendik) dengan rasio bimbingan sangat ideal 1 : 11.0 pada TP 2024/2025. Struktur siap terhubung langsung begitu data Modul No. 2 (PTK TP 2026–2027 & Absensi 1 Semester) diserahkan.`}
              />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Engineering HUD Dock */}
      <div className="no-print fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-[0_10px_30px_rgba(24,24,47,0.1)] backdrop-blur">
        <button
          type="button"
          disabled={activeSlideIndex === 0}
          onClick={() => goToSlide(-1)}
          title="Slide Sebelumnya (←)"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#525470] transition-colors hover:bg-[#F7F8FC] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
        </button>

        <button
          type="button"
          onClick={() => {
            setPieAnchor(null);
            setPieOpen((v) => !v);
          }}
          title="Buka Engineering Pie Menu (M / Spasi / Klik Kanan)"
          className="inline-flex items-center gap-2 rounded-full border border-[#5B3DF5]/25 bg-[#F4F2FF] px-3.5 py-1.5 text-xs font-medium text-[#18182F] transition-colors hover:bg-[#EAE5FF]"
        >
          <span className="font-mono font-semibold text-[#5B3DF5]">
            {SLIDES[activeSlideIndex].code}/06
          </span>
          <span className="text-[#525470]">·</span>
          <span className="max-w-[140px] truncate font-medium">
            {SLIDES[activeSlideIndex].shortLabel}
          </span>
          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#5B3DF5]">
            {visualMode}
          </span>
        </button>

        <button
          type="button"
          disabled={activeSlideIndex === SLIDES.length - 1}
          onClick={() => goToSlide(1)}
          title="Slide Berikutnya (→)"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#5B3DF5] text-white transition-colors hover:bg-[#492CE0] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
        </button>
      </div>

      {/* Floating Dedicated Engineering Pie Menu Launcher Icon */}
      <button
        type="button"
        onClick={() => {
          setPieAnchor(null);
          setPieOpen((v) => !v);
        }}
        aria-label="Buka Pie Menu Slide Switcher"
        title="Pie Menu Slide Switcher (M / Spasi / Klik Kanan)"
        className={`no-print group fixed right-5 bottom-5 z-50 flex h-14 w-14 items-center justify-center rounded-full border transition-all duration-200 hover:scale-105 active:scale-95 ${
          pieOpen
            ? "border-[#5B3DF5] bg-[#F4F2FF] shadow-[0_12px_32px_rgba(91,61,245,0.32)] ring-4 ring-[#5B3DF5]/15"
            : "border-[#5B3DF5]/35 bg-white/95 shadow-[0_10px_28px_rgba(24,24,47,0.14)] backdrop-blur hover:border-[#5B3DF5]"
        }`}
      >
        <EngineeringPieIcon
          activeIndex={activeSlideIndex}
          total={SLIDES.length}
          isOpen={pieOpen}
          className="h-9 w-9 transition-transform duration-200 group-hover:rotate-12"
        />
        <span className="absolute -top-1 -right-1 rounded-full bg-[#18182F] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white shadow-xs">
          {SLIDES[activeSlideIndex].code}
        </span>
      </button>

      {/* Professional Engineering Radial Pie Menu */}
      <EngineeringPieMenu
        open={pieOpen}
        anchor={pieAnchor}
        slides={pieSlides}
        activeId={activeSlide}
        onSelect={(id) => setActiveSlide(id as SlideId)}
        onClose={() => setPieOpen(false)}
      />
    </div>
  );
}
