import rawDapodik from "@/data/dapodik-data.json";
import rawSiswaMasuk from "@/data/siswa-masuk-data.json";
import rawBeasiswa from "@/data/beasiswa-data.json";
import rawBtq from "@/data/btq-data.json";
import rawUn from "@/data/un-kelulusan-data.json";
import rawKeadaan from "@/data/keadaan-siswa-data.json";
import rawContinuous from "@/data/continuous-student-data.json";

export interface GenderBreakdown {
  laki: number;
  perempuan: number;
  total: number;
}

export interface DapodikPeriod {
  id: string;
  period: string;
  shortLabel: string;
  tahunAjaran: string;
  semester: string;
  pd: GenderBreakdown;
  guru: GenderBreakdown;
  tendik: GenderBreakdown;
  ptk: GenderBreakdown;
  rasioPdPerGuru: number;
  ptkAuditNote?: string | null;
}

export interface DapodikDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  unitHeader: string;
  periods: DapodikPeriod[];
}

export interface SiswaMasukYear {
  id: string;
  tahunAjaran: string;
  shortLabel: string;
  laki: number;
  perempuan: number;
  total: number;
  lakiPct: number;
  perempuanPct: number;
  shareOf10YearPct: number;
  vsPeakPct: number;
  yoyDelta: number | null;
  yoyPct: number | null;
}

export interface SiswaMasukDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  subtitle: string;
  officialNote: string;
  years: SiswaMasukYear[];
}

export interface BeasiswaYear {
  id: string;
  tahun: string;
  pip: number;
  tahfidz: number;
  baznas: number;
  spm: number;
  total: number;
  sharePct: number;
  yoyDelta: number | null;
  yoyPct: number | null;
}

export interface BeasiswaDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  officialNote: string;
  years: BeasiswaYear[];
  pengusulan2024: {
    title: string;
    total: number;
    byClass: { kelas: string; jumlah: number }[];
  };
}

export interface BtqSubjectStat {
  label: string;
  avg: number;
  min: number;
  max: number;
}

export type BtqSubjectKey =
  | "btq"
  | "tahfidz"
  | "bArab"
  | "praktekIbadah"
  | "bInggris";

export interface BtqCohort {
  id: string;
  angkatan: string;
  tahun: string;
  tanggal: string;
  jumlahLulusan: number;
  hasGrades: boolean;
  rataRataUmum: number | null;
  subjects: Record<BtqSubjectKey, BtqSubjectStat> | null;
  predikatDistribusi: {
    mumtaz90Plus: number;
    mumtazPct: number;
    sangatBaik85_89: number;
    sangatBaikPct: number;
    baikUnder85: number;
    baikPct: number;
  } | null;
  sharePct: number;
}

export interface BtqDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  cohorts: BtqCohort[];
}

export interface UnSubjectStat {
  label: string;
  avg: number;
  min: number;
  max: number;
}

export interface UnCohort {
  id: string;
  tahunAjaran: string;
  shortLabel: string;
  jumlahPeserta: number;
  jumlahMapel: number;
  rataRata: number;
  nilaiTertinggi: number;
  nilaiTerendah: number;
  yoyDelta: number | null;
  sharePct: number;
  subjects: Record<string, UnSubjectStat>;
}

export interface UnDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  auditNote: string;
  cohorts: UnCohort[];
}

export interface KeadaanYearRow {
  id: string;
  tahunAjaran: string;
  shortLabel: string;
  juli: GenderBreakdown;
  desember: GenderBreakdown;
  akhirTahun: GenderBreakdown | null;
}

export interface ClassBreakdownRow {
  kelas: string;
  laki: number;
  perempuan: number;
  total: number;
  sharePct: number;
}

export interface MutasiYearRow {
  id: string;
  tahunAjaran: string;
  shortLabel: string;
  laki: number;
  perempuan: number;
  total: number;
  recordedJml: number;
  auditNote: string | null;
}

export interface KeadaanSiswaDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  yearlyHistory: KeadaanYearRow[];
  latestByClass: ClassBreakdownRow[];
  mutasiYears: MutasiYearRow[];
}

export interface MutasiKeluarYear {
  id: string;
  tahunAjaran: string;
  shortLabel: string;
  ganjil: number;
  genap: number;
  laki: number;
  perempuan: number;
  total: number;
  reasons: {
    mutasi: number;
    dikeluarkan: number;
    putusSekolah: number;
  };
  sharePct: number;
}

export interface ContinuousClassRow {
  kelas: string;
  rombel: string;
  laki: number;
  perempuan: number;
  total: number;
  sharePct: number;
}

export interface ContinuousStudentDataset {
  foundation: string;
  unit: string;
  sourceFile: string;
  sourceTitle: string;
  mutasiKeluarYears: MutasiKeluarYear[];
  tp2627ByClass: ContinuousClassRow[];
  tp2627Summary: {
    tahunAjaran: string;
    laki: number;
    perempuan: number;
    total: number;
    auditNote: string;
  };
}

export interface PendingModule {
  id: string;
  group: "No. 1 — Peserta Didik" | "No. 2 — Kepegawaian";
  title: string;
  description: string;
  status: "Tersedia" | "Tersedia (Parsial)" | "Menunggu Data";
}

export const dapodikData: DapodikDataset = rawDapodik as DapodikDataset;
export const siswaMasukData: SiswaMasukDataset =
  rawSiswaMasuk as SiswaMasukDataset;
export const beasiswaData: BeasiswaDataset = rawBeasiswa as BeasiswaDataset;
export const btqData: BtqDataset = rawBtq as BtqDataset;
export const unData: UnDataset = rawUn as UnDataset;
export const keadaanSiswaData: KeadaanSiswaDataset =
  rawKeadaan as KeadaanSiswaDataset;
export const continuousStudentData: ContinuousStudentDataset =
  rawContinuous as ContinuousStudentDataset;

export const UPCOMING_MODULES: PendingModule[] = [
  {
    id: "mutasi-split",
    group: "No. 1 — Peserta Didik",
    title: "Rincian Mutasi Keluar (2018–2027)",
    description: "79 mutasi keluar aktif (Ganjil/Genap, L/P & alasan keluar).",
    status: "Tersedia",
  },
  {
    id: "pd-terbaru",
    group: "No. 1 — Peserta Didik",
    title: "Lanjutan PD 2024/2025 S2 – 2026/2027 S2",
    description: "16 semester Dapodik + 80 siswa rombel TP 2026/2027 aktif.",
    status: "Tersedia",
  },
  {
    id: "ptk-2026",
    group: "No. 2 — Kepegawaian",
    title: "Profil Detail PTK TP. 2026–2027",
    description: "Rekap 12 PTK aktif; rincian nama/tugas guru menyusul.",
    status: "Tersedia (Parsial)",
  },
  {
    id: "absensi",
    group: "No. 2 — Kepegawaian",
    title: "Absensi 1 Semester",
    description: "Rekap kehadiran, izin, dan sakit PTK.",
    status: "Menunggu Data",
  },
];

export function getDapodikSummary(periods: DapodikPeriod[]) {
  const latest = periods[periods.length - 1];
  const previous = periods[periods.length - 2] ?? latest;
  const first = periods[0];

  const peakPdPeriod = periods.reduce(
    (best, cur) => (cur.pd.total > best.pd.total ? cur : best),
    periods[0]
  );

  const peakPtkPeriod = periods.reduce(
    (best, cur) => (cur.ptk.total > best.ptk.total ? cur : best),
    periods[0]
  );

  const avgPd = Math.round(
    periods.reduce((sum, p) => sum + p.pd.total, 0) / periods.length
  );

  const deltaLatestPd = latest.pd.total - previous.pd.total;
  const deltaLatestPtk = latest.ptk.total - previous.ptk.total;

  return {
    first,
    latest,
    previous,
    peakPdPeriod,
    peakPtkPeriod,
    avgPd,
    deltaLatestPd,
    deltaLatestPtk,
    totalPeriods: periods.length,
  };
}

export function getSiswaMasukSummary(years: SiswaMasukYear[]) {
  const totalMasuk = years.reduce((sum, y) => sum + y.total, 0);
  const totalLaki = years.reduce((sum, y) => sum + y.laki, 0);
  const totalPerempuan = years.reduce((sum, y) => sum + y.perempuan, 0);

  const lakiPctTotal =
    totalMasuk > 0 ? Number(((totalLaki / totalMasuk) * 100).toFixed(1)) : 0;
  const perempuanPctTotal =
    totalMasuk > 0
      ? Number(((totalPerempuan / totalMasuk) * 100).toFixed(1))
      : 0;

  const peakYear = years.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    years[0]
  );
  const lowYear = years.reduce(
    (low, cur) => (cur.total < low.total ? cur : low),
    years[0]
  );
  const latest = years[years.length - 1];
  const avgPerYear = Number((totalMasuk / Math.max(1, years.length)).toFixed(1));

  const dropFromPeakPct =
    peakYear.total > 0
      ? Number(
          (((latest.total - peakYear.total) / peakYear.total) * 100).toFixed(1)
        )
      : 0;

  return {
    totalMasuk,
    totalLaki,
    totalPerempuan,
    lakiPctTotal,
    perempuanPctTotal,
    peakYear,
    lowYear,
    latest,
    avgPerYear,
    dropFromPeakPct,
    totalYears: years.length,
  };
}

export function getBeasiswaSummary(years: BeasiswaYear[]) {
  const totalPenerima = years.reduce((s, y) => s + y.total, 0);
  const pipTotal = years.reduce((s, y) => s + y.pip, 0);
  const tahfidzTotal = years.reduce((s, y) => s + y.tahfidz, 0);
  const baznasTotal = years.reduce((s, y) => s + y.baznas, 0);
  const spmTotal = years.reduce((s, y) => s + y.spm, 0);

  const latest = years[years.length - 1];
  const peakYear = years.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    years[0]
  );

  const categories = [
    {
      id: "pip",
      label: "PIP",
      total: pipTotal,
      pct: Number(((pipTotal / Math.max(1, totalPenerima)) * 100).toFixed(1)),
      color: "#5B3DF5",
    },
    {
      id: "tahfidz",
      label: "Tahfidz",
      total: tahfidzTotal,
      pct: Number(((tahfidzTotal / Math.max(1, totalPenerima)) * 100).toFixed(1)),
      color: "#4796F8",
    },
    {
      id: "baznas",
      label: "BAZNAS",
      total: baznasTotal,
      pct: Number(((baznasTotal / Math.max(1, totalPenerima)) * 100).toFixed(1)),
      color: "#F44E77",
    },
    {
      id: "spm",
      label: "SPM",
      total: spmTotal,
      pct: Number(((spmTotal / Math.max(1, totalPenerima)) * 100).toFixed(1)),
      color: "#BDBCE4",
    },
  ];

  return {
    totalPenerima,
    latest,
    peakYear,
    categories,
    totalYears: years.length,
  };
}

export function getBtqSummary(cohorts: BtqCohort[]) {
  const totalLulusan = cohorts.reduce((s, c) => s + c.jumlahLulusan, 0);
  const latest = cohorts[cohorts.length - 1];
  const gradedCohorts = cohorts.filter((c) => c.hasGrades && c.subjects);
  const prevGraded = gradedCohorts[gradedCohorts.length - 2] ?? latest;
  const avgDelta =
    latest.rataRataUmum !== null && prevGraded.rataRataUmum !== null
      ? Number((latest.rataRataUmum - prevGraded.rataRataUmum).toFixed(1))
      : 0;

  let topGainSubject = { label: "—", avg: 0, delta: 0 };
  let topScoreSubject = { label: "—", avg: 0 };

  if (latest.subjects) {
    const entries = Object.entries(latest.subjects) as [
      BtqSubjectKey,
      BtqSubjectStat,
    ][];
    for (const [key, stat] of entries) {
      if (stat.avg > topScoreSubject.avg) {
        topScoreSubject = { label: stat.label, avg: stat.avg };
      }
      const prevAvg = prevGraded.subjects?.[key]?.avg ?? stat.avg;
      const delta = Number((stat.avg - prevAvg).toFixed(1));
      if (delta > topGainSubject.delta) {
        topGainSubject = { label: stat.label, avg: stat.avg, delta };
      }
    }
  }

  return {
    totalLulusan,
    latest,
    prevGraded,
    avgDelta,
    topGainSubject,
    topScoreSubject,
    totalCohorts: cohorts.length,
  };
}

export function getUnSummary(cohorts: UnCohort[]) {
  const totalPeserta = cohorts.reduce((s, c) => s + c.jumlahPeserta, 0);
  const latest = cohorts[cohorts.length - 1];
  const peakCohort = cohorts.reduce(
    (best, cur) => (cur.rataRata > best.rataRata ? cur : best),
    cohorts[0]
  );

  let weakestLatestSubject = { label: "—", avg: 100 };
  let strongestLatestSubject = { label: "—", avg: 0 };

  for (const stat of Object.values(latest.subjects)) {
    if (stat.avg < weakestLatestSubject.avg) {
      weakestLatestSubject = { label: stat.label, avg: stat.avg };
    }
    if (stat.avg > strongestLatestSubject.avg) {
      strongestLatestSubject = { label: stat.label, avg: stat.avg };
    }
  }

  return {
    totalPeserta,
    latest,
    peakCohort,
    weakestLatestSubject,
    strongestLatestSubject,
    totalCohorts: cohorts.length,
  };
}

export function getKeadaanSiswaSummary(data: KeadaanSiswaDataset) {
  const latestYear = data.yearlyHistory[data.yearlyHistory.length - 1];
  const peakYear = data.yearlyHistory.reduce(
    (best, cur) => (cur.juli.total > best.juli.total ? cur : best),
    data.yearlyHistory[0]
  );
  const totalMutasi = data.mutasiYears.reduce((s, m) => s + m.total, 0);
  const peakMutasi = data.mutasiYears.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    data.mutasiYears[0]
  );
  const largestClass = data.latestByClass.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    data.latestByClass[0]
  );

  return {
    latestYear,
    peakYear,
    totalMutasi,
    peakMutasi,
    largestClass,
    totalLatestStudents: data.latestByClass.reduce((s, c) => s + c.total, 0),
  };
}

export function getContinuousSummary(data: ContinuousStudentDataset) {
  const totalKeluar = data.mutasiKeluarYears.reduce((s, y) => s + y.total, 0);
  const totalGanjil = data.mutasiKeluarYears.reduce((s, y) => s + y.ganjil, 0);
  const totalGenap = data.mutasiKeluarYears.reduce((s, y) => s + y.genap, 0);
  const totalLaki = data.mutasiKeluarYears.reduce((s, y) => s + y.laki, 0);
  const totalPerempuan = data.mutasiKeluarYears.reduce(
    (s, y) => s + y.perempuan,
    0
  );
  const peakKeluar = data.mutasiKeluarYears.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    data.mutasiKeluarYears[0]
  );
  const latestKeluar =
    data.mutasiKeluarYears[data.mutasiKeluarYears.length - 1];
  const reasonsTotal = data.mutasiKeluarYears.reduce(
    (acc, y) => ({
      mutasi: acc.mutasi + y.reasons.mutasi,
      dikeluarkan: acc.dikeluarkan + y.reasons.dikeluarkan,
      putusSekolah: acc.putusSekolah + y.reasons.putusSekolah,
    }),
    { mutasi: 0, dikeluarkan: 0, putusSekolah: 0 }
  );
  const largestTp2627Class = data.tp2627ByClass.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    data.tp2627ByClass[0]
  );

  return {
    totalKeluar,
    totalGanjil,
    totalGenap,
    totalLaki,
    totalPerempuan,
    peakKeluar,
    latestKeluar,
    reasonsTotal,
    largestTp2627Class,
  };
}
