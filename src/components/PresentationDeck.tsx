"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Printer,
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
      <div className="flex h-[430px] w-full items-center justify-center rounded-xl border border-slate-200/80 bg-white">
        <div className="text-center">
          <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-[#BDBCE4] border-t-[#5B3DF5]" />
          <p className="text-xs text-[#525470]">Memuat panggung visualisasi 3D...</p>
        </div>
      </div>
    ),
  }
);

const SLIDES = [
  { id: "overview", code: "01", shortLabel: "Ringkasan", title: "Ringkasan Eksekutif" },
  { id: "explore-3d", code: "02", shortLabel: "Visual 3D", title: "Eksplorasi Data 3D" },
  { id: "students", code: "03", shortLabel: "Siswa & Mutasi", title: "Siswa Masuk, Kelas 1–6 & Mutasi" },
  { id: "graduation", code: "04", shortLabel: "UN & BTQ", title: "Kelulusan UN Kelas VI & BTQ" },
  { id: "beasiswa", code: "05", shortLabel: "Beasiswa", title: "Perkembangan Beasiswa (2018–2024)" },
  { id: "dapodik-ptk", code: "06", shortLabel: "Dapodik & PTK", title: "Dapodik, Kepegawaian & Roadmap" },
] as const;

type SlideId = (typeof SLIDES)[number]["id"];
type StudentSubTab = "intake" | "kelas" | "mutasi";
type GradSubTab = "un" | "btq";
type DapodikSubTab = "dapodik" | "ptk";
type PanelViewMode = "chart" | "table";

interface TelemetryItem {
  label: string;
  value: string | number;
  delta?: string;
  deltaColor?: string;
  sub: string;
  accent: string;
}

/** Flat architectural specification band replacing old dashboard KPI boxes. */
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
        <div key={item.label} className="px-4 py-3 first:pl-2 last:pr-2">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-0.5 rounded-full"
              style={{ backgroundColor: item.accent }}
            />
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#8386A3]">
              {item.label}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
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

export default function PresentationDeck() {
  const periods = dapodikData.periods;
  const intakeYears = siswaMasukData.years;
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
  const [studentTab, setStudentTab] = useState<StudentSubTab>("intake");
  const [gradTab, setGradTab] = useState<GradSubTab>("un");
  const [dapodikTab, setDapodikTab] = useState<DapodikSubTab>("dapodik");

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    summary.latest.id
  );
  const [selectedIntakeId, setSelectedIntakeId] = useState<string>(
    intakeSummary.latest.id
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

  const [threeMode, setThreeMode] = useState<ThreeMetricMode>("pd");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("isometric");
  const [useLite2D, setUseLite2D] = useState<boolean>(false);
  const [semesterFilter, setSemesterFilter] = useState<"all" | "s1" | "s2">(
    "all"
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [pieOpen, setPieOpen] = useState<boolean>(false);
  const [pieAnchor, setPieAnchor] = useState<{ x: number; y: number } | null>(
    null
  );
  const [intakeView, setIntakeView] = useState<PanelViewMode>("chart");
  const [beasiswaView, setBeasiswaView] = useState<PanelViewMode>("chart");
  const [dapodikView, setDapodikView] = useState<PanelViewMode>("chart");

  const activeSlideIndex = SLIDES.findIndex((s) => s.id === activeSlide);

  const pieSlides: PieSlideItem[] = useMemo(
    () => [
      { ...SLIDES[0], metric: `${summary.latest.pd.total} PD` },
      { ...SLIDES[1], metric: "9 Mode 3D" },
      {
        ...SLIDES[2],
        metric: `${intakeSummary.totalMasuk} / ${keadaanSummary.totalMutasi}`,
      },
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
      {/* Presentation Masthead (Slide Stamp + Controls, zero website navbar) */}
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

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Minimal Architectural Slide Progress Pips */}
          <div className="mr-1 hidden items-center gap-1 sm:flex" aria-label="Progress Slide">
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
                      ? "w-7 bg-[#5B3DF5]"
                      : "w-3 bg-[#BDBCE4]/60 hover:bg-[#5B3DF5]/50"
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#525470] transition-colors hover:bg-[#F7F8FC]"
            title="Cetak atau simpan PDF"
          >
            <Printer className="h-3.5 w-3.5 shrink-0 text-[#8386A3]" strokeWidth={1.6} />
            PDF
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#18182F] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#29294D]"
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
      <main className="flex flex-1 flex-col rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-[0_8px_32px_rgba(24,24,47,0.04)] sm:p-6">
        <AnimatePresence mode="wait">
          {/* SLIDE 01: OVERVIEW */}
          {activeSlide === "overview" && (
            <motion.section
              key="overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="flex flex-1 flex-col justify-between gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#5B3DF5]">
                    {dapodikData.foundation}
                  </p>
                  <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-[#18182F] sm:text-2xl">
                    Evaluasi Peserta Didik, Kelulusan, Beasiswa &amp; PTK
                  </h1>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#5B3DF5]/20 bg-[#F4F2FF] px-3 py-1 text-[11px] font-medium text-[#5B3DF5]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5B3DF5]" />
                  6 Sumber Lampiran 003 Teraudit
                </div>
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

              {/* Trend Preview + 6 Sources Checklist */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                  <div className="mb-3 flex items-center justify-between">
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
                    <span className="rounded-md border border-[#BDBCE4]/60 bg-[#F7F8FC] px-2 py-0.5 font-mono text-[11px] text-[#525470]">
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
                        title: `Keadaan Murid Kelas 1–6 & Mutasi (10 Tahun)`,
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
                        className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#F7F8FC] px-3 py-2"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          style={{ color: src.color }}
                          strokeWidth={1.8}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#18182F]">
                            {src.title}
                          </p>
                          <p className="truncate text-[10.5px] text-[#8386A3]">
                            {src.sub}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* SLIDE 02: VISUAL 3D */}
          {activeSlide === "explore-3d" && (
            <motion.section
              key="explore-3d"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-medium text-[#525470]">
                    Metrik 3D:
                  </span>
                  {(
                    [
                      { id: "pd", label: "Pilar PD" },
                      { id: "kelas", label: "Kelas 1–6" },
                      { id: "intake", label: "Siswa Masuk" },
                      { id: "beasiswa", label: "Beasiswa" },
                      { id: "un", label: "UN Kls 6" },
                      { id: "btq", label: "BTQ" },
                      { id: "donut", label: "Donat" },
                      { id: "gender", label: "Gender" },
                      { id: "ptk", label: "PTK" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setThreeMode(item.id)}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                        threeMode === item.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-white text-[#525470] hover:bg-[#F7F8FC]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {!useLite2D && (
                    <>
                      <span className="mr-0.5 text-[11px] font-medium text-[#525470]">
                        Kamera:
                      </span>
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
                          className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                            cameraPreset === cam.id
                              ? "bg-[#18182F] text-white"
                              : "border border-slate-200 bg-white text-[#525470] hover:bg-[#F7F8FC]"
                          }`}
                        >
                          {cam.label}
                        </button>
                      ))}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setUseLite2D((v) => !v)}
                    className="whitespace-nowrap rounded-md border border-slate-200 bg-[#F7F8FC] px-2 py-1 text-[11px] font-medium text-[#525470] hover:bg-[#ECEEF8]"
                  >
                    {useLite2D ? "Mode 3D" : "Mode 2D"}
                  </button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-8">
                  {useLite2D ? (
                    <div className="rounded-xl border border-slate-200/80 bg-white p-6">
                      <h3 className="mb-4 text-sm font-semibold text-[#18182F]">
                        Mode 2D Ringan
                      </h3>
                      {threeMode === "un" ? (
                        <UnCohortTrendChart
                          cohorts={unCohorts}
                          selectedId={selectedUn.id}
                          onSelectCohort={setSelectedUnId}
                        />
                      ) : threeMode === "kelas" ? (
                        <ClassDistributionChart
                          rows={classRows}
                          selectedClass={selectedClass.kelas}
                          onSelectClass={setSelectedClassId}
                        />
                      ) : threeMode === "btq" ? (
                        <BtqSubjectComparisonChart cohorts={btqCohorts} />
                      ) : threeMode === "beasiswa" ? (
                        <BeasiswaStackedChart
                          years={beasiswaYears}
                          selectedId={selectedBeasiswa.id}
                          onSelectYear={setSelectedBeasiswaId}
                        />
                      ) : threeMode === "intake" ? (
                        <IntakeGrowthChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      ) : (
                        <GenderCompositionChart
                          periods={periods}
                          selectedId={selectedPeriod.id}
                          onSelectPeriod={setSelectedPeriodId}
                        />
                      )}
                    </div>
                  ) : (
                    <DapodikThreeStage
                      periods={periods}
                      intakeYears={intakeYears}
                      beasiswaYears={beasiswaYears}
                      btqCohorts={btqCohorts}
                      unCohorts={unCohorts}
                      classRows={classRows}
                      selectedId={selectedPeriod.id}
                      selectedIntakeId={selectedIntake.id}
                      selectedBeasiswaId={selectedBeasiswa.id}
                      selectedBtqId={selectedBtq.id}
                      selectedUnId={selectedUn.id}
                      selectedClassId={selectedClass.kelas}
                      onSelectPeriod={setSelectedPeriodId}
                      onSelectIntake={setSelectedIntakeId}
                      onSelectBeasiswa={setSelectedBeasiswaId}
                      onSelectBtq={setSelectedBtqId}
                      onSelectUn={setSelectedUnId}
                      onSelectClass={setSelectedClassId}
                      mode={threeMode}
                      preset={cameraPreset}
                    />
                  )}

                  {/* Quick Selector Strip */}
                  {threeMode === "un" ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Tahun UN:
                      </span>
                      {unCohorts.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedUnId(item.id)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            item.id === selectedUn.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.tahunAjaran}
                        </button>
                      ))}
                    </div>
                  ) : threeMode === "kelas" ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Kelas (2024/2025):
                      </span>
                      {classRows.map((item) => (
                        <button
                          key={item.kelas}
                          type="button"
                          onClick={() => setSelectedClassId(item.kelas)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            item.kelas === selectedClass.kelas
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.kelas}
                        </button>
                      ))}
                    </div>
                  ) : threeMode === "btq" ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Angkatan BTQ:
                      </span>
                      {btqCohorts.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedBtqId(item.id)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            item.id === selectedBtq.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.angkatan} ({item.tahun})
                        </button>
                      ))}
                    </div>
                  ) : threeMode === "beasiswa" ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Tahun Beasiswa:
                      </span>
                      {beasiswaYears.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedBeasiswaId(item.id)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                            item.id === selectedBeasiswa.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.tahun}
                        </button>
                      ))}
                    </div>
                  ) : threeMode === "intake" ? (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Tahun Masuk:
                      </span>
                      {intakeYears.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedIntakeId(item.id)}
                          className={`rounded-md px-2 py-1 font-mono text-[11px] transition-colors ${
                            item.id === selectedIntake.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.shortLabel}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-3">
                      <span className="mr-1 text-[11px] font-medium text-[#525470]">
                        Pilih Periode:
                      </span>
                      {periods.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedPeriodId(item.id)}
                          className={`rounded-md px-2 py-1 font-mono text-[11px] transition-colors ${
                            item.id === selectedPeriod.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-[#F4F5FC] text-[#525470] hover:bg-[#E8EAF7]"
                          }`}
                        >
                          {item.shortLabel}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right Inspector HUD */}
                {threeMode === "un" ? (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Nilai UN / UAS Kelas VI
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          TP {selectedUn.tahunAjaran}
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          {selectedUn.jumlahPeserta} peserta · {selectedUn.jumlahMapel} mata pelajaran
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Rata-rata Kelas VI</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedUn.rataRata.toFixed(2)}
                          </span>
                        </div>
                        <p className="mt-1.5 font-mono text-xs text-[#525470] tabular-nums">
                          Tertinggi {selectedUn.nilaiTertinggi.toFixed(2)} · Terendah{" "}
                          {selectedUn.nilaiTerendah.toFixed(2)}
                        </p>
                      </div>

                      <div className="max-h-[195px] space-y-1.5 overflow-y-auto pr-1">
                        {Object.entries(selectedUn.subjects).map(([k, s]) => (
                          <div
                            key={k}
                            className="flex items-center justify-between rounded-lg border border-slate-200/80 px-3 py-1.5 text-xs"
                          >
                            <span className="font-medium text-[#18182F]">{s.label}</span>
                            <span className="font-mono font-semibold text-[#5B3DF5] tabular-nums">
                              {s.avg.toFixed(1)}{" "}
                              <span className="font-normal text-[#8386A3]">
                                ({s.min}–{s.max})
                              </span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {unData.sourceFile}.
                    </p>
                  </aside>
                ) : threeMode === "kelas" ? (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Kelas (TP 2024/2025)
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          {selectedClass.kelas}
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          Porsi {selectedClass.sharePct}% dari {keadaanSummary.totalLatestStudents} siswa
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Jumlah Siswa</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedClass.total}
                          </span>
                        </div>
                        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                          <div
                            className="h-full bg-[#4796F8]"
                            style={{
                              width: `${(selectedClass.laki / Math.max(1, selectedClass.total)) * 100}%`,
                            }}
                          />
                          <div
                            className="h-full bg-[#F44E77]"
                            style={{
                              width: `${(selectedClass.perempuan / Math.max(1, selectedClass.total)) * 100}%`,
                            }}
                          />
                        </div>
                        <div className="mt-2.5 flex items-center justify-between font-mono text-xs tabular-nums">
                          <span className="text-[#2873D9]">
                            Laki-laki: {selectedClass.laki}
                          </span>
                          <span className="text-[#D93660]">
                            Perempuan: {selectedClass.perempuan}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {keadaanSiswaData.sourceFile} (Juli–Desember 2024).
                    </p>
                  </aside>
                ) : threeMode === "btq" ? (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Kelulusan &amp; Nilai BTQ
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          {selectedBtq.angkatan} ({selectedBtq.tahun})
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          Tanggal terbit sertifikat: {selectedBtq.tanggal}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Jumlah Lulusan</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedBtq.jumlahLulusan}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#525470]">
                          {selectedBtq.rataRataUmum !== null
                            ? `Rata-rata Muatan Lokal: ${selectedBtq.rataRataUmum.toFixed(1)} · ${selectedBtq.predikatDistribusi?.mumtazPct}% Mumtaz ≥90`
                            : "Sertifikat BTQ tanpa rincian nilai numerik pada PDF"}
                        </p>
                      </div>

                      {selectedBtq.subjects && (
                        <div className="space-y-2">
                          {Object.entries(selectedBtq.subjects).map(([k, s]) => (
                            <div
                              key={k}
                              className="flex items-center justify-between rounded-lg border border-slate-200/80 px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-[#18182F]">{s.label}</span>
                              <span className="font-mono font-semibold text-[#5B3DF5] tabular-nums">
                                {s.avg.toFixed(1)}{" "}
                                <span className="font-normal text-[#8386A3]">
                                  ({s.min}–{s.max})
                                </span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {btqData.sourceFile}.
                    </p>
                  </aside>
                ) : threeMode === "beasiswa" ? (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Beasiswa
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          Tahun {selectedBeasiswa.tahun}
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          {selectedBeasiswa.yoyPct !== null
                            ? `${selectedBeasiswa.yoyPct >= 0 ? "+" : ""}${selectedBeasiswa.yoyPct}% (${selectedBeasiswa.yoyDelta! >= 0 ? "+" : ""}${selectedBeasiswa.yoyDelta} anak) dibanding tahun sebelumnya`
                            : "Tahun awal pencatatan beasiswa"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Total Penerima</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedBeasiswa.total}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#525470]">
                          Porsi {selectedBeasiswa.sharePct}% dari total{" "}
                          {beasiswaSummary.totalPenerima} penerima (2018–2024)
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">PIP</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#5B3DF5] tabular-nums">
                            {selectedBeasiswa.pip}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">Tahfidz</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#4796F8] tabular-nums">
                            {selectedBeasiswa.tahfidz}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">BAZNAS</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#F44E77] tabular-nums">
                            {selectedBeasiswa.baznas}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">SPM</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#18182F] tabular-nums">
                            {selectedBeasiswa.spm}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {beasiswaData.sourceFile}.
                    </p>
                  </aside>
                ) : threeMode === "intake" ? (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Siswa Masuk
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          Tahun Ajaran {selectedIntake.tahunAjaran}
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          {selectedIntake.yoyPct !== null
                            ? `${selectedIntake.yoyPct >= 0 ? "+" : ""}${selectedIntake.yoyPct}% (${selectedIntake.yoyDelta! >= 0 ? "+" : ""}${selectedIntake.yoyDelta} siswa) dibanding tahun sebelumnya`
                            : "Tahun awal pencatatan penerimaan"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Total Siswa Masuk</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedIntake.total}
                          </span>
                        </div>

                        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                          <div
                            className="h-full bg-[#4796F8]"
                            style={{ width: `${selectedIntake.lakiPct}%` }}
                          />
                          <div
                            className="h-full bg-[#F44E77]"
                            style={{ width: `${selectedIntake.perempuanPct}%` }}
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-mono text-[#2873D9] tabular-nums">
                            L: {selectedIntake.laki} ({selectedIntake.lakiPct}%)
                          </span>
                          <span className="font-mono text-[#D93660] tabular-nums">
                            P: {selectedIntake.perempuan} ({selectedIntake.perempuanPct}%)
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">Porsi 10 Tahun</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#5B3DF5] tabular-nums">
                            {selectedIntake.shareOf10YearPct}%
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#525470]">
                            dari {intakeSummary.totalMasuk} siswa
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">Rasio vs Puncak</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#18182F] tabular-nums">
                            {selectedIntake.vsPeakPct}%
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#525470]">
                            Puncak {intakeSummary.peakYear.total} ({intakeSummary.peakYear.shortLabel})
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {siswaMasukData.sourceFile}.
                    </p>
                  </aside>
                ) : (
                  <aside className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-4">
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs font-medium text-[#5B3DF5]">
                          Inspektor Periode Terpilih
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-[#18182F]">
                          {selectedPeriod.period}
                        </h3>
                        <p className="mt-1 text-xs text-[#8386A3]">
                          {prevSelectedPeriod
                            ? `${pdDeltaFromPrev >= 0 ? "+" : ""}${pdDeltaFromPrev} siswa dibanding ${prevSelectedPeriod.period}`
                            : "Periode awal pencatatan pada Lampiran 003"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-[#525470]">Total Peserta Didik</span>
                          <span className="font-mono text-3xl font-semibold text-[#18182F] tabular-nums">
                            {selectedPeriod.pd.total}
                          </span>
                        </div>

                        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                          <div
                            className="h-full bg-[#4796F8]"
                            style={{ width: `${malePercent}%` }}
                          />
                          <div
                            className="h-full bg-[#F44E77]"
                            style={{ width: `${femalePercent}%` }}
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-mono text-[#2873D9] tabular-nums">
                            Laki-laki: {selectedPeriod.pd.laki} ({malePercent}%)
                          </span>
                          <span className="font-mono text-[#D93660] tabular-nums">
                            Perempuan: {selectedPeriod.pd.perempuan} ({femalePercent}%)
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">Guru</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#5B3DF5] tabular-nums">
                            {selectedPeriod.guru.total}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#525470] tabular-nums">
                            L {selectedPeriod.guru.laki} · P {selectedPeriod.guru.perempuan}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 p-3.5">
                          <p className="text-[11px] text-[#8386A3]">Tendik</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#18182F] tabular-nums">
                            {selectedPeriod.tendik.total}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#525470] tabular-nums">
                            L {selectedPeriod.tendik.laki} · P {selectedPeriod.tendik.perempuan}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-xl border border-slate-200/80 px-4 py-3 text-xs">
                        <span className="text-[#525470]">Total PTK &amp; Rasio PD:Guru</span>
                        <span className="font-mono font-semibold text-[#18182F] tabular-nums">
                          {selectedPeriod.ptk.total} PTK · 1 :{" "}
                          {selectedPeriod.rasioPdPerGuru.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-[#8386A3]">
                      Sumber: {dapodikData.sourceFile}.
                    </p>
                  </aside>
                )}
              </div>
            </motion.section>
          )}

          {/* SLIDE 03: SISWA & MUTASI (SUB-TABS: MASUK | KELAS 1-6 | MUTASI) */}
          {activeSlide === "students" && (
            <motion.section
              key="students"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              {/* Sub-tab Strip + View Mode Toggle */}
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "intake", label: "Siswa Masuk (10 Tahun)" },
                      { id: "kelas", label: "Sebaran Kelas 1–6 & Histori" },
                      { id: "mutasi", label: "Mutasi Murid (2015–2025)" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStudentTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        studentTab === tab.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {studentTab === "intake" && (
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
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

              {studentTab === "intake" && (
                <div className="space-y-5">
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

                  {intakeView === "chart" ? (
                    <div className="grid gap-6 lg:grid-cols-12">
                      <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5 lg:col-span-7">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tren Siswa Masuk &amp; Persentase Pertumbuhan Tahunan (YoY %)
                        </h3>
                        <IntakeGrowthChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      </div>
                      <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5 lg:col-span-5">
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
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                        Matriks Rekapitulasi Siswa Masuk (2015–2025)
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[#8386A3]">
                              <th className="py-2 pr-4 font-medium">Tahun Ajaran</th>
                              <th className="px-3 py-2 text-right font-medium">Laki-laki</th>
                              <th className="px-3 py-2 text-right font-medium">Perempuan</th>
                              <th className="px-3 py-2 text-right font-medium">Total</th>
                              <th className="px-3 py-2 text-right font-medium">L (%)</th>
                              <th className="px-3 py-2 text-right font-medium">P (%)</th>
                              <th className="px-3 py-2 text-right font-medium">YoY (%)</th>
                              <th className="px-3 py-2 text-right font-medium">Porsi 10 Thn</th>
                              <th className="pl-3 py-2 text-right font-medium">vs Puncak</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {intakeYears.map((row) => (
                              <tr
                                key={row.id}
                                onClick={() => setSelectedIntakeId(row.id)}
                                className={`cursor-pointer transition-colors ${
                                  row.id === selectedIntake.id
                                    ? "bg-[#F4F2FF] font-medium"
                                    : "hover:bg-[#F7F8FC]"
                                }`}
                              >
                                <td className="py-2 pr-4 text-[#18182F]">{row.tahunAjaran}</td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#2873D9]">
                                  {row.laki}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#D93660]">
                                  {row.perempuan}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-[#5B3DF5]">
                                  {row.total}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                  {row.lakiPct.toFixed(1)}%
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                  {row.perempuanPct.toFixed(1)}%
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums">
                                  {row.yoyPct === null ? (
                                    <span className="text-[#8386A3]">—</span>
                                  ) : (
                                    <span
                                      className={
                                        row.yoyPct >= 0 ? "text-[#2873D9]" : "text-[#D93660]"
                                      }
                                    >
                                      {row.yoyPct >= 0 ? "+" : ""}
                                      {row.yoyPct.toFixed(1)}%
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                  {row.shareOf10YearPct.toFixed(1)}%
                                </td>
                                <td className="pl-3 py-2 text-right font-mono tabular-nums text-[#18182F]">
                                  {row.vsPeakPct.toFixed(1)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {studentTab === "kelas" && (
                <div className="space-y-5">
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

                  <div className="grid gap-6 lg:grid-cols-12">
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
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                        Histori Keadaan Murid (2015–2025) · Juli / Des / Juni
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[#8386A3]">
                              <th className="py-2 pr-3 font-medium">Tahun Ajaran</th>
                              <th className="px-3 py-2 text-right font-medium">Juli (L/P)</th>
                              <th className="px-3 py-2 text-right font-medium">Total Juli</th>
                              <th className="px-3 py-2 text-right font-medium">Total Des</th>
                              <th className="pl-3 py-2 text-right font-medium">Akhir Juni</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {keadaanSiswaData.yearlyHistory.map((row) => (
                              <tr key={row.id} className="hover:bg-[#F7F8FC]">
                                <td className="py-2 pr-3 font-medium text-[#18182F]">
                                  {row.tahunAjaran}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                  {row.juli.laki} / {row.juli.perempuan}
                                </td>
                                <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums text-[#5B3DF5]">
                                  {row.juli.total}
                                </td>
                                <td className="px-3 py-2 text-right font-mono tabular-nums text-[#18182F]">
                                  {row.desember.total}
                                </td>
                                <td className="pl-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                  {row.akhirTahun ? row.akhirTahun.total : "Sem. 1"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {studentTab === "mutasi" && (
                <div className="space-y-5">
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
                        label: "Mutasi 2024/2025 (Sem. 1)",
                        value:
                          keadaanSiswaData.mutasiYears[
                            keadaanSiswaData.mutasiYears.length - 1
                          ].total,
                        sub: "2 siswa laki-laki (Jul & Ags)",
                        accent: "#F44E77",
                      },
                    ]}
                  />

                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-6">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Tren Mutasi Murid per Tahun (2015–2025)
                      </h3>
                      <p className="text-xs text-[#8386A3]">
                        Sumber: {keadaanSiswaData.sourceFile} (L + P)
                      </p>
                      <MutasiYearlyChart rows={keadaanSiswaData.mutasiYears} />
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-6">
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                        Audit Tabel Mutasi &amp; Catatan Konsistensi Excel
                      </h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[#8386A3]">
                              <th className="py-2 pr-3 font-medium">Tahun Ajaran</th>
                              <th className="px-2 py-2 text-right font-medium">LK</th>
                              <th className="px-2 py-2 text-right font-medium">PR</th>
                              <th className="px-2 py-2 text-right font-medium">Total</th>
                              <th className="pl-3 py-2 font-medium">Catatan Audit</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {keadaanSiswaData.mutasiYears.map((m) => (
                              <tr key={m.id} className="hover:bg-[#F7F8FC]">
                                <td className="py-2 pr-3 font-medium text-[#18182F]">
                                  {m.tahunAjaran}
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-[#2873D9]">
                                  {m.laki}
                                </td>
                                <td className="px-2 py-2 text-right font-mono tabular-nums text-[#D93660]">
                                  {m.perempuan}
                                </td>
                                <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums text-[#5B3DF5]">
                                  {m.total}
                                </td>
                                <td className="pl-3 py-2 text-[11px] text-[#525470]">
                                  {m.auditNote ? (
                                    <span className="rounded bg-[#FFF1F4] px-1.5 py-0.5 text-[#D93660]">
                                      {m.auditNote}
                                    </span>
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
                </div>
              )}
            </motion.section>
          )}

          {/* SLIDE 04: UN & BTQ (SUB-TABS: UN KLS 6 | BTQ) */}
          {activeSlide === "graduation" && (
            <motion.section
              key="graduation"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "un", label: "Nilai UN / UAS Kelas VI (2020–2024)" },
                      { id: "btq", label: "Sertifikasi & Nilai BTQ (Angkatan 2–4)" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGradTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        gradTab === tab.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {tab.label}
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

              {gradTab === "un" && (
                <div className="space-y-5">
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

                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-6">
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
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
                                <span className="text-[#8386A3]">
                                  (Min {s.min} – Max {s.max})
                                </span>
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F5FC]">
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
                </div>
              )}

              {gradTab === "btq" && (
                <div className="space-y-5">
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

                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5 lg:col-span-7">
                      <h3 className="mb-4 text-sm font-semibold text-[#18182F]">
                        Nilai Rata-rata 5 Mapel Muatan Lokal (A3 vs A4)
                      </h3>
                      <BtqSubjectComparisonChart cohorts={btqCohorts} />
                    </div>

                    <div className="space-y-4 lg:col-span-5">
                      <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-5">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Pertumbuhan Jumlah Lulusan BTQ
                        </h3>
                        <div className="mt-4 space-y-3">
                          {btqCohorts.map((c, idx) => {
                            const colors = ["#BDBCE4", "#4796F8", "#5B3DF5"];
                            return (
                              <div key={c.id} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-[#18182F]">
                                    {c.angkatan} ({c.tahun})
                                  </span>
                                  <span className="font-mono text-[#525470] tabular-nums">
                                    {c.jumlahLulusan} lulusan ({c.sharePct}%)
                                  </span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F4F5FC]">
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

                      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)]">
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
                                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F4F5FC]">
                                    <div
                                      style={{ width: `${d.mumtazPct}%` }}
                                      className="bg-[#5B3DF5]"
                                    />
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
                </div>
              )}
            </motion.section>
          )}

          {/* SLIDE 05: BEASISWA */}
          {activeSlide === "beasiswa" && (
            <motion.section
              key="beasiswa"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full border border-[#F44E77]/30 bg-[#FFF1F4] px-3 py-0.5 text-[11px] font-medium text-[#D93660]">
                    Program Beasiswa (2018–2024)
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-[#18182F]">
                    Distribusi Penerima &amp; Realisasi PIP
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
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

              {beasiswaView === "chart" ? (
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5 lg:col-span-7">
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
                    <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Porsi per Jenis Beasiswa (Total {beasiswaSummary.totalPenerima})
                      </h3>
                      <div className="mt-4 space-y-3">
                        {beasiswaSummary.categories.map((cat) => (
                          <div key={cat.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#18182F]">
                                {cat.label}
                              </span>
                              <span className="font-mono text-[#525470] tabular-nums">
                                {cat.total} anak ({cat.pct}%)
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${cat.pct}%`,
                                  backgroundColor: cat.color,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-[#18182F]">
                          {beasiswaData.pengusulan2024.title}
                        </h4>
                        <span className="rounded-md bg-[#F4F2FF] px-2 py-0.5 font-mono text-[11px] font-medium text-[#5B3DF5]">
                          {beasiswaData.pengusulan2024.total} Usulan
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {beasiswaData.pengusulan2024.byClass.map((k) => (
                          <div
                            key={k.kelas}
                            className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-center"
                          >
                            <div className="text-[10.5px] text-[#8386A3]">{k.kelas}</div>
                            <div className="font-mono text-sm font-semibold text-[#18182F] tabular-nums">
                              {k.jumlah}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
                  <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                    Matriks Rekapitulasi Beasiswa per Tahun (2018–2024)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[#8386A3]">
                          <th className="py-2.5 pr-4 font-medium">Tahun</th>
                          <th className="px-3 py-2.5 text-right font-medium">PIP</th>
                          <th className="px-3 py-2.5 text-right font-medium">Tahfidz</th>
                          <th className="px-3 py-2.5 text-right font-medium">BAZNAS</th>
                          <th className="px-3 py-2.5 text-right font-medium">SPM</th>
                          <th className="px-3 py-2.5 text-right font-medium">Total</th>
                          <th className="px-3 py-2.5 text-right font-medium">YoY (%)</th>
                          <th className="pl-3 py-2.5 text-right font-medium">Porsi Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {beasiswaYears.map((row) => (
                          <tr
                            key={row.id}
                            onClick={() => setSelectedBeasiswaId(row.id)}
                            className={`cursor-pointer transition-colors ${
                              row.id === selectedBeasiswa.id
                                ? "bg-[#F4F2FF] font-medium"
                                : "hover:bg-[#F7F8FC]"
                            }`}
                          >
                            <td className="py-2.5 pr-4 font-mono text-[#18182F]">
                              {row.tahun}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#5B3DF5]">
                              {row.pip}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#2873D9]">
                              {row.tahfidz}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#D93660]">
                              {row.baznas}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#525470]">
                              {row.spm}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-[#18182F]">
                              {row.total}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                              {row.yoyPct === null ? (
                                <span className="text-[#8386A3]">—</span>
                              ) : (
                                <span
                                  className={
                                    row.yoyPct >= 0 ? "text-[#2873D9]" : "text-[#D93660]"
                                  }
                                >
                                  {row.yoyPct >= 0 ? "+" : ""}
                                  {row.yoyPct.toFixed(1)}%
                                </span>
                              )}
                            </td>
                            <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-[#525470]">
                              {row.sharePct.toFixed(1)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.section>
          )}

          {/* SLIDE 06: DAPODIK & PTK */}
          {activeSlide === "dapodik-ptk" && (
            <motion.section
              key="dapodik-ptk"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "dapodik", label: "Data Resmi Dapodik (PD & Gender)" },
                      { id: "ptk", label: "Kepegawaian (PTK) & Roadmap" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDapodikTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                        dapodikTab === tab.id
                          ? "bg-[#5B3DF5] text-white"
                          : "border border-slate-200 bg-[#F7F8FC] text-[#525470] hover:text-[#18182F]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {dapodikTab === "dapodik" && (
                  <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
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

              {dapodikTab === "dapodik" && (
                dapodikView === "chart" ? (
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5">
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                        Perkembangan Peserta Didik (2019/2020 – 2024/2025)
                      </h3>
                      <StudentTrendChart
                        periods={periods}
                        selectedId={selectedPeriod.id}
                        onSelectPeriod={setSelectedPeriodId}
                      />
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FC]/60 p-5">
                      <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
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
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tabel Rekapitulasi Resmi Dapodik
                        </h3>
                        <p className="text-xs text-[#8386A3]">
                          Sumber: {dapodikData.sourceTitle}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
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
                            className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                              semesterFilter === f.id
                                ? "bg-white text-[#5B3DF5] shadow-xs"
                                : "text-[#525470] hover:text-[#18182F]"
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
                            <th className="py-2.5 pr-4 font-medium">Tahun / Semester</th>
                            <th className="px-3 py-2.5 text-right font-medium">PD (L)</th>
                            <th className="px-3 py-2.5 text-right font-medium">PD (P)</th>
                            <th className="px-3 py-2.5 text-right font-medium">Total PD</th>
                            <th className="px-3 py-2.5 text-right font-medium">Guru</th>
                            <th className="px-3 py-2.5 text-right font-medium">Tendik</th>
                            <th className="px-3 py-2.5 text-right font-medium">Total PTK</th>
                            <th className="pl-3 py-2.5 text-right font-medium">Rasio PD:Guru</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredTablePeriods.map((row) => (
                            <tr
                              key={row.id}
                              onClick={() => setSelectedPeriodId(row.id)}
                              className={`cursor-pointer transition-colors ${
                                row.id === selectedPeriod.id
                                  ? "bg-[#F4F2FF] font-medium text-[#18182F]"
                                  : "hover:bg-[#F7F8FC]"
                              }`}
                            >
                              <td className="py-2.5 pr-4 text-[#18182F]">{row.period}</td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#2873D9]">
                                {row.pd.laki}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#D93660]">
                                {row.pd.perempuan}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-[#5B3DF5]">
                                {row.pd.total}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#525470]">
                                {row.guru.total}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#525470]">
                                {row.tendik.total}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#18182F]">
                                {row.ptk.total}
                              </td>
                              <td className="pl-3 py-2 text-right font-mono tabular-nums text-[#525470]">
                                1 : {row.rasioPdPerGuru.toFixed(1)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              )}

              {dapodikTab === "ptk" && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)] lg:col-span-7">
                    <div className="mb-4">
                      <span className="rounded-md border border-[#5B3DF5]/20 bg-[#F4F2FF] px-2 py-0.5 text-[11px] font-medium text-[#5B3DF5]">
                        Baseline Kepegawaian (Lampiran 003)
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-[#18182F]">
                        Perkembangan Guru, Tendik &amp; Rasio Bimbingan
                      </h3>
                      <p className="text-xs text-[#8386A3]">
                        Histori Dapodik 2019–2025
                      </p>
                    </div>

                    <StaffingRatioChart
                      periods={periods}
                      selectedId={selectedPeriod.id}
                      onSelectPeriod={setSelectedPeriodId}
                    />
                  </div>

                  <div className="space-y-4 lg:col-span-5">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_2px_12px_rgba(24,24,47,0.03)]">
                      <h3 className="text-base font-semibold text-[#18182F]">
                        Status Sinkronisasi Modul Data
                      </h3>

                      <div className="mt-4 space-y-2.5">
                        {UPCOMING_MODULES.map((mod) => {
                          const partial = mod.status === "Tersedia (Parsial)";
                          return (
                            <div
                              key={mod.id}
                              className="rounded-xl border border-slate-200/80 bg-[#F7F8FC] p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-medium text-[#8386A3]">
                                  {mod.group}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${
                                    partial
                                      ? "border border-[#5B3DF5]/20 bg-[#F4F2FF] text-[#5B3DF5]"
                                      : "border border-slate-200 bg-white text-[#525470]"
                                  }`}
                                >
                                  {mod.status}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[#18182F]">
                                {mod.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#525470]">
                                {mod.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Engineering HUD Dock (replaces website footer) */}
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
