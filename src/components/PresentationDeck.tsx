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
  ChevronDown,
  FileDown,
  FilePlus2,
  FileText,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Presentation,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  UserCog,
  X,
} from "lucide-react";
import {
  exportToPowerPointPptx,
  exportToWordDocx,
  type ExportFormatId,
  type ExportProgressState,
} from "@/lib/exportPresentationFiles";
import EngineeringPieMenu, {
  EngineeringPieIcon,
  type PieSlideItem,
} from "@/components/EngineeringPieMenu";
import {
  beasiswaData,
  btqData,
  continuousStudentData,
  dapodikData,
  getBeasiswaSummary,
  getBtqSummary,
  getContinuousSummary,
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
  type MutasiKeluarYear,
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
  MutasiKeluarChart,
  MutasiYearlyChart,
  StaffingRatioChart,
  StudentTrendChart,
  UnCohortTrendChart,
} from "@/components/EvaluationCharts";
import TacticalRoadmapBoard, {
  TacticalModuleArtwork,
  TACTICAL_MODULES,
} from "@/components/TacticalRoadmapBoard";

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
  { id: "intake-mutasi", code: "02", shortLabel: "Masuk & Mutasi", title: "Siswa Masuk & Mutasi (2015–2027)" },
  { id: "kelas-dapodik", code: "03", shortLabel: "Kelas & Dapodik", title: "Sebaran Kelas 1–6 & Dapodik PD (16 Sem)" },
  { id: "graduation", code: "04", shortLabel: "UN & BTQ", title: "Kelulusan UN Kelas VI & BTQ" },
  { id: "beasiswa", code: "05", shortLabel: "Beasiswa", title: "Program Beasiswa (2018–2024)" },
  { id: "ptk", code: "06", shortLabel: "PTK & Roadmap", title: "Kepegawaian (PTK) & Roadmap" },
  { id: "conclusion", code: "07", shortLabel: "Kesimpulan", title: "Kesimpulan Komprehensif & Evaluasi Ilmiah" },
  { id: "roadmap", code: "08", shortLabel: "Solusi Taktis", title: "Tahapan Harapan Evaluasi & Solusi Taktis" },
] as const;

type SlideId = (typeof SLIDES)[number]["id"];
type VisualMode = "3d" | "2d";
type IntakeMutasiSubTab = "intake" | "mutasi" | "mutasiKeluar";
type KelasDapodikSubTab = "kelas" | "dapodik";
type GradSubTab = "un" | "btq";
type PanelViewMode = "chart" | "table";

/** High-contrast black-ink factual condition banner rendered above every diagram. */
function ActualConditionBanner({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-slate-300/90 bg-white px-3.5 py-2 text-[11.5px] leading-snug text-black shadow-xs">
      <span className="mr-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-black">
        Keadaan Sebenarnya:
      </span>
      <span className="font-medium text-black">{text}</span>
    </div>
  );
}

/** Executive conclusion card stacked at the bottom of the right column. */
function SlideConclusion({
  code,
  text,
}: {
  code: string;
  text: string;
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-[#5B3DF5]/25 bg-[#F4F2FF]/75 px-3.5 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex shrink-0 items-center rounded bg-[#5B3DF5] px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wider text-white">
          KESIMPULAN {code}
        </span>
        <span className="font-mono text-[9.5px] uppercase tracking-wider text-[#5B3DF5]/80">
          Sintesis
        </span>
      </div>
      <p className="text-[11.5px] leading-relaxed text-[#18182F]">{text}</p>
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
  const tp2627ClassRows = continuousStudentData.tp2627ByClass;
  const mutasiKeluarYears = continuousStudentData.mutasiKeluarYears;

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
  const continuousSummary = useMemo(
    () => getContinuousSummary(continuousStudentData),
    []
  );

  const [activeSlide, setActiveSlide] = useState<SlideId>("overview");
  const [visualMode, setVisualMode] = useState<VisualMode>("3d");

  const [intakeMutasiTab, setIntakeMutasiTab] =
    useState<IntakeMutasiSubTab>("intake");
  const [kelasDapodikTab, setKelasDapodikTab] =
    useState<KelasDapodikSubTab>("kelas");
  const [kelasYear, setKelasYear] = useState<"2627" | "2425">("2627");
  const [gradTab, setGradTab] = useState<GradSubTab>("un");

  const activeClassRows = useMemo(
    () => (kelasYear === "2627" ? tp2627ClassRows : classRows),
    [kelasYear, tp2627ClassRows, classRows]
  );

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
  const [selectedMutasiKeluarId, setSelectedMutasiKeluarId] = useState<string>(
    mutasiKeluarYears[mutasiKeluarYears.length - 1]?.id ?? "2026-2027"
  );
  const [selectedBeasiswaId, setSelectedBeasiswaId] = useState<string>(
    beasiswaSummary.latest.id
  );
  const [selectedBtqId, setSelectedBtqId] = useState<string>(
    btqSummary.latest.id
  );
  const [selectedUnId, setSelectedUnId] = useState<string>(unSummary.latest.id);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    tp2627ClassRows[0]?.kelas ?? classRows[0]?.kelas ?? "Kelas 1"
  );
  const [selectedSintesisId, setSelectedSintesisId] = useState<string>("Y2");
  const [selectedSolusiId, setSelectedSolusiId] = useState<string>("ppdb");
  const [sintesisInspectorTab, setSintesisInspectorTab] = useState<
    "variabel" | "konteks" | "harapan"
  >("variabel");

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState<boolean>(false);
  const [createFileOpen, setCreateFileOpen] = useState<boolean>(false);
  const [exportState, setExportState] = useState<ExportProgressState | null>(
    null
  );
  const [lastExportedFile, setLastExportedFile] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [pieOpen, setPieOpen] = useState<boolean>(false);
  const [pieAnchor, setPieAnchor] = useState<{ x: number; y: number } | null>(
    null
  );

  const handleExportFile = useCallback(
    async (format: ExportFormatId) => {
      if (exportState && exportState.progress < 100) return;
      setExportError(null);
      setLastExportedFile(null);

      try {
        if (format === "pdf") {
          setExportState({
            format: "pdf",
            progress: 28,
            stage: "Menyiapkan tata letak cetak PDF...",
          });
          await new Promise((r) => setTimeout(r, 220));
          setExportState({
            format: "pdf",
            progress: 72,
            stage: "Mengoptimalkan kanvas presentasi PDF...",
          });
          await new Promise((r) => setTimeout(r, 220));
          setExportState({
            format: "pdf",
            progress: 100,
            stage: "Dialog Cetak / Simpan PDF siap",
          });
          setLastExportedFile("Evaluasi-Yayasan-Miftahul-Huda-Padang.pdf");
          await new Promise((r) => setTimeout(r, 240));
          setDisplayMenuOpen(false);
          window.print();
          return;
        }

        if (format === "docx") {
          const filename = await exportToWordDocx((state) =>
            setExportState(state)
          );
          setLastExportedFile(filename);
          return;
        }

        if (format === "pptx") {
          const filename = await exportToPowerPointPptx((state) =>
            setExportState(state)
          );
          setLastExportedFile(filename);
        }
      } catch (err) {
        console.error("Export file gagal:", err);
        setExportError(
          err instanceof Error ? err.message : "Gagal mengekspor berkas."
        );
        setExportState(null);
      }
    },
    [exportState]
  );

  const activeSlideIndex = SLIDES.findIndex((s) => s.id === activeSlide);

  const pieSlides: PieSlideItem[] = useMemo(
    () => [
      { ...SLIDES[0], metric: `${summary.latest.pd.total} PD` },
      {
        ...SLIDES[1],
        metric: `${intakeSummary.totalMasuk} · ${continuousSummary.totalKeluar} Klr`,
      },
      { ...SLIDES[2], metric: `6 Kls · ${periods.length} Sem` },
      {
        ...SLIDES[3],
        metric: `${unSummary.totalPeserta} · ${btqSummary.totalLulusan}`,
      },
      { ...SLIDES[4], metric: `${beasiswaSummary.totalPenerima} Anak` },
      { ...SLIDES[5], metric: `${summary.latest.ptk.total} PTK` },
      { ...SLIDES[6], metric: "7 Sumber · Ilmiah" },
      { ...SLIDES[7], metric: `${TACTICAL_MODULES.length} Modul Solusi` },
    ],
    [
      periods.length,
      summary.latest.pd.total,
      summary.latest.ptk.total,
      intakeSummary.totalMasuk,
      continuousSummary.totalKeluar,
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
  const selectedMutasiKeluar: MutasiKeluarYear = useMemo(
    () =>
      mutasiKeluarYears.find((m) => m.id === selectedMutasiKeluarId) ??
      mutasiKeluarYears[mutasiKeluarYears.length - 1],
    [mutasiKeluarYears, selectedMutasiKeluarId]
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
    () => activeClassRows.find((c) => c.kelas === selectedClassId) ?? activeClassRows[0],
    [activeClassRows, selectedClassId]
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
        setDisplayMenuOpen(false);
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

  const activeConditionText = useMemo(() => {
    if (activeSlide === "overview") {
      return `Pada ${selectedPeriod.period}, tercatat ${selectedPeriod.pd.total} peserta didik aktif (${selectedPeriod.pd.laki} L / ${selectedPeriod.pd.perempuan} P) bersama ${selectedPeriod.guru.total} guru dan ${selectedPeriod.tendik.total} tendik (total ${selectedPeriod.pd.total + selectedPeriod.ptk.total} civitas · rasio 1:${selectedPeriod.rasioPdPerGuru.toFixed(1)}).`;
    }
    if (activeSlide === "intake-mutasi") {
      if (intakeMutasiTab === "intake") {
        return `Pada TP ${selectedIntake.tahunAjaran}, masuk ${selectedIntake.total} siswa baru (${selectedIntake.laki} L / ${selectedIntake.perempuan} P) — menyumbang ${selectedIntake.shareOf10YearPct}% dari ${intakeSummary.totalMasuk} siswa 10 tahun (${selectedIntake.vsPeakPct}% dari puncak ${intakeSummary.peakYear.total} siswa${selectedIntake.yoyPct !== null ? `; perubahan ${selectedIntake.yoyPct >= 0 ? "+" : ""}${selectedIntake.yoyPct}% YoY` : "; tahun awal baseline"}).`;
      }
      if (intakeMutasiTab === "mutasi") {
        return `Pada TP ${selectedMutasi.tahunAjaran}, terjadi ${selectedMutasi.total} mutasi murid (${selectedMutasi.laki} LK / ${selectedMutasi.perempuan} PR)${selectedMutasi.auditNote ? ` · Catatan audit: ${selectedMutasi.auditNote}` : " · Sinkron dengan rekap tahunan sekolah"}.`;
      }
      return `Pada TP ${selectedMutasiKeluar.tahunAjaran}, tercatat ${selectedMutasiKeluar.total} siswa keluar (${selectedMutasiKeluar.ganjil} Ganjil, ${selectedMutasiKeluar.genap} Genap · ${selectedMutasiKeluar.laki} L / ${selectedMutasiKeluar.perempuan} P; alasan: ${selectedMutasiKeluar.reasons.mutasi} mutasi, ${selectedMutasiKeluar.reasons.dikeluarkan} dikeluarkan${selectedMutasiKeluar.reasons.putusSekolah > 0 ? `, ${selectedMutasiKeluar.reasons.putusSekolah} putus sekolah` : ""}).`;
    }
    if (activeSlide === "kelas-dapodik") {
      if (kelasDapodikTab === "kelas") {
        const denom =
          kelasYear === "2627"
            ? continuousStudentData.tp2627Summary.total
            : keadaanSummary.totalLatestStudents;
        const rombelName =
          "rombel" in selectedClass && selectedClass.rombel
            ? ` (${selectedClass.rombel})`
            : "";
        return `Pada ${selectedClass.kelas}${rombelName} TP ${kelasYear === "2627" ? "2026/2027" : "2024/2025"}, terdapat ${selectedClass.total} siswa aktif (${selectedClass.laki} L / ${selectedClass.perempuan} P), setara ${selectedClass.sharePct}% dari ${denom} total siswa.`;
      }
      return `Pada Dapodik ${selectedPeriod.period}, jumlah peserta didik tercatat ${selectedPeriod.pd.total} anak (${selectedPeriod.pd.laki} L / ${selectedPeriod.pd.perempuan} P · ${prevSelectedPeriod ? `${pdDeltaFromPrev >= 0 ? "+" : ""}${pdDeltaFromPrev} siswa dibanding ${prevSelectedPeriod.shortLabel}` : "periode baseline awal"}) dengan ${selectedPeriod.ptk.total} PTK.`;
    }
    if (activeSlide === "graduation") {
      if (gradTab === "un") {
        return `Pada ujian TP ${selectedUn.tahunAjaran}, ${selectedUn.jumlahPeserta} siswa Kelas VI meraih rata-rata ${selectedUn.rataRata.toFixed(2)} di ${selectedUn.jumlahMapel} mapel (nilai ${selectedUn.nilaiTerendah}–${selectedUn.nilaiTertinggi}${selectedUn.yoyDelta !== null ? `; ${selectedUn.yoyDelta >= 0 ? "+" : ""}${selectedUn.yoyDelta.toFixed(2)} YoY` : ""}).`;
      }
      return `Pada sertifikasi ${selectedBtq.angkatan} (${selectedBtq.tahun}), sebanyak ${selectedBtq.jumlahLulusan} siswa dinyatakan lulus BTQ${selectedBtq.rataRataUmum !== null ? ` dengan rata-rata nilai ${selectedBtq.rataRataUmum.toFixed(1)} dan ${selectedBtq.predikatDistribusi?.mumtazPct}% berpredikat Mumtaz (≥90)` : " (data sertifikat kelulusan resmi)"}.`;
    }
    if (activeSlide === "beasiswa") {
      return `Pada tahun ${selectedBeasiswa.tahun}, tersalur ${selectedBeasiswa.total} beasiswa (${selectedBeasiswa.pip} PIP, ${selectedBeasiswa.tahfidz} Tahfidz, ${selectedBeasiswa.baznas} BAZNAS, ${selectedBeasiswa.spm} SPM) atau ${selectedBeasiswa.sharePct}% dari total ${beasiswaSummary.totalPenerima} penerima 7 tahun${selectedBeasiswa.yoyPct !== null ? ` (${selectedBeasiswa.yoyPct >= 0 ? "+" : ""}${selectedBeasiswa.yoyPct}% YoY)` : ""}.`;
    }
    if (activeSlide === "ptk") {
      return `Pada ${selectedPeriod.period}, unit memiliki ${selectedPeriod.ptk.total} PTK (${selectedPeriod.guru.total} Guru: ${selectedPeriod.guru.laki}L/${selectedPeriod.guru.perempuan}P · ${selectedPeriod.tendik.total} Tendik: ${selectedPeriod.tendik.laki}L/${selectedPeriod.tendik.perempuan}P) dengan rasio bimbingan ideal 1 : ${selectedPeriod.rasioPdPerGuru.toFixed(1)}.`;
    }
    if (activeSlide === "conclusion") {
      const varMap: Record<string, string> = {
        X1: `Variabel X₁ (PPDB): Total ${intakeSummary.totalMasuk} siswa baru 10 tahun (${intakeSummary.avgPerYear}/thn), terkini turun ke ${intakeSummary.latest.total} di 24/25 (${intakeSummary.dropFromPeakPct}% dari puncak 28).`,
        X2: `Variabel X₂ (Mutasi Keluar): Total ${continuousSummary.totalKeluar} keluar 2018–2027 (74.7% Semester Ganjil), kini membaik turun ke 3 (25/26) dan ${continuousSummary.latestKeluar.total} (26/27).`,
        X3: `Variabel X₃ (PTK): Stabil ${summary.latest.ptk.total} personel (${summary.latest.guru.total} Guru · ${summary.latest.tendik.total} Tendik) sepanjang ${periods.length} semester dengan rasio ideal 1:${summary.latest.rasioPdPerGuru.toFixed(1)}.`,
        X4: `Variabel X₄ (Beasiswa): Total ${beasiswaSummary.totalPenerima} penerima (PIP 51.9%), puncak 30 anak di 2024; realisasi PIP 2024 baru ${beasiswaSummary.latest.pip}/${beasiswaData.pengusulan2024.total} usulan.`,
        Y1: `Variabel Y₁ (Populasi Aktif): ${summary.latest.pd.total} PD pada ${summary.latest.period} dan ${continuousStudentData.tp2627Summary.total} PD seimbang 40L/40P di 6 rombel TP 26/27 S1.`,
        Y2: `Variabel Y₂ (Mutu UN & BTQ): BTQ A4 melonjak ke ${btqSummary.latest.rataRataUmum?.toFixed(1)} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz), sementara rerata UN ${unSummary.latest.rataRata.toFixed(2)} perlu penguatan Matematika/B. Indo.`,
      };
      return varMap[selectedSintesisId] ?? varMap.Y2;
    }
    const activeSolusi =
      TACTICAL_MODULES.find((m) => m.id === selectedSolusiId) ?? TACTICAL_MODULES[0];
    return `Modul ${activeSolusi.code} (${activeSolusi.title}): ${activeSolusi.evaluation} Target harapan: ${activeSolusi.targetKpi}.`;
  }, [
    activeSlide,
    intakeMutasiTab,
    kelasDapodikTab,
    kelasYear,
    gradTab,
    selectedPeriod,
    prevSelectedPeriod,
    pdDeltaFromPrev,
    selectedIntake,
    intakeSummary,
    selectedMutasi,
    selectedMutasiKeluar,
    selectedClass,
    keadaanSummary,
    selectedUn,
    selectedBtq,
    selectedBeasiswa,
    beasiswaSummary,
    periods.length,
    summary,
    continuousSummary,
    btqSummary,
    unSummary,
    selectedSintesisId,
    selectedSolusiId,
  ]);

  const renderThreeViewport = (
    mode: ThreeMetricMode,
    selectorStrip: React.ReactNode,
    inspector: React.ReactNode,
    conclusion: { code: string; text: string },
    extraControls?: React.ReactNode
  ) => (
    <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="flex min-w-0 flex-col justify-between gap-2">
        {extraControls && (
          <div className="flex flex-wrap items-center gap-1.5">
            {extraControls}
          </div>
        )}

        <ActualConditionBanner text={activeConditionText} />

        <DapodikThreeStage
          periods={periods}
          intakeYears={intakeYears}
          mutasiRows={mutasiYears}
          mutasiKeluarRows={mutasiKeluarYears}
          beasiswaYears={beasiswaYears}
          btqCohorts={btqCohorts}
          unCohorts={unCohorts}
          classRows={activeClassRows}
          selectedId={selectedPeriod.id}
          selectedIntakeId={selectedIntake.id}
          selectedMutasiId={selectedMutasi.id}
          selectedMutasiKeluarId={selectedMutasiKeluar.id}
          selectedBeasiswaId={selectedBeasiswa.id}
          selectedBtqId={selectedBtq.id}
          selectedUnId={selectedUn.id}
          selectedClassId={selectedClass.kelas}
          onSelectPeriod={setSelectedPeriodId}
          onSelectIntake={setSelectedIntakeId}
          onSelectMutasi={setSelectedMutasiId}
          onSelectMutasiKeluar={setSelectedMutasiKeluarId}
          onSelectBeasiswa={setSelectedBeasiswaId}
          onSelectBtq={setSelectedBtqId}
          onSelectUn={setSelectedUnId}
          onSelectClass={setSelectedClassId}
          selectedSintesisId={selectedSintesisId}
          onSelectSintesis={setSelectedSintesisId}
          selectedSolusiId={selectedSolusiId}
          onSelectSolusi={setSelectedSolusiId}
          mode={mode}
          preset={cameraPreset}
          autoRotate={autoRotate3D}
          heightClass="h-[415px]"
        />

        {selectorStrip}
      </div>

      <div className="flex flex-col gap-3">
        <aside className="flex flex-1 flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-4">
          {inspector}
        </aside>
        <SlideConclusion code={conclusion.code} text={conclusion.text} />
      </div>
    </div>
  );

  const renderTwoColumn2D = (
    leftVisual: React.ReactNode,
    rightPanel: React.ReactNode,
    conclusion: { code: string; text: string }
  ) => (
    <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <div className="min-w-0 flex flex-col gap-2.5">
        <ActualConditionBanner text={activeConditionText} />
        {leftVisual}
      </div>
      <div className="flex flex-col gap-3">
        <aside className="flex-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/55 p-4">
          {rightPanel}
        </aside>
        <SlideConclusion code={conclusion.code} text={conclusion.text} />
      </div>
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
        {selectedPeriod.ptkAuditNote && (
          <div className="rounded-lg border border-[#F44E77]/25 bg-[#FFF1F4] px-3 py-1.5 text-[10.5px] leading-snug text-[#D93660]">
            {selectedPeriod.ptkAuditNote}
          </div>
        )}
      </div>
      <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
        Sumber: {dapodikData.sourceFile} &amp; {continuousStudentData.sourceFile}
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

        <div className="relative flex shrink-0 items-center gap-2.5">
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
            onClick={() => setDisplayMenuOpen((v) => !v)}
            aria-expanded={displayMenuOpen}
            aria-haspopup="dialog"
            title="Akun & Manajemen Tampilan Presentasi"
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
              displayMenuOpen
                ? "border-[#5B3DF5] bg-[#F4F2FF] text-[#18182F] shadow-xs"
                : "border-slate-200/90 bg-white text-[#18182F] hover:border-[#5B3DF5]/40 hover:bg-[#F7F8FC]"
            }`}
          >
            <UserCog className="h-3.5 w-3.5 text-[#5B3DF5]" strokeWidth={1.8} />
            <span className="hidden sm:inline">Manajemen Tampilan</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                visualMode === "3d"
                  ? "bg-[#5B3DF5] text-white"
                  : "bg-[#18182F] text-white"
              }`}
            >
              {visualMode}
            </span>
          </button>

          <AnimatePresence>
            {displayMenuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="fixed inset-0 z-40"
                  onClick={() => setDisplayMenuOpen(false)}
                  aria-hidden="true"
                />
                <motion.div
                  role="dialog"
                  aria-label="Akun dan Manajemen Tampilan"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  className="fixed top-12 right-4 z-50 w-[348px] rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_18px_48px_rgba(24,24,47,0.16)] sm:right-6"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#5B3DF5]/20 bg-[#F4F2FF]">
                        <UserCog className="h-4 w-4 text-[#5B3DF5]" strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#18182F]">
                          Admin Yayasan Miftahul Huda
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#8386A3]">
                          {dapodikData.unit} · 7 Sumber
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDisplayMenuOpen(false)}
                      aria-label="Tutup Manajemen Tampilan"
                      className="rounded-lg p-1 text-[#8386A3] hover:bg-[#F7F8FC] hover:text-[#18182F]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          <SlidersHorizontal className="h-3 w-3 text-[#5B3DF5]" />
                          Mode Visualisasi Slide
                        </span>
                        <span className="font-mono text-[10px] text-[#8386A3]">
                          Tombol V
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#F7F8FC] p-1">
                        <button
                          type="button"
                          onClick={() => setVisualMode("3d")}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                            visualMode === "3d"
                              ? "bg-[#5B3DF5] text-white shadow-xs"
                              : "text-[#525470] hover:text-[#18182F]"
                          }`}
                        >
                          <Box className="h-3.5 w-3.5" strokeWidth={1.8} />
                          Mode 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisualMode("2d")}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                            visualMode === "2d"
                              ? "bg-[#18182F] text-white shadow-xs"
                              : "text-[#525470] hover:text-[#18182F]"
                          }`}
                        >
                          <Layers className="h-3.5 w-3.5" strokeWidth={1.8} />
                          Mode 2D
                        </button>
                      </div>
                    </div>

                    <div className={visualMode !== "3d" ? "opacity-50" : ""}>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Sudut Kamera &amp; Orbit 3D
                        </span>
                        <span className="font-mono text-[10px] text-[#5B3DF5]">
                          {visualMode === "3d" ? "Aktif" : "Khusus Mode 3D"}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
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
                            disabled={visualMode !== "3d"}
                            onClick={() => setCameraPreset(cam.id)}
                            className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed ${
                              cameraPreset === cam.id
                                ? "bg-[#18182F] text-white"
                                : "border border-slate-200 bg-white text-[#525470] hover:bg-[#F7F8FC]"
                            }`}
                          >
                            {cam.label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={visualMode !== "3d"}
                        onClick={() => setAutoRotate3D((v) => !v)}
                        className={`mt-1.5 flex w-full items-center justify-between rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                          autoRotate3D
                            ? "border-[#5B3DF5]/30 bg-[#F4F2FF] text-[#5B3DF5]"
                            : "border-slate-200 bg-white text-[#525470]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <RotateCw className="h-3.5 w-3.5" strokeWidth={1.8} />
                          Orbit Otomatis 3D
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold">
                          {autoRotate3D ? "ON" : "OFF"}
                        </span>
                      </button>
                    </div>

                    {/* Create File -> Export File (PDF, Word, PowerPoint) */}
                    <div className="border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => setCreateFileOpen((v) => !v)}
                        aria-expanded={createFileOpen}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                          createFileOpen
                            ? "border-[#5B3DF5]/40 bg-linear-to-r from-[#F4F2FF] via-[#F0F7FF] to-[#FFF2F5] text-[#18182F] shadow-xs"
                            : "border-slate-200 bg-[#F7F8FC] text-[#18182F] hover:border-[#5B3DF5]/40"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span className="relative flex h-6 w-6 items-center justify-center rounded-lg bg-[#5B3DF5] text-white">
                            <FilePlus2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                          </span>
                          <span>Create File</span>
                          <span className="rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[#5B3DF5] ring-1 ring-[#5B3DF5]/20">
                            Export File
                          </span>
                        </span>
                        <motion.span
                          animate={{ rotate: createFileOpen ? 180 : 0 }}
                          transition={{ duration: 0.22 }}
                          className="text-[#5B3DF5]"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {createFileOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0, y: -4 }}
                            animate={{ opacity: 1, height: "auto", y: 0 }}
                            exit={{ opacity: 0, height: 0, y: -4 }}
                            transition={{
                              duration: 0.26,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 rounded-xl border border-slate-200/90 bg-[#F9FAFD] p-2.5">
                              <div className="mb-2 flex items-center justify-between">
                                <span className="inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-wider text-[#8386A3]">
                                  <Sparkles className="h-3 w-3 text-[#5B3DF5]" />
                                  Pilih Format Dokumen
                                </span>
                                <span className="font-mono text-[9.5px] text-[#5B3DF5]">
                                  8 Slide · Non-PII
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-1.5">
                                {(
                                  [
                                    {
                                      id: "pdf" as const,
                                      label: "PDF",
                                      ext: ".pdf",
                                      sub: "Cetak Siap",
                                      accent: "#F44E77",
                                      bg: "hover:border-[#F44E77]/50 hover:bg-[#FFF2F5]",
                                      Icon: FileDown,
                                    },
                                    {
                                      id: "docx" as const,
                                      label: "Word",
                                      ext: ".docx",
                                      sub: "Laporan",
                                      accent: "#38BDF8",
                                      bg: "hover:border-[#38BDF8]/50 hover:bg-[#F0F9FF]",
                                      Icon: FileText,
                                    },
                                    {
                                      id: "pptx" as const,
                                      label: "PowerPoint",
                                      ext: ".pptx",
                                      sub: "Animasi",
                                      accent: "#5B3DF5",
                                      bg: "hover:border-[#5B3DF5]/50 hover:bg-[#F4F2FF]",
                                      Icon: Presentation,
                                    },
                                  ] as const
                                ).map((item, idx) => {
                                  const isBusy =
                                    exportState !== null &&
                                    exportState.progress < 100;
                                  const isThisRunning =
                                    exportState?.format === item.id &&
                                    exportState.progress < 100;
                                  const Icon = item.Icon;

                                  return (
                                    <motion.button
                                      key={item.id}
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => handleExportFile(item.id)}
                                      initial={{ opacity: 0, y: 6 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      transition={{
                                        delay: idx * 0.05,
                                        type: "spring",
                                        stiffness: 340,
                                        damping: 24,
                                      }}
                                      whileHover={
                                        isBusy ? undefined : { y: -2, scale: 1.02 }
                                      }
                                      whileTap={
                                        isBusy ? undefined : { scale: 0.96 }
                                      }
                                      className={`group relative flex flex-col items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-2.5 text-center transition-colors disabled:cursor-wait ${item.bg}`}
                                    >
                                      <div
                                        className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform group-hover:scale-105"
                                        style={{
                                          backgroundColor: `${item.accent}18`,
                                          color: item.accent,
                                        }}
                                      >
                                        {isThisRunning ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <Icon
                                            className="h-4 w-4"
                                            strokeWidth={1.9}
                                          />
                                        )}
                                      </div>
                                      <span className="text-[11px] font-semibold leading-tight text-[#18182F]">
                                        {item.label}
                                      </span>
                                      <span className="font-mono text-[9px] text-[#8386A3]">
                                        {item.sub}
                                      </span>
                                    </motion.button>
                                  );
                                })}
                              </div>

                              <AnimatePresence>
                                {exportState && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.2 }}
                                    className="mt-2.5 rounded-lg border border-[#5B3DF5]/20 bg-white p-2.5"
                                  >
                                    <div className="mb-1.5 flex items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#18182F]">
                                        {exportState.progress >= 100 ? (
                                          <motion.span
                                            initial={{ scale: 0.5 }}
                                            animate={{ scale: 1 }}
                                            transition={{
                                              type: "spring",
                                              stiffness: 420,
                                              damping: 18,
                                            }}
                                            className="text-emerald-600"
                                          >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                          </motion.span>
                                        ) : (
                                          <span
                                            className="h-3.5 w-3.5 animate-spin rounded-full"
                                            style={{
                                              background:
                                                "conic-gradient(#F44E77, #38BDF8, #5B3DF5, #F44E77)",
                                            }}
                                          />
                                        )}
                                        <span className="truncate">
                                          {exportState.stage}
                                        </span>
                                      </span>
                                      <span className="font-mono text-[10px] font-semibold text-[#5B3DF5]">
                                        {exportState.progress}%
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                      <motion.div
                                        className="h-full rounded-full"
                                        initial={{ width: "0%" }}
                                        animate={{
                                          width: `${exportState.progress}%`,
                                        }}
                                        transition={{
                                          duration: 0.3,
                                          ease: "easeOut",
                                        }}
                                        style={{
                                          background:
                                            "linear-gradient(90deg, #F44E77 0%, #38BDF8 50%, #5B3DF5 100%)",
                                        }}
                                      />
                                    </div>
                                    {lastExportedFile &&
                                      exportState.progress >= 100 && (
                                        <p className="mt-1.5 truncate font-mono text-[9.5px] text-emerald-700">
                                          Selesai Unduh: {lastExportedFile}
                                        </p>
                                      )}
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {exportError && (
                                <p className="mt-2 rounded-lg border border-[#F44E77]/30 bg-[#FFF2F5] px-2.5 py-1.5 text-[10.5px] font-medium text-[#C81E4A]">
                                  {exportError}
                                </p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDisplayMenuOpen(false);
                          toggleFullscreen();
                        }}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#18182F] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#29294D]"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                        {isFullscreen ? "Keluar Layar Penuh" : "Mode Layar Penuh"}
                      </button>
                    </div>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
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
                  {visualMode === "3d" ? "3D HOLOGRAPHIC OVERVIEW" : "7 SUMBER TERAUDIT"}
                </span>
              </div>

              {visualMode === "3d" ? (
                renderThreeViewport(
                  "donut",
                  periodChipStrip,
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Cakupan 7 Sumber Terpadu
                      </h3>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10.5px] text-[#5B3DF5]">
                        {selectedPeriod.pd.total + selectedPeriod.ptk.total} Civitas
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {[
                        { t: `Dapodik (${periods.length} sem · ${summary.latest.pd.total} PD · ${summary.latest.ptk.total} PTK)`, c: "#5B3DF5" },
                        { t: `Continuous Student (${continuousSummary.totalKeluar} keluar · ${continuousStudentData.tp2627Summary.total} PD 26/27)`, c: "#5B3DF5" },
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
                  {
                    code: "01",
                    text: `Data terintegrasi mencakup ${periods.length} semester Dapodik hingga 26/27 S2 (${summary.latest.pd.total} PD aktif · 12 PTK · rasio 1:${summary.latest.rasioPdPerGuru.toFixed(1)}) dan TP 26/27 S1 (${continuousStudentData.tp2627Summary.total} PD di 6 rombel). Mutasi keluar turun drastis ke 3 siswa (25/26) dan 4 siswa (26/27), sementara mutu BTQ A4 mencapai ${btqSummary.latest.rataRataUmum?.toFixed(1)} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz).`,
                  },
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3DF5]">
                    Hologram Civitas 3D ({selectedPeriod.shortLabel})
                  </span>
                )
              ) : (
                renderTwoColumn2D(
                  <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Kurva Perkembangan Peserta Didik (Dapodik)
                      </h3>
                      <span className="font-mono text-[11px] text-[#8386A3]">
                        {periods.length} Semester
                      </span>
                    </div>
                    <StudentTrendChart
                      periods={periods}
                      selectedId={selectedPeriod.id}
                      onSelectPeriod={setSelectedPeriodId}
                    />
                  </div>,
                  <>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Status Kelengkapan Data Evaluasi
                      </h3>
                      <span className="rounded-md border border-[#BDBCE4]/60 bg-white px-2 py-0.5 font-mono text-[11px] text-[#525470]">
                        7 Sumber Aktif
                      </span>
                    </div>
                    <div className="space-y-1 text-xs">
                      {[
                        {
                          title: `Dapodik PD, Guru, Tendik & PTK (${periods.length} sem.)`,
                          sub: `${dapodikData.sourceFile} + Continuous`,
                          color: "#5B3DF5",
                        },
                        {
                          title: `Continuous Mutasi Keluar (${continuousSummary.totalKeluar}) & TP 26/27 (${continuousStudentData.tp2627Summary.total})`,
                          sub: continuousStudentData.sourceFile,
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
                          className="flex items-start gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1"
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
                  </>,
                  {
                    code: "01",
                    text: `Data terintegrasi mencakup ${periods.length} semester Dapodik hingga 26/27 S2 (${summary.latest.pd.total} PD aktif · 12 PTK · rasio 1:${summary.latest.rasioPdPerGuru.toFixed(1)}) dan TP 26/27 S1 (${continuousStudentData.tp2627Summary.total} PD di 6 rombel). Mutasi keluar turun drastis ke 3 siswa (25/26) dan 4 siswa (26/27), sementara mutu BTQ A4 mencapai ${btqSummary.latest.rataRataUmum?.toFixed(1)} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz).`,
                  }
                )
              )}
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
                      { id: "mutasi", label: "Mutasi Total (2015–2025)" },
                      { id: "mutasiKeluar", label: "Mutasi Keluar Detail (2018–2027)" },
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
                      </>,
                      {
                        code: "02",
                        text: `Penerimaan siswa baru selama 10 tahun mencapai 177 anak (rata-rata 17.7/thn; puncak 28 anak di 22/23), namun turun -57.1% ke 12 anak di 24/25. Perlu penguatan strategi PPDB agar kapasitas 6 rombel kembali optimal.`,
                      }
                    )
                  ) : intakeView === "chart" ? (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tren Siswa Masuk &amp; Pertumbuhan YoY (%)
                        </h3>
                        <IntakeGrowthChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      </div>,
                      <div>
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Rasio Gender (%) &amp; Capaian vs Puncak
                        </h3>
                        <IntakePercentageSplitChart
                          years={intakeYears}
                          selectedId={selectedIntake.id}
                          onSelectYear={setSelectedIntakeId}
                        />
                      </div>,
                      {
                        code: "02",
                        text: `Penerimaan siswa baru selama 10 tahun mencapai 177 anak (rata-rata 17.7/thn; puncak 28 anak di 22/23), namun turun -57.1% ke 12 anak di 24/25. Perlu penguatan strategi PPDB agar kapasitas 6 rombel kembali optimal.`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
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
                      </div>,
                      <div className="space-y-3">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                          Ringkasan 10 Tahun
                        </p>
                        <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                          <p className="text-xs text-[#525470]">Total Masuk · Rata-rata</p>
                          <p className="mt-1 font-mono text-xl font-semibold text-[#18182F]">
                            {intakeSummary.totalMasuk} <span className="text-xs text-[#5B3DF5]">({intakeSummary.avgPerYear}/thn)</span>
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-xs">
                          <p className="text-[#8386A3]">Puncak: TP {intakeSummary.peakYear.tahunAjaran}</p>
                          <p className="mt-0.5 font-mono font-semibold text-[#18182F]">{intakeSummary.peakYear.total} siswa ({intakeSummary.peakYear.shareOf10YearPct}%)</p>
                        </div>
                      </div>,
                      {
                        code: "02",
                        text: `Penerimaan siswa baru selama 10 tahun mencapai 177 anak (rata-rata 17.7/thn; puncak 28 anak di 22/23), namun turun -57.1% ke 12 anak di 24/25. Perlu penguatan strategi PPDB agar kapasitas 6 rombel kembali optimal.`,
                      }
                    )
                  )}
                </>
              ) : intakeMutasiTab === "mutasi" ? (
                <>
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
                      </>,
                      {
                        code: "02",
                        text: `Total mutasi 10 tahun (2015–2025) mencapai 55 siswa dengan puncak 14 anak di 22/23. Rincian mutasi keluar terpisah per semester tersedia pada tab Mutasi Keluar Detail (2018–2027).`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="text-sm font-semibold text-[#18182F]">
                          Tren Mutasi Murid per Tahun (2015–2025)
                        </h3>
                        <p className="text-xs text-[#8386A3]">
                          Sumber: {keadaanSiswaData.sourceFile} (L + P)
                        </p>
                        <MutasiYearlyChart
                          rows={mutasiYears}
                          selectedId={selectedMutasi.id}
                          onSelectYear={setSelectedMutasiId}
                        />
                      </div>,
                      <div>
                        <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                          Audit Tabel Mutasi (2015–2025)
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-slate-200 text-[#8386A3]">
                                <th className="py-1 pr-2 font-medium">Tahun</th>
                                <th className="px-1.5 py-1 text-right font-medium">LK</th>
                                <th className="px-1.5 py-1 text-right font-medium">PR</th>
                                <th className="px-1.5 py-1 text-right font-medium">Total</th>
                                <th className="pl-2 py-1 font-medium">Audit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {mutasiYears.map((m) => (
                                <tr key={m.id} className="hover:bg-white/80">
                                  <td className="py-1 pr-2 font-medium text-[#18182F]">{m.tahunAjaran}</td>
                                  <td className="px-1.5 py-1 text-right font-mono text-[#2873D9]">{m.laki}</td>
                                  <td className="px-1.5 py-1 text-right font-mono text-[#D93660]">{m.perempuan}</td>
                                  <td className="px-1.5 py-1 text-right font-mono font-semibold text-[#5B3DF5]">{m.total}</td>
                                  <td className="pl-2 py-1 text-[10px]">
                                    {m.auditNote ? (
                                      <span className="rounded bg-[#FFF1F4] px-1 py-0.5 text-[#D93660]">Koreksi</span>
                                    ) : (
                                      <span className="text-[#8386A3]">Sinkron</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>,
                      {
                        code: "02",
                        text: `Total mutasi 10 tahun (2015–2025) mencapai 55 siswa dengan puncak 14 anak di 22/23. Rincian mutasi keluar terpisah per semester tersedia pada tab Mutasi Keluar Detail (2018–2027).`,
                      }
                    )
                  )}
                </>
              ) : (
                <>
                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "mutasiKeluar",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Tahun Keluar:
                        </span>
                        {mutasiKeluarYears.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMutasiKeluarId(m.id)}
                            className={`rounded-md px-2 py-0.5 font-mono text-[10.5px] transition-colors ${
                              m.id === selectedMutasiKeluar.id
                                ? "bg-[#5B3DF5] font-medium text-white"
                                : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                            }`}
                          >
                            {m.shortLabel}
                          </button>
                        ))}
                      </div>,
                      <>
                        <div className="space-y-4">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5B3DF5]">
                              Inspektor Mutasi Keluar
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              TP {selectedMutasiKeluar.tahunAjaran}
                            </h3>
                            <p className="text-xs text-[#8386A3]">
                              Ganjil {selectedMutasiKeluar.ganjil} · Genap {selectedMutasiKeluar.genap}
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                            <div className="flex items-baseline justify-between">
                              <span className="text-xs text-[#525470]">Total Keluar</span>
                              <span className="font-mono text-2xl font-semibold text-[#18182F] tabular-nums">
                                {selectedMutasiKeluar.total}
                              </span>
                            </div>
                            <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                              <div
                                className="h-full bg-[#5B3DF5]"
                                style={{
                                  width: `${(selectedMutasiKeluar.ganjil / Math.max(1, selectedMutasiKeluar.total)) * 100}%`,
                                }}
                              />
                              <div
                                className="h-full bg-[#F44E77]"
                                style={{
                                  width: `${(selectedMutasiKeluar.genap / Math.max(1, selectedMutasiKeluar.total)) * 100}%`,
                                }}
                              />
                            </div>
                            <div className="mt-2 flex items-center justify-between font-mono text-[11px]">
                              <span className="text-[#5B3DF5]">
                                Ganjil: {selectedMutasiKeluar.ganjil}
                              </span>
                              <span className="text-[#D93660]">
                                Genap: {selectedMutasiKeluar.genap}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                              <p className="text-[10px] text-[#8386A3]">Mutasi</p>
                              <p className="mt-0.5 font-mono text-base font-semibold text-[#5B3DF5]">
                                {selectedMutasiKeluar.reasons.mutasi}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                              <p className="text-[10px] text-[#8386A3]">Dikeluarkan</p>
                              <p className="mt-0.5 font-mono text-base font-semibold text-[#D93660]">
                                {selectedMutasiKeluar.reasons.dikeluarkan}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                              <p className="text-[10px] text-[#8386A3]">L / P</p>
                              <p className="mt-0.5 font-mono text-sm font-semibold text-[#18182F]">
                                {selectedMutasiKeluar.laki}/{selectedMutasiKeluar.perempuan}
                              </p>
                            </div>
                          </div>
                        </div>
                        <p className="mt-3 border-t border-slate-200/70 pt-2.5 text-[10.5px] text-[#8386A3]">
                          Sumber: {continuousStudentData.sourceFile} (teragregasi tanpa PII)
                        </p>
                      </>,
                      {
                        code: "02",
                        text: `Selama 9 tahun (2018–2027) tercatat ${continuousSummary.totalKeluar} siswa mutasi keluar (74.7% terjadi di Semester Ganjil). Setelah memuncak 17 anak (23/24) dan 15 anak (24/25), retensi membaik tajam dengan mutasi keluar turun ke 3 anak (25/26) dan 4 anak (26/27).`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Grafik Mutasi Keluar per Semester (2018–2027)
                        </h3>
                        <MutasiKeluarChart
                          rows={mutasiKeluarYears}
                          selectedId={selectedMutasiKeluar.id}
                          onSelectYear={setSelectedMutasiKeluarId}
                        />
                      </div>,
                      <div>
                        <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                          Rekap Mutasi Keluar Tanpa PII ({continuousSummary.totalKeluar} Siswa)
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-slate-200 text-[#8386A3]">
                                <th className="py-1 pr-2 font-medium">Tahun</th>
                                <th className="px-1.5 py-1 text-right font-medium">Gjl</th>
                                <th className="px-1.5 py-1 text-right font-medium">Gnp</th>
                                <th className="px-1.5 py-1 text-right font-medium">Tot</th>
                                <th className="pl-2 py-1 text-right font-medium">L/P</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {mutasiKeluarYears.map((row) => (
                                <tr
                                  key={row.id}
                                  onClick={() => setSelectedMutasiKeluarId(row.id)}
                                  className={`cursor-pointer ${
                                    row.id === selectedMutasiKeluar.id ? "bg-white font-medium text-[#5B3DF5]" : "hover:bg-white/80"
                                  }`}
                                >
                                  <td className="py-1 pr-2 text-[#18182F]">{row.shortLabel}</td>
                                  <td className="px-1.5 py-1 text-right font-mono text-[#5B3DF5]">{row.ganjil}</td>
                                  <td className="px-1.5 py-1 text-right font-mono text-[#D93660]">{row.genap}</td>
                                  <td className="px-1.5 py-1 text-right font-mono font-semibold text-[#18182F]">{row.total}</td>
                                  <td className="pl-2 py-1 text-right font-mono text-[#525470]">{row.laki}/{row.perempuan}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>,
                      {
                        code: "02",
                        text: `Selama 9 tahun (2018–2027) tercatat ${continuousSummary.totalKeluar} siswa mutasi keluar (74.7% terjadi di Semester Ganjil). Setelah memuncak 17 anak (23/24) dan 15 anak (24/25), retensi membaik tajam dengan mutasi keluar turun ke 3 anak (25/26) dan 4 anak (26/27).`,
                      }
                    )
                  )}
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
                      { id: "kelas", label: "Sebaran Kelas 1–6 (26/27 & 24/25)" },
                      { id: "dapodik", label: `Tren Dapodik PD & Gender (${periods.length} Sem)` },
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F7F8FC] p-1">
                      {(
                        [
                          { id: "2627", label: "TP 2026/2027 (80 Siswa)" },
                          { id: "2425", label: "TP 2024/2025 (88 Siswa)" },
                        ] as const
                      ).map((yr) => (
                        <button
                          key={yr.id}
                          type="button"
                          onClick={() => setKelasYear(yr.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                            kelasYear === yr.id
                              ? "bg-white text-[#5B3DF5] shadow-xs"
                              : "text-[#525470] hover:text-[#18182F]"
                          }`}
                        >
                          {yr.label}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-[11px] text-[#8386A3]">
                      {kelasYear === "2627"
                        ? continuousStudentData.tp2627Summary.auditNote
                        : "Histori 10 tahun keadaan murid (2015–2025)"}
                    </span>
                  </div>

                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      "kelas",
                      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                        <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                          Rombel:
                        </span>
                        {activeClassRows.map((item) => (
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
                              {kelasYear === "2627" ? "Inspektor Rombel 26/27" : "Inspektor Rombel 24/25"}
                            </p>
                            <h3 className="mt-0.5 text-base font-semibold text-[#18182F]">
                              {selectedClass.kelas}
                              {"rombel" in selectedClass && selectedClass.rombel
                                ? ` · ${selectedClass.rombel}`
                                : ""}
                            </h3>
                            <p className="text-xs text-[#8386A3]">
                              Porsi {selectedClass.sharePct}% dari{" "}
                              {kelasYear === "2627"
                                ? continuousStudentData.tp2627Summary.total
                                : keadaanSummary.totalLatestStudents}{" "}
                              siswa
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
                          Sumber:{" "}
                          {kelasYear === "2627"
                            ? continuousStudentData.sourceFile
                            : keadaanSiswaData.sourceFile}
                        </p>
                      </>,
                      {
                        code: "03",
                        text:
                          kelasYear === "2627"
                            ? `TP 2026/2027 Semester 1 mencatat 80 siswa aktif dengan komposisi seimbang 40 L / 40 P di 6 rombel; Kelas 1 (${continuousSummary.largestTp2627Class.rombel}) menjadi rombel terbesar dengan 17 siswa (21.2%) diikuti Kelas 6 (16 siswa; 20.0%).`
                            : `Dari 88 siswa aktif TP 2024/2025, rombel terpadat berada di Kelas 3 (18 siswa; 20.5%) dan Kelas 2 (17 siswa), sedangkan Kelas 6 berjumlah 8 siswa (9.1%). Proyeksi kapasitas kelas menengah perlu disiapkan untuk tahun ajaran berikutnya.`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Sebaran Siswa per Kelas ({kelasYear === "2627" ? "TP 2026/2027" : "TP 2024/2025"})
                        </h3>
                        <ClassDistributionChart
                          rows={activeClassRows}
                          selectedClass={selectedClass.kelas}
                          onSelectClass={setSelectedClassId}
                        />
                      </div>,
                      <div>
                        {kelasYear === "2627" ? (
                          <>
                            <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                              Rincian 6 Rombel TP 2026/2027 (80 Siswa)
                            </h3>
                            <div className="overflow-x-auto">
                              <table className="w-full border-collapse text-left text-[11px]">
                                <thead>
                                  <tr className="border-b border-slate-200 text-[#8386A3]">
                                    <th className="py-1 pr-2 font-medium">Rombel</th>
                                    <th className="px-1.5 py-1 text-right font-medium">L/P</th>
                                    <th className="px-1.5 py-1 text-right font-medium">Tot</th>
                                    <th className="pl-2 py-1 text-right font-medium">%</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {tp2627ClassRows.map((row) => (
                                    <tr
                                      key={row.kelas}
                                      onClick={() => setSelectedClassId(row.kelas)}
                                      className={`cursor-pointer ${
                                        row.kelas === selectedClass.kelas ? "bg-white font-medium" : "hover:bg-white/80"
                                      }`}
                                    >
                                      <td className="py-1.5 pr-2 text-[#18182F]">
                                        <span className="font-semibold">{row.kelas}</span>
                                        <span className="block text-[10px] text-[#8386A3]">{row.rombel}</span>
                                      </td>
                                      <td className="px-1.5 py-1.5 text-right font-mono text-[#525470]">{row.laki}/{row.perempuan}</td>
                                      <td className="px-1.5 py-1.5 text-right font-mono font-semibold text-[#5B3DF5]">{row.total}</td>
                                      <td className="pl-2 py-1.5 text-right font-mono text-[#525470]">{row.sharePct}%</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        ) : (
                          <>
                            <h3 className="mb-2.5 text-sm font-semibold text-[#18182F]">
                              Histori Murid (2015–2025)
                            </h3>
                            <div className="overflow-x-auto">
                              <table className="w-full border-collapse text-left text-[11px]">
                                <thead>
                                  <tr className="border-b border-slate-200 text-[#8386A3]">
                                    <th className="py-1 pr-2 font-medium">TA</th>
                                    <th className="px-1.5 py-1 text-right font-medium">Juli</th>
                                    <th className="px-1.5 py-1 text-right font-medium">Des</th>
                                    <th className="pl-2 py-1 text-right font-medium">Juni</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {keadaanSiswaData.yearlyHistory.map((row) => (
                                    <tr key={row.id} className="hover:bg-white/80">
                                      <td className="py-1 pr-2 font-medium text-[#18182F]">{row.tahunAjaran}</td>
                                      <td className="px-1.5 py-1 text-right font-mono font-semibold text-[#5B3DF5]">{row.juli.total}</td>
                                      <td className="px-1.5 py-1 text-right font-mono text-[#18182F]">{row.desember.total}</td>
                                      <td className="pl-2 py-1 text-right font-mono text-[#525470]">
                                        {row.akhirTahun ? row.akhirTahun.total : "S1"}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </>
                        )}
                      </div>,
                      {
                        code: "03",
                        text:
                          kelasYear === "2627"
                            ? `TP 2026/2027 Semester 1 mencatat 80 siswa aktif dengan komposisi seimbang 40 L / 40 P di 6 rombel; Kelas 1 (${continuousSummary.largestTp2627Class.rombel}) menjadi rombel terbesar dengan 17 siswa (21.2%) diikuti Kelas 6 (16 siswa; 20.0%).`
                            : `Dari 88 siswa aktif TP 2024/2025, rombel terpadat berada di Kelas 3 (18 siswa; 20.5%) dan Kelas 2 (17 siswa), sedangkan Kelas 6 berjumlah 8 siswa (9.1%). Proyeksi kapasitas kelas menengah perlu disiapkan untuk tahun ajaran berikutnya.`,
                      }
                    )
                  )}
                </>
              ) : (
                <>
                  {visualMode === "3d" ? (
                    renderThreeViewport(
                      dapodikThreeSubMode,
                      periodChipStrip,
                      dapodikInspector,
                      {
                        code: "03",
                        text: `Kurva Dapodik 16 semester menunjukkan ekspansi 92 PD (19/20) ke puncak 117 PD (22/23), stabil di kisaran 80 PD pada 25/26 S2–26/27 S1, dan ${summary.latest.pd.total} PD pada ${summary.latest.period} dengan komposisi gender ${malePercent}% L / ${femalePercent}% P.`,
                      },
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
                    renderTwoColumn2D(
                      <div className="grid gap-4 lg:grid-cols-2">
                        <div className="bg-diagram-grid rounded-xl border border-slate-200/80 p-4">
                          <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                            Perkembangan PD (2019/2020 – 2026/2027)
                          </h3>
                          <StudentTrendChart
                            periods={periods}
                            selectedId={selectedPeriod.id}
                            onSelectPeriod={setSelectedPeriodId}
                          />
                        </div>
                        <div className="bg-diagram-grid rounded-xl border border-slate-200/80 p-4">
                          <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                            Komposisi Gender PD (L / P)
                          </h3>
                          <GenderCompositionChart
                            periods={periods}
                            selectedId={selectedPeriod.id}
                            onSelectPeriod={setSelectedPeriodId}
                          />
                        </div>
                      </div>,
                      <div className="flex h-full flex-col justify-between">
                        {dapodikInspector}
                      </div>,
                      {
                        code: "03",
                        text: `Kurva Dapodik 16 semester menunjukkan ekspansi 92 PD (19/20) ke puncak 117 PD (22/23), stabil di kisaran 80 PD pada 25/26 S2–26/27 S1, dan ${summary.latest.pd.total} PD pada ${summary.latest.period} dengan komposisi gender ${malePercent}% L / ${femalePercent}% P.`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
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
                        <div className="max-h-[400px] overflow-auto">
                          <table className="w-full border-collapse text-left text-xs">
                            <thead className="sticky top-0 bg-white">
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
                                  <td className="py-1.5 pr-4 text-[#18182F]">
                                    {row.period}
                                    {row.ptkAuditNote && (
                                      <span
                                        title={row.ptkAuditNote}
                                        className="ml-1.5 rounded bg-[#FFF1F4] px-1 py-0.5 font-mono text-[9.5px] text-[#D93660]"
                                      >
                                        PTK teraudit
                                      </span>
                                    )}
                                  </td>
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
                      </div>,
                      <div className="flex h-full flex-col justify-between">
                        {dapodikInspector}
                      </div>,
                      {
                        code: "03",
                        text: `Kurva Dapodik 16 semester menunjukkan ekspansi 92 PD (19/20) ke puncak 117 PD (22/23), stabil di kisaran 80 PD pada 25/26 S2–26/27 S1, dan ${summary.latest.pd.total} PD pada ${summary.latest.period} dengan komposisi gender ${malePercent}% L / ${femalePercent}% P.`,
                      }
                    )
                  )}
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
                      </>,
                      {
                        code: "04",
                        text: `Rata-rata 4 angkatan UN/UAS (56 lulusan) berada pada 55.2–63.7; capaian IPA (74.5) dan PAI (71.3) sangat kuat, sementara Matematika (37.8) dan B. Indonesia (47.0) perlu program pengayaan khusus Kelas VI.`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="mb-2 text-sm font-semibold text-[#18182F]">
                          Tren Rata-rata UN / UAS Kelas VI (2020–2024)
                        </h3>
                        <UnCohortTrendChart
                          cohorts={unCohorts}
                          selectedId={selectedUn.id}
                          onSelectCohort={setSelectedUnId}
                        />
                      </div>,
                      <div>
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
                                  <span className="text-[#8386A3]">({s.min}–{s.max})</span>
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
                      </div>,
                      {
                        code: "04",
                        text: `Rata-rata 4 angkatan UN/UAS (56 lulusan) berada pada 55.2–63.7; capaian IPA (74.5) dan PAI (71.3) sangat kuat, sementara Matematika (37.8) dan B. Indonesia (47.0) perlu program pengayaan khusus Kelas VI.`,
                      }
                    )
                  )}
                </>
              ) : (
                <>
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
                      </>,
                      {
                        code: "04",
                        text: `Lulusan BTQ bertumbuh dari 10 (A2) menjadi ${btqSummary.latest.jumlahLulusan} (A4) dengan rata-rata nilai naik +${btqSummary.avgDelta} poin (${btqSummary.prevGraded.rataRataUmum?.toFixed(1)} → ${btqSummary.latest.rataRataUmum?.toFixed(1)}) dan lonjakan predikat Mumtaz ≥90 dari ${btqSummary.prevGraded.predikatDistribusi?.mumtazPct}% ke ${btqSummary.latest.predikatDistribusi?.mumtazPct}%, ditopang perbaikan terbesar pada ${btqSummary.topGainSubject.label} (+${btqSummary.topGainSubject.delta.toFixed(1)}).`,
                      }
                    )
                  ) : (
                    renderTwoColumn2D(
                      <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                        <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                          Nilai Rata-rata 5 Mapel Muatan Lokal (A3 vs A4)
                        </h3>
                        <BtqSubjectComparisonChart cohorts={btqCohorts} />
                      </div>,
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-[#18182F]">
                            Jumlah Lulusan BTQ per Angkatan
                          </h3>
                          <div className="mt-2.5 space-y-2.5">
                            {btqCohorts.map((c, idx) => {
                              const colors = ["#BDBCE4", "#4796F8", "#5B3DF5"];
                              const active = c.id === selectedBtq.id;
                              return (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => setSelectedBtqId(c.id)}
                                  className={`w-full space-y-1 rounded-lg p-1.5 text-left transition-colors ${
                                    active ? "bg-white ring-1 ring-[#5B3DF5]/35" : "hover:bg-white/70"
                                  }`}
                                >
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#18182F]">
                                      {c.angkatan} ({c.tahun})
                                    </span>
                                    <span className="font-mono text-[#525470]">
                                      {c.jumlahLulusan} anak ({c.sharePct}%)
                                    </span>
                                  </div>
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${c.sharePct}%`,
                                        backgroundColor: colors[idx % colors.length],
                                      }}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="border-t border-slate-200/70 pt-3">
                          <h3 className="text-sm font-semibold text-[#18182F]">
                            Distribusi Predikat (A3 vs A4)
                          </h3>
                          <div className="mt-2 space-y-2.5 text-xs">
                            {btqCohorts
                              .filter((c) => c.predikatDistribusi)
                              .map((c) => {
                                const d = c.predikatDistribusi!;
                                return (
                                  <div key={c.id} className="space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="font-medium text-[#18182F]">{c.angkatan}</span>
                                      <span className="font-mono text-[10.5px] text-[#525470]">
                                        Mumtaz: {d.mumtazPct}% · 85–89: {d.sangatBaikPct}%
                                      </span>
                                    </div>
                                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#E6E8F4]">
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
                      </div>,
                      {
                        code: "04",
                        text: `Lulusan BTQ bertumbuh dari 10 (A2) menjadi ${btqSummary.latest.jumlahLulusan} (A4) dengan rata-rata nilai naik +${btqSummary.avgDelta} poin (${btqSummary.prevGraded.rataRataUmum?.toFixed(1)} → ${btqSummary.latest.rataRataUmum?.toFixed(1)}) dan lonjakan predikat Mumtaz ≥90 dari ${btqSummary.prevGraded.predikatDistribusi?.mumtazPct}% ke ${btqSummary.latest.predikatDistribusi?.mumtazPct}%, ditopang perbaikan terbesar pada ${btqSummary.topGainSubject.label} (+${btqSummary.topGainSubject.delta.toFixed(1)}).`,
                      }
                    )
                  )}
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
                  </>,
                  {
                    code: "05",
                    text: `Total 77 beasiswa tersalur selama 2018–2024 dengan lonjakan puncak +87.5% di tahun 2024 (30 penerima). PIP (51.9%) dan Tahfidz (27.3%) mendominasi, dengan realisasi PIP 2024 sebesar 41.7% (25 dari 60 usulan Kemdikbud).`,
                  }
                )
              ) : beasiswaView === "chart" ? (
                renderTwoColumn2D(
                  <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                    <h3 className="text-sm font-semibold text-[#18182F]">
                      Tren Penerimaan Beasiswa per Program &amp; Pertumbuhan YoY (%)
                    </h3>
                    <BeasiswaStackedChart
                      years={beasiswaYears}
                      selectedId={selectedBeasiswa.id}
                      onSelectYear={setSelectedBeasiswaId}
                    />
                  </div>,
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#18182F]">
                        Porsi per Jenis Beasiswa ({beasiswaSummary.totalPenerima})
                      </h3>
                      <div className="mt-2.5 space-y-2">
                        {beasiswaSummary.categories.map((cat) => (
                          <div key={cat.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#18182F]">{cat.label}</span>
                              <span className="font-mono text-[#525470]">
                                {cat.total} ({cat.pct}%)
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
                    <div className="border-t border-slate-200/70 pt-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-[#18182F]">
                          Usulan PIP 2024
                        </h4>
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#5B3DF5]">
                          {beasiswaData.pengusulan2024.total} Usulan
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {beasiswaData.pengusulan2024.byClass.map((k) => (
                          <div
                            key={k.kelas}
                            className="rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-center"
                          >
                            <div className="text-[10px] text-[#8386A3]">{k.kelas}</div>
                            <div className="font-mono text-xs font-semibold text-[#18182F]">{k.jumlah}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>,
                  {
                    code: "05",
                    text: `Total 77 beasiswa tersalur selama 2018–2024 dengan lonjakan puncak +87.5% di tahun 2024 (30 penerima). PIP (51.9%) dan Tahfidz (27.3%) mendominasi, dengan realisasi PIP 2024 sebesar 41.7% (25 dari 60 usulan Kemdikbud).`,
                  }
                )
              ) : (
                renderTwoColumn2D(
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
                  </div>,
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#18182F]">
                      Porsi per Jenis Beasiswa ({beasiswaSummary.totalPenerima})
                    </h3>
                    {beasiswaSummary.categories.map((cat) => (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#18182F]">{cat.label}</span>
                          <span className="font-mono text-[#525470]">
                            {cat.total} ({cat.pct}%)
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
                  </div>,
                  {
                    code: "05",
                    text: `Total 77 beasiswa tersalur selama 2018–2024 dengan lonjakan puncak +87.5% di tahun 2024 (30 penerima). PIP (51.9%) dan Tahfidz (27.3%) mendominasi, dengan realisasi PIP 2024 sebesar 41.7% (25 dari 60 usulan Kemdikbud).`,
                  }
                )
              )}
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
                    Baseline Kepegawaian (2019–2027 · {periods.length} Sem)
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-[#18182F]">
                    Guru, Tendik, Rasio Bimbingan &amp; Antrean Data No. 2
                  </h2>
                </div>
              </div>

              {visualMode === "3d" ? (
                renderThreeViewport(
                  "ptk",
                  periodChipStrip,
                  <div className="space-y-3">
                    {dapodikInspector}
                  </div>,
                  {
                    code: "06",
                    text: `Sumber daya PTK konsisten pada ${summary.latest.ptk.total} personel (${summary.latest.guru.total} Guru · ${summary.latest.tendik.total} Tendik) sepanjang ${periods.length} semester hingga 26/27 S2 dengan rasio sangat ideal 1 : ${summary.latest.rasioPdPerGuru.toFixed(1)} (audit sinkronisasi mengoreksi anomali PTK Excel 11/18). Menunggu unggahan Modul No. 2 (Detail PTK TP 2026–2027 & Absensi).`,
                  }
                )
              ) : (
                renderTwoColumn2D(
                  <div className="bg-diagram-grid flex-1 rounded-xl border border-slate-200/80 p-5">
                    <h3 className="mb-1 text-sm font-semibold text-[#18182F]">
                      Perkembangan Guru, Tendik &amp; Rasio Bimbingan
                    </h3>
                    <p className="mb-3 text-xs text-[#8386A3]">
                      Histori Dapodik 2019–2027 ({periods.length} Semester · PTK Teraudit = Guru + Tendik)
                    </p>
                    <StaffingRatioChart
                      periods={periods}
                      selectedId={selectedPeriod.id}
                      onSelectPeriod={setSelectedPeriodId}
                    />
                  </div>,
                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-[#18182F]">
                      Status Sinkronisasi Modul Data
                    </h3>
                    <div className="space-y-2">
                      {UPCOMING_MODULES.map((mod) => {
                        const ready = mod.status === "Tersedia";
                        const partial = mod.status === "Tersedia (Parsial)";
                        return (
                          <div
                            key={mod.id}
                            className="rounded-xl border border-slate-200/80 bg-white p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-medium text-[#8386A3]">
                                {mod.group}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                                  ready
                                    ? "border border-[#2873D9]/25 bg-[#F0F7FF] text-[#2873D9]"
                                    : partial
                                      ? "border border-[#5B3DF5]/20 bg-[#F4F2FF] text-[#5B3DF5]"
                                      : "border border-slate-200 bg-[#F7F8FC] text-[#525470]"
                                }`}
                              >
                                {mod.status}
                              </span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#18182F]">{mod.title}</p>
                            <p className="mt-0.5 text-[10.5px] text-[#525470]">{mod.description}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>,
                  {
                    code: "06",
                    text: `Sumber daya PTK konsisten pada ${summary.latest.ptk.total} personel (${summary.latest.guru.total} Guru · ${summary.latest.tendik.total} Tendik) sepanjang ${periods.length} semester hingga 26/27 S2 dengan rasio sangat ideal 1 : ${summary.latest.rasioPdPerGuru.toFixed(1)} (audit sinkronisasi mengoreksi anomali PTK Excel 11/18). Menunggu unggahan Modul No. 2 (Detail PTK TP 2026–2027 & Absensi).`,
                  }
                )
              )}
            </motion.section>
          )}

          {/* SLIDE 07: KESIMPULAN KOMPREHENSIF & EVALUASI ILMIAH */}
          {activeSlide === "conclusion" && (() => {
            const contractionPct = (
              ((summary.latest.pd.total - summary.peakPdPeriod.pd.total) /
                Math.max(1, summary.peakPdPeriod.pd.total)) *
              100
            ).toFixed(1);
            const ganjilOutflowPct = (
              (continuousSummary.totalGanjil /
                Math.max(1, continuousSummary.totalKeluar)) *
              100
            ).toFixed(1);
            const pipRealisasiPct = (
              (beasiswaSummary.latest.pip /
                Math.max(1, beasiswaData.pengusulan2024.total)) *
              100
            ).toFixed(1);

            const scientificVariables = [
              {
                id: "X1",
                symbol: "X₁",
                role: "Independen",
                name: "Daya Tarik PPDB (Intake)",
                value: `${intakeSummary.totalMasuk} (${intakeSummary.avgPerYear}/thn)`,
                detail: `Puncak ${intakeSummary.peakYear.total} (22/23) → ${intakeSummary.latest.total} (24/25 · ${intakeSummary.dropFromPeakPct}%)`,
                status: "Tekanan",
                color: "#4796F8",
              },
              {
                id: "X2",
                symbol: "X₂",
                role: "Independen",
                name: "Intensitas Mutasi Keluar",
                value: `${continuousSummary.totalKeluar} siswa`,
                detail: `${ganjilOutflowPct}% Ganjil; turun dari 17→${mutasiKeluarYears.find((y) => y.id === "2025-2026")?.total ?? 3} (25/26) & ${continuousSummary.latestKeluar.total} (26/27)`,
                status: "Membaik",
                color: "#F44E77",
              },
              {
                id: "X3",
                symbol: "X₃",
                role: "Independen",
                name: "Kecukupan & Rasio PTK",
                value: `1 : ${summary.latest.rasioPdPerGuru.toFixed(1)}`,
                detail: `${summary.latest.ptk.total} PTK stabil (${summary.latest.guru.total} Guru · ${summary.latest.tendik.total} Tendik) across ${periods.length} sem`,
                status: "Ideal",
                color: "#5B3DF5",
              },
              {
                id: "X4",
                symbol: "X₄",
                role: "Independen",
                name: "Dukungan Beasiswa & PIP",
                value: `${beasiswaSummary.totalPenerima} anak`,
                detail: `PIP ${beasiswaSummary.categories[0].pct}% · Realisasi PIP 2024: ${beasiswaSummary.latest.pip}/${beasiswaData.pengusulan2024.total} (${pipRealisasiPct}%)`,
                status: "Gap Kuota",
                color: "#7E7BB8",
              },
              {
                id: "Y1",
                symbol: "Y₁",
                role: "Dependen",
                name: "Stabilitas Populasi Aktif",
                value: `${summary.latest.pd.total} PD`,
                detail: `S1 26/27: ${continuousStudentData.tp2627Summary.total} PD (40L/40P); ${contractionPct}% vs puncak ${summary.peakPdPeriod.pd.total}`,
                status: "Koreksi",
                color: "#2873D9",
              },
              {
                id: "Y2",
                symbol: "Y₂",
                role: "Dependen",
                name: "Mutu Akademik (UN & BTQ)",
                value: `BTQ ${btqSummary.latest.rataRataUmum?.toFixed(1)}`,
                detail: `Mumtaz ${btqSummary.latest.predikatDistribusi?.mumtazPct}% (${btqSummary.totalLulusan} lls) · UN ${unSummary.latest.rataRata.toFixed(1)} (${unSummary.totalPeserta} lls)`,
                status: "Unggul BTQ",
                color: "#5B3DF5",
              },
            ];

            const activeVar =
              scientificVariables.find((v) => v.id === selectedSintesisId) ??
              scientificVariables[5];

            return (
              <motion.section
                key={`conclusion-${visualMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-1 flex-col justify-between gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full border border-[#5B3DF5]/20 bg-[#F4F2FF] px-3 py-0.5 text-[11px] font-medium text-[#5B3DF5]">
                      Sintesis 7 Sumber Data (2015–2027)
                    </span>
                    <h2 className="text-base font-semibold tracking-tight text-[#18182F] sm:text-lg">
                      Latar Belakang, Permasalahan, Rumusan Variabel Ilmiah, Evaluasi &amp; Harapan
                    </h2>
                  </div>
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3DF5]">
                    {visualMode === "3d" ? "3D SCIENTIFIC SYNTHESIS" : "MODEL EVALUASI TERPADU"}
                  </span>
                </div>

                {visualMode === "3d" ? (
                  renderThreeViewport(
                    "sintesis",
                    <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F7F8FC]/60 p-2">
                      <span className="mr-1 font-mono text-[10px] uppercase tracking-wider text-[#8386A3]">
                        Variabel:
                      </span>
                      {scientificVariables.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedSintesisId(v.id);
                            setSintesisInspectorTab("variabel");
                          }}
                          className={`rounded-md px-2.5 py-0.5 font-mono text-[10.5px] transition-colors ${
                            v.id === activeVar.id
                              ? "bg-[#5B3DF5] font-medium text-white"
                              : "bg-white text-[#525470] hover:bg-[#EAE5FF]"
                          }`}
                        >
                          {v.symbol} · {v.id}
                        </button>
                      ))}
                    </div>,
                    <>
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-white p-1">
                          {(
                            [
                              { id: "variabel", label: "Variabel X·Y" },
                              { id: "konteks", label: "Latar & Masalah" },
                              { id: "harapan", label: "Evaluasi & Harapan" },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setSintesisInspectorTab(tab.id)}
                              className={`rounded-md px-2 py-1 text-[10.5px] font-medium transition-colors ${
                                sintesisInspectorTab === tab.id
                                  ? "bg-[#5B3DF5] text-white"
                                  : "text-[#525470] hover:text-[#18182F]"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        {sintesisInspectorTab === "variabel" ? (
                          <div className="space-y-2.5">
                            <div>
                              <span
                                className="inline-block rounded px-2 py-0.5 font-mono text-[10px] font-semibold text-white"
                                style={{ backgroundColor: activeVar.color }}
                              >
                                {activeVar.symbol} · {activeVar.role}
                              </span>
                              <h3 className="mt-1.5 text-sm font-semibold text-[#18182F]">
                                {activeVar.name}
                              </h3>
                              <p className="mt-0.5 font-mono text-xl font-semibold text-[#5B3DF5]">
                                {activeVar.value}
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-[#525470]">
                                {activeVar.detail}
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3 font-mono text-[10.5px] text-[#18182F]">
                              <p className="text-[9.5px] uppercase text-[#8386A3]">
                                Model Keseimbangan Populasi:
                              </p>
                              <p className="mt-1 font-semibold text-[#5B3DF5]">
                                ΔNₜ = Iₜ − Oₜ − Lₜ + Mᵢₙ
                              </p>
                              <p className="mt-0.5 text-[#525470]">
                                Rₜ = 1 − (Oₜ / Nₜ₋₁) · Rₚₔ:G = Nₜ / Gₜ
                              </p>
                            </div>
                          </div>
                        ) : sintesisInspectorTab === "konteks" ? (
                          <div className="space-y-2.5 text-xs leading-relaxed">
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                              <p className="font-mono text-[10px] font-semibold uppercase text-[#5B3DF5]">
                                Latar Belakang
                              </p>
                              <p className="mt-1 text-[11.5px] text-[#525470]">
                                Integrasi 7 sumber data SD IUT Miftahul Huda (2015–2027, 16 sem Dapodik) &amp; audit anomali Excel untuk keputusan yayasan berbasis bukti.
                              </p>
                            </div>
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                              <p className="font-mono text-[10px] font-semibold uppercase text-[#D93660]">
                                Permasalahan Utama
                              </p>
                              <ul className="mt-1 space-y-1 text-[11px] text-[#525470]">
                                <li>• Kontraksi PD {contractionPct}% ({summary.peakPdPeriod.pd.total} → {summary.latest.pd.total}) &amp; PPDB {intakeSummary.dropFromPeakPct}%.</li>
                                <li>• Mutasi keluar {continuousSummary.totalKeluar} siswa ({ganjilOutflowPct}% Ganjil).</li>
                                <li>• Konversi PIP {pipRealisasiPct}% &amp; rerata UN {unSummary.latest.rataRata.toFixed(1)}.</li>
                              </ul>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5 text-xs leading-relaxed">
                            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                              <p className="font-mono text-[10px] font-semibold uppercase text-[#2873D9]">
                                Evaluasi Kinerja
                              </p>
                              <p className="mt-1 text-[11.5px] text-[#525470]">
                                Rasio guru 1:{summary.latest.rasioPdPerGuru.toFixed(1)} sangat siap ekspansi; BTQ A4 melonjak ke {btqSummary.latest.rataRataUmum?.toFixed(1)} ({btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz) dan mutasi keluar turun ke {continuousSummary.latestKeluar.total} di 26/27.
                              </p>
                            </div>
                            <div className="rounded-xl border border-[#5B3DF5]/20 bg-white p-3">
                              <p className="font-mono text-[10px] font-semibold uppercase text-[#5B3DF5]">
                                Harapan Evaluasi
                              </p>
                              <ul className="mt-1 space-y-1 text-[11px] text-[#525470]">
                                <li>• Target PPDB ≥ 18–22 siswa/thn (target 95–105 PD).</li>
                                <li>• Pertahankan mutasi keluar ≤ 4 siswa/thn.</li>
                                <li>• Naikkan realisasi PIP ≥ 70% &amp; integrasi Modul PTK No. 2.</li>
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                      <p className="mt-2 border-t border-slate-200/70 pt-2 text-[10px] text-[#8386A3]">
                        Sintesis resmi 7 dataset tanpa PII siswa.
                      </p>
                    </>,
                    {
                      code: "07",
                      text: `Kesimpulan Akhir: SD IUT Miftahul Huda Padang berada pada fase pemulihan retensi (mutasi keluar turun ke ${continuousSummary.latestKeluar.total} di 26/27) dengan keunggulan mutu BTQ (${btqSummary.latest.rataRataUmum?.toFixed(1)}) dan rasio PTK sangat ideal (1:${summary.latest.rasioPdPerGuru.toFixed(1)}). Prioritas yayasan berfokus pada akselerasi PPDB (≥18 siswa/thn), penguatan akademik UN, serta konversi beasiswa PIP untuk mengembalikan kapasitas optimal 6 rombel.`,
                    }
                  )
                ) : (
                  renderTwoColumn2D(
                    <div className="space-y-3">
                      <div className="grid gap-3 lg:grid-cols-3">
                        <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/45 p-3.5">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B3DF5]">
                              01 · Latar Belakang
                            </span>
                            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] text-[#525470]">
                              2015–2027
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed text-[#525470]">
                            Evaluasi kinerja <strong className="text-[#18182F]">{dapodikData.unit}</strong> sebelumnya tersebar pada 7 berkas terpisah. Penyatuan 16 semester Dapodik, intake, mutasi keluar, rombel 26/27, beasiswa, UN, dan BTQ dilakukan untuk menghilangkan bias (anomali PTK 11/18 → 12).
                          </p>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/45 p-3.5">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D93660]">
                              02 · Permasalahan
                            </span>
                            <span className="rounded bg-[#FFF1F4] px-1.5 py-0.5 font-mono text-[9.5px] text-[#D93660]">
                              4 Isu Kunci
                            </span>
                          </div>
                          <ul className="space-y-1 text-[10.5px] leading-snug text-[#525470]">
                            <li><strong className="text-[#18182F]">1. Kontraksi PD ({contractionPct}%):</strong> {summary.peakPdPeriod.pd.total} → {summary.latest.pd.total} PD (26/27 S2).</li>
                            <li><strong className="text-[#18182F]">2. Penurunan Intake ({intakeSummary.dropFromPeakPct}%):</strong> {intakeSummary.peakYear.total} → {intakeSummary.latest.total} (24/25).</li>
                            <li><strong className="text-[#18182F]">3. Arus Keluar ({continuousSummary.totalKeluar}):</strong> {ganjilOutflowPct}% pada Sem. Ganjil.</li>
                            <li><strong className="text-[#18182F]">4. Gap Kuota &amp; UN:</strong> PIP 2024 {pipRealisasiPct}% &amp; UN {unSummary.latest.rataRata.toFixed(1)}.</li>
                          </ul>
                        </div>

                        <div className="rounded-xl border border-slate-200/80 bg-[#F7F8FC]/45 p-3.5">
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2873D9]">
                              04 · Hasil Evaluasi
                            </span>
                            <span className="rounded bg-[#F0F7FF] px-1.5 py-0.5 font-mono text-[9.5px] text-[#2873D9]">
                              Audit Kinerja
                            </span>
                          </div>
                          <ul className="space-y-1 text-[10.5px] leading-snug text-[#525470]">
                            <li><strong className="text-[#18182F]">SDM Ideal:</strong> {summary.latest.ptk.total} PTK rasio <strong className="text-[#5B3DF5]">1:{summary.latest.rasioPdPerGuru.toFixed(1)}</strong>, siap ekspansi.</li>
                            <li><strong className="text-[#18182F]">Mutu Kontras:</strong> BTQ A4 <strong className="text-[#5B3DF5]">{btqSummary.latest.rataRataUmum?.toFixed(1)}</strong> ({btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz); UN perlu remedial.</li>
                            <li><strong className="text-[#18182F]">Retensi Pulih:</strong> Mutasi keluar turun ke 3 &amp; {continuousSummary.latestKeluar.total}.</li>
                          </ul>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B3DF5]">
                            03 · Perumusan Variabel Ilmiah &amp; Model Kausal
                          </span>
                          <span className="rounded-md border border-[#5B3DF5]/20 bg-[#F7F8FC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18182F]">
                            ΔNₜ = Iₜ − Oₜ − Lₜ + Mᵢₙ · Rₜ = 1 − (Oₜ / Nₜ₋₁)
                          </span>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left text-[11px]">
                            <thead>
                              <tr className="border-b border-slate-200 text-[#8386A3]">
                                <th className="py-1 pr-2 font-medium">Simbol</th>
                                <th className="px-2 py-1 font-medium">Variabel</th>
                                <th className="px-2 py-1 font-medium">Jenis</th>
                                <th className="px-2 py-1 text-right font-medium">Teraudit</th>
                                <th className="pl-2 py-1 font-medium">Indikator</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {scientificVariables.map((v) => (
                                <tr key={v.id} className="hover:bg-[#F7F8FC]">
                                  <td className="py-1 pr-2 font-mono font-semibold text-[#5B3DF5]">{v.symbol}</td>
                                  <td className="px-2 py-1 font-medium text-[#18182F]">{v.name}</td>
                                  <td className="px-2 py-1 font-mono text-[10px] text-[#8386A3]">{v.role}</td>
                                  <td className="px-2 py-1 text-right font-mono font-semibold text-[#18182F]">{v.value}</td>
                                  <td className="pl-2 py-1 text-[10.5px] text-[#525470]">{v.detail}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>,
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B3DF5]">
                          06 · Harapan &amp; Target Evaluasi
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9.5px] text-[#5B3DF5]">
                          2026–2028
                        </span>
                      </div>
                      <div className="space-y-2 text-[11px] leading-snug text-[#525470]">
                        <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                          <span className="font-semibold text-[#18182F]">1. Rebound PPDB (Iₜ ≥ 18–22/thn):</span>{" "}
                          Jadikan capaian BTQ ({btqSummary.latest.rataRataUmum?.toFixed(1)} · {btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz) nilai jual utama agar populasi pulih ke 95–105 PD.
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                          <span className="font-semibold text-[#18182F]">2. Kontrol Mutasi (Oₜ ≤ 4/thn):</span>{" "}
                          Pertahankan tren 25/26–26/27 lewat pendampingan orang tua pra-Semester Ganjil.
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                          <span className="font-semibold text-[#18182F]">3. Konversi PIP ≥ 70% &amp; Klinik UN:</span>{" "}
                          Perbaiki validasi berkas usulan PIP dan pengayaan numerasi-sains kelas VI.
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5">
                          <span className="font-semibold text-[#18182F]">4. Lengkapi Modul No. 2:</span>{" "}
                          Integrasi detail profil PTK TP 26/27 &amp; absensi 1 semester.
                        </div>
                      </div>
                    </div>,
                    {
                      code: "07",
                      text: `Kesimpulan Akhir: SD IUT Miftahul Huda Padang berada pada fase pemulihan retensi (mutasi keluar turun ke ${continuousSummary.latestKeluar.total} di 26/27) dengan keunggulan mutu BTQ (${btqSummary.latest.rataRataUmum?.toFixed(1)}) dan rasio PTK sangat ideal (1:${summary.latest.rasioPdPerGuru.toFixed(1)}). Prioritas yayasan berfokus pada akselerasi PPDB (≥18 siswa/thn), penguatan akademik UN, serta konversi beasiswa PIP untuk mengembalikan kapasitas optimal 6 rombel.`,
                    }
                  )
                )}
              </motion.section>
            );
          })()}

          {/* SLIDE 08: TAHAPAN HARAPAN EVALUASI & SOLUSI TAKTIS */}
          {activeSlide === "roadmap" && (() => {
            const activeSolusi =
              TACTICAL_MODULES.find((m) => m.id === selectedSolusiId) ??
              TACTICAL_MODULES[0];

            const solusiInspector = (
              <div className="space-y-3">
                <div className="flex items-start gap-3 border-b border-slate-200/70 pb-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white">
                    <TacticalModuleArtwork id={activeSolusi.id} className="h-10 w-10" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#18182F] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                        {activeSolusi.code}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-white"
                        style={{ backgroundColor: activeSolusi.accentColor }}
                      >
                        {activeSolusi.statusTag}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-[#18182F]">
                      {activeSolusi.title}
                    </h3>
                    <p className="font-mono text-[10px] text-[#5B3DF5]">
                      {activeSolusi.variableTag}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                  <p className="font-mono text-[9.5px] font-semibold uppercase text-[#D93660]">
                    Evaluasi Kondisi Data
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#525470]">
                    {activeSolusi.evaluation}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-2.5">
                  <p className="font-mono text-[9.5px] font-semibold uppercase text-[#5B3DF5]">
                    Solusi Taktis Terarah
                  </p>
                  <ul className="mt-1 space-y-1 text-[11px] leading-snug text-[#18182F]">
                    {activeSolusi.solutions.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#5B3DF5]" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#5B3DF5]/20 bg-white px-3 py-2">
                  <div>
                    <p className="font-mono text-[9.5px] uppercase text-[#8386A3]">
                      Harapan Evaluasi
                    </p>
                    <p className="text-[11px] font-medium text-[#18182F]">
                      {activeSolusi.expectation}
                    </p>
                  </div>
                  <span className="ml-2 shrink-0 rounded-md bg-[#F4F2FF] px-2 py-1 font-mono text-[10px] font-semibold text-[#5B3DF5]">
                    {activeSolusi.targetKpi}
                  </span>
                </div>
              </div>
            );

            const solusiConclusion = {
              code: "08",
              text: `10 modul solusi taktis memetakan seluruh variabel evaluasi: PPDB dini (≥18–22/thn), kontrol mutasi ≤4/thn, optimalisasi rombel, klinik numerasi UN (+10 poin), keunggulan BTQ (≥90), efisiensi PTK, konversi PIP ≥70%, Tahfidz/BAZNAS, Modul No. 2, dan kemitraan wali.`,
            };

            return (
              <motion.section
                key={`roadmap-${visualMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="flex flex-1 flex-col justify-between gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full border border-[#5B3DF5]/20 bg-[#F4F2FF] px-3 py-0.5 text-[11px] font-medium text-[#5B3DF5]">
                      Arsitektur Solusi &amp; Harapan (01–10)
                    </span>
                    <h2 className="text-base font-semibold tracking-tight text-[#18182F] sm:text-lg">
                      Matriks Visual Evaluasi &amp; Solusi Taktis Seluruh Variabel
                    </h2>
                  </div>
                  <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3DF5]">
                    {visualMode === "3d" ? "3D TACTICAL GRID (10 MODUL)" : "10 MODUL SOLUSI TAKTIS"}
                  </span>
                </div>

                {renderTwoColumn2D(
                  <TacticalRoadmapBoard
                    variant={visualMode}
                    selectedId={activeSolusi.id}
                    onSelect={setSelectedSolusiId}
                  />,
                  solusiInspector,
                  solusiConclusion
                )}
              </motion.section>
            );
          })()}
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
            {SLIDES[activeSlideIndex].code}/{String(SLIDES.length).padStart(2, "0")}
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

      {/* Floating Dedicated Tri-Color Orbital Engineering Pie Menu Launcher */}
      <button
        type="button"
        onClick={() => {
          setPieAnchor(null);
          setPieOpen((v) => !v);
        }}
        aria-label="Buka Pie Menu Slide Switcher"
        title="Pie Menu Slide Switcher (M / Spasi / Klik Kanan)"
        className="no-print group fixed right-5 bottom-5 z-50 flex h-15 w-15 items-center justify-center rounded-full p-[2.5px] transition-transform duration-200 hover:scale-105 active:scale-95"
      >
        {/* Ambient tri-color glow (pink, sea-sky blue, violet) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full opacity-45 blur-md animate-[spin_6s_linear_infinite]"
          style={{
            background:
              "conic-gradient(from 0deg, #F44E77 0deg 115deg, #38BDF8 125deg 235deg, #5B3DF5 245deg 355deg, #F44E77 360deg)",
          }}
        />
        {/* Crisp spinning tri-color orbital bezel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full animate-[spin_4.2s_linear_infinite]"
          style={{
            background:
              "conic-gradient(from 0deg, #F44E77 0deg 108deg, rgba(255,255,255,0.2) 118deg, #38BDF8 124deg 230deg, rgba(255,255,255,0.2) 238deg, #5B3DF5 244deg 350deg, #F44E77 360deg)",
          }}
        />
        {/* White precision core */}
        <span
          className={`relative z-10 flex h-full w-full items-center justify-center rounded-full transition-colors ${
            pieOpen
              ? "bg-[#F4F2FF] shadow-inner"
              : "bg-white/95 shadow-[0_8px_22px_rgba(24,24,47,0.16)] backdrop-blur"
          }`}
        >
          <EngineeringPieIcon
            activeIndex={activeSlideIndex}
            total={SLIDES.length}
            isOpen={pieOpen}
            className="h-11 w-11 transition-transform duration-300 group-hover:scale-105"
          />
        </span>
        <span className="absolute -top-1 -right-1 z-20 rounded-full border border-white bg-[#18182F] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white shadow-sm">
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
