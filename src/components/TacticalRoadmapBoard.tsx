"use client";

import React, { useMemo, useState } from "react";

export type TacticalCategory = "all" | "enrolmen" | "mutu" | "sdm";

export interface TacticalModuleItem {
  id: string;
  code: string;
  category: Exclude<TacticalCategory, "all">;
  title: string;
  subtitle: string;
  variableTag: string;
  statusTag: string;
  accentColor: string;
  evaluation: string;
  solutions: string[];
  expectation: string;
  targetKpi: string;
  worldHeight: number;
}

export const TACTICAL_CATEGORIES: { id: TacticalCategory; label: string }[] = [
  { id: "all", label: "Semua Modul (10)" },
  { id: "enrolmen", label: "Enrolmen & Retensi" },
  { id: "mutu", label: "Mutu & BTQ" },
  { id: "sdm", label: "SDM, PIP & Sistem" },
];

export const TACTICAL_MODULES: TacticalModuleItem[] = [
  {
    id: "ppdb",
    code: "01",
    category: "enrolmen",
    title: "PPDB Dini",
    subtitle: "(Target ≥ 18–22 Siswa/Thn)",
    variableTag: "X₁ · Daya Tarik PPDB",
    statusTag: "Prioritas Kritis",
    accentColor: "#F44E77",
    evaluation:
      "Siswa masuk turun -57.1% dari puncak 28 (22/23) ke 12 anak (24/25), di bawah rata-rata 10 tahun (17.7/thn).",
    solutions: [
      "Jadikan prestasi BTQ (avg 90.1 · 52.4% Mumtaz) materi utama promosi ke TK/RA sekitar.",
      "Buka gelombang PPDB dini berbasis rekomendasi alumni & wali murid.",
    ],
    expectation: "Intake kembali pulih ke ≥ 18–22 siswa baru per tahun.",
    targetKpi: "12 → 20+ PD/thn",
    worldHeight: 3.35,
  },
  {
    id: "retensi",
    code: "02",
    category: "enrolmen",
    title: "Kontrol Mutasi",
    subtitle: "(Outflow ≤ 4 Siswa/Thn)",
    variableTag: "X₂ · Mutasi Keluar",
    statusTag: "Tren Membaik",
    accentColor: "#10B981",
    evaluation:
      "Akumulasi 79 keluar (74.7% terjadi di Semester Ganjil); usai puncak 17 (23/24) & 15 (24/25), berhasil turun ke 3 (25/26) & 4 (26/27).",
    solutions: [
      "Sesi konseling & survei kepuasan wali murid pra-Semester Ganjil (Mei–Juli).",
      "Deteksi dini kendala biaya atau adaptasi belajar sebelum pindah sekolah.",
    ],
    expectation: "Mutasi keluar konsisten ≤ 4 siswa/tahun (retensi ≥ 95%).",
    targetKpi: "≤ 4 Keluar/thn",
    worldHeight: 2.85,
  },
  {
    id: "rombel",
    code: "03",
    category: "enrolmen",
    title: "Kapasitas Rombel",
    subtitle: "(95–105 PD · 6 Kelas)",
    variableTag: "Y₁ · Populasi Aktif",
    statusTag: "Kapasitas Longgar",
    accentColor: "#5B3DF5",
    evaluation:
      "Populasi terkini 79 PD (26/27 S2) & 80 PD di TP 26/27 S1 (seimbang 40L/40P); kelas menengah seperti Kelas 4 (10) masih menyisakan kursi.",
    solutions: [
      "Fokuskan pengisian kursi kosong Kelas 2–5 lewat jalur mutasi masuk terverifikasi.",
      "Kawal angkatan gemuk Kelas 1 (17) & Kelas 6 (16) agar transisi mulus.",
    ],
    expectation: "Populasi sekolah pulih bertahap menuju 95–105 PD aktif.",
    targetKpi: "16–18 Siswa/Kls",
    worldHeight: 2.75,
  },
  {
    id: "klinik-un",
    code: "04",
    category: "mutu",
    title: "Klinik Numerasi",
    subtitle: "(Target Rerata UN ≥ 65.0)",
    variableTag: "Y₂ · Numerasi & Sains",
    statusTag: "Perlu Intervensi",
    accentColor: "#F44E77",
    evaluation:
      "Rerata 56 peserta UN/UAS terkini 55.22 (turun dari puncak 66.29); Matematika (37.8) tertinggal jauh dari IPA (74.5) & PAI (71.3).",
    solutions: [
      "Program klinik pengayaan numerasi & B. Indonesia terstruktur mulai awal Kelas V.",
      "Pemetaan try-out diagnostik per indikator soal untuk siswa di bawah KKM.",
    ],
    expectation: "Skor rata-rata ujian akhir Kelas VI naik +10 poin menuju ≥ 65.0.",
    targetKpi: "55.2 → 65.0+",
    worldHeight: 3.1,
  },
  {
    id: "btq-brand",
    code: "05",
    category: "mutu",
    title: "Unggulan BTQ",
    subtitle: "(Avg ≥ 90 · 60% Mumtaz)",
    variableTag: "Y₂ · Mutu Al-Qur'an",
    statusTag: "Aset Juara",
    accentColor: "#F59E0B",
    evaluation:
      "44 lulusan BTQ (A2–A4) melonjak ke rata-rata 90.1 (+3.8 vs A3) dengan 52.4% Mumtaz ≥90 dan lonjakan Kitabah +12.7 poin.",
    solutions: [
      "Standarisasi sertifikat resmi BTQ sebagai nilai jual utama promosi PPDB.",
      "Gelar wisuda tahfizh & ekspos publik capaian Al-Qur'an setiap akhir tahun.",
    ],
    expectation: "Rata-rata bertahan ≥ 90.0 dan predikat Mumtaz naik menuju ≥ 60%.",
    targetKpi: "Avg ≥ 90.0",
    worldHeight: 3.55,
  },
  {
    id: "ptk-rasio",
    code: "06",
    category: "sdm",
    title: "Efisiensi PTK",
    subtitle: "(Rasio Ideal 1 : 12–15)",
    variableTag: "X₃ · Kapasitas SDM",
    statusTag: "Sangat Ideal",
    accentColor: "#5B3DF5",
    evaluation:
      "12 PTK (8 Guru · 4 Tendik) stabil 16 semester dengan rasio sangat ringan 1 : 9.9 (jauh di bawah ambang maksimal 1:28).",
    solutions: [
      "Optimalkan jam bimbingan guru untuk Klinik UN & ekstrakurikuler Al-Qur'an.",
      "Tunda rekrutmen guru tetap baru hingga populasi melewati 110 siswa.",
    ],
    expectation: "Ekspansi siswa hingga 105 PD terserap penuh tanpa beban gaji baru.",
    targetKpi: "1:9.9 → 1:13.0",
    worldHeight: 3.25,
  },
  {
    id: "beasiswa-pip",
    code: "07",
    category: "sdm",
    title: "Konversi PIP",
    subtitle: "(Realisasi ≥ 70% Usulan)",
    variableTag: "X₄ · Beasiswa Kemdikbud",
    statusTag: "Gap Realisasi",
    accentColor: "#4796F8",
    evaluation:
      "Usulan PIP 2024 mencapai 60 anak, namun yang berhasil cair baru 25 penerima (realisasi 41.7%) akibat selisih validasi berkas.",
    solutions: [
      "Audit sinkronisasi NIK, NISN & status DTKS keluarga 1 bulan sebelum tenggat Dapodik.",
      "Pendampingan aktivasi rekening & kelengkapan administrasi orang tua.",
    ],
    expectation: "Tingkat pencairan PIP naik dari 41.7% menjadi ≥ 70% usulan.",
    targetKpi: "41.7% → ≥ 70%",
    worldHeight: 2.65,
  },
  {
    id: "tahfidz-baznas",
    code: "08",
    category: "mutu",
    title: "Tahfidz & BAZNAS",
    subtitle: "(Jaring Retensi Ekonomi)",
    variableTag: "X₄ · Skema Internal/Mitra",
    statusTag: "Penopang Mutu",
    accentColor: "#2873D9",
    evaluation:
      "77 beasiswa (2018–2024) ditopang PIP (51.9%) & Tahfidz (27.3%), mencapai puncak 30 anak (+87.5% YoY) pada 2024.",
    solutions: [
      "Arahkan siswa berprestasi BTQ/Tahfidz ke beasiswa internal pembebasan SPP.",
      "Perluas kemitraan zakat BAZNAS bagi keluarga prasejahtera non-PIP.",
    ],
    expectation: "Cakupan beasiswa terjaga ≥ 30 penerima/tahun tanpa putus sekolah.",
    targetKpi: "≥ 30 Penerima/thn",
    worldHeight: 2.9,
  },
  {
    id: "sistem-audit",
    code: "09",
    category: "sdm",
    title: "Analitik & PTK",
    subtitle: "(Modul No. 2 & Audit Sync)",
    variableTag: "Tata Kelola · Zero-Bias",
    statusTag: "Tahap Integrasi",
    accentColor: "#5B3DF5",
    evaluation:
      "7 berkas teraudit (mengoreksi typo PTK 11/18 → 12 & total PIP 77), namun detail PTK TP 26/27 & Absensi 1 Semester masih menunggu unggahan.",
    solutions: [
      "Jalankan audit otomatis tiap awal semester sebelum rapat evaluasi yayasan.",
      "Tambahkan Modul No. 2 (Detail Profil PTK 26/27 & Kehadiran Guru 1 Semester).",
    ],
    expectation: "100% indikator Peserta Didik & Kepegawaian terhubung real-time bebas bias.",
    targetKpi: "10/10 Sinkron",
    worldHeight: 3.05,
  },
  {
    id: "portal-wali",
    code: "10",
    category: "enrolmen",
    title: "Kemitraan Wali",
    subtitle: "(Loyalitas & Transparansi)",
    variableTag: "X₁ · X₂ Ekosistem",
    statusTag: "Penguat Retensi",
    accentColor: "#4796F8",
    evaluation:
      "Mutasi keluar paling banyak terjadi saat transisi kelas (74.7% di Ganjil), menandakan perlunya komunikasi progres anak yang lebih rutin.",
    solutions: [
      "Bagikan laporan perkembangan BTQ & akademik semesteran secara visual ke wali murid.",
      "Libatkan paguyuban orang tua dalam program duta PPDB & kegiatan tahfizh.",
    ],
    expectation: "Kepuasan & rujukan orang tua menopang PPDB berkelanjutan.",
    targetKpi: "Retensi ≥ 95%",
    worldHeight: 2.95,
  },
];

/** Detailed multi-tone engineering SVG artwork per tactical module. */
export function TacticalModuleArtwork({
  id,
  className = "h-16 w-16",
}: {
  id: string;
  className?: string;
}) {
  switch (id) {
    case "ppdb":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="8" y="42" width="10" height="12" rx="2" fill="#BDBCE4" stroke="#18182F" strokeWidth="2" />
          <rect x="23" y="32" width="10" height="22" rx="2" fill="#4796F8" stroke="#18182F" strokeWidth="2" />
          <rect x="38" y="18" width="10" height="36" rx="2" fill="#5B3DF5" stroke="#18182F" strokeWidth="2" />
          <path d="M10 30 L28 18 L48 12" fill="none" stroke="#F44E77" strokeWidth="3" strokeLinecap="round" />
          <path d="M41 9 L50 11 L47 20" fill="none" stroke="#F44E77" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="52" cy="46" r="7" fill="#ECFDF5" stroke="#18182F" strokeWidth="2" />
          <path d="M49 46 H55 M52 43 V49" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "retensi":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 8 L50 15 V30 C50 42 42 51 32 56 C22 51 14 42 14 30 V15 Z"
            fill="#E0F2FE"
            stroke="#18182F"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M32 14 L44 19 V30 C44 38 38 45 32 49 C26 45 20 38 20 30 V19 Z" fill="#4796F8" fillOpacity="0.35" />
          <circle cx="32" cy="31" r="10" fill="#10B981" stroke="#18182F" strokeWidth="2" />
          <path d="M27.5 31.2 L30.8 34.4 L37 27.8" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "rombel":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="34" width="18" height="16" rx="3" fill="#4796F8" stroke="#18182F" strokeWidth="2" />
          <rect x="34" y="34" width="20" height="16" rx="3" fill="#F59E0B" stroke="#18182F" strokeWidth="2" />
          <rect x="21" y="16" width="22" height="16" rx="3" fill="#5B3DF5" stroke="#18182F" strokeWidth="2" />
          <path d="M27 22 H37 M27 26 H34" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="17" r="6" fill="#F44E77" stroke="#18182F" strokeWidth="2" />
          <circle cx="48" cy="17" r="2" fill="#FFFFFF" />
        </svg>
      );
    case "klinik-un":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="12" width="32" height="42" rx="4" fill="#FFFFFF" stroke="#18182F" strokeWidth="2.2" />
          <rect x="23" y="8" width="14" height="7" rx="2" fill="#5B3DF5" stroke="#18182F" strokeWidth="2" />
          <path d="M21 24 H39 M21 32 H34 M21 40 H31" stroke="#4796F8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="45" cy="44" r="10" fill="#10B981" stroke="#18182F" strokeWidth="2" />
          <path d="M40.5 44 L43.6 47.2 L49.8 40.8" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "btq-brand":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 18 C18 14 27 16 32 22 C37 16 46 14 54 18 V48 C46 44 37 46 32 51 C27 46 18 44 10 48 Z" fill="#F4F2FF" stroke="#18182F" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 22 V51" stroke="#5B3DF5" strokeWidth="2.2" />
          <path d="M16 26 H26 M16 33 H25 M38 26 H48 M39 33 H48" stroke="#4796F8" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="49" cy="17" r="7" fill="#F59E0B" stroke="#18182F" strokeWidth="2" />
          <path d="M49 13 L50.5 16 L53.5 16.5 L51.2 18.6 L51.8 21.5 L49 20 L46.2 21.5 L46.8 18.6 L44.5 16.5 L47.5 16 Z" fill="#FFFFFF" />
        </svg>
      );
    case "ptk-rasio":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="20" width="16" height="32" rx="3" fill="#4796F8" stroke="#18182F" strokeWidth="2" />
          <rect x="38" y="20" width="16" height="32" rx="3" fill="#5B3DF5" stroke="#18182F" strokeWidth="2" />
          <path d="M14 28 H22 M14 35 H22 M42 28 H50 M42 35 H50" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M27 32 H37 M34 28 L38 32 L34 36" fill="none" stroke="#10B981" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="13" r="6" fill="#F44E77" stroke="#18182F" strokeWidth="2" />
        </svg>
      );
    case "beasiswa-pip":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="12" y="10" width="32" height="40" rx="4" fill="#EFF6FF" stroke="#18182F" strokeWidth="2.2" />
          <path d="M19 20 H37 M19 28 H37 M19 36 H29" stroke="#5B3DF5" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="44" cy="43" r="10" fill="#4796F8" stroke="#18182F" strokeWidth="2.2" />
          <path d="M40 43.5 L42.8 46.2 L48.5 40.5" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="47" cy="16" r="5" fill="#F59E0B" stroke="#18182F" strokeWidth="2" />
        </svg>
      );
    case "tahfidz-baznas":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="14" y="16" width="24" height="24" rx="4" fill="#FFFFFF" stroke="#18182F" strokeWidth="2.2" />
          <path d="M21 23 L31 33 M31 23 L21 33" stroke="#F44E77" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="43" cy="39" r="11" fill="#F59E0B" stroke="#18182F" strokeWidth="2.2" />
          <path d="M39 39.5 L42 42.5 L48 36" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 48 H30" stroke="#4796F8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "sistem-audit":
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="12" width="44" height="32" rx="4" fill="#FFFFFF" stroke="#18182F" strokeWidth="2.2" />
          <path d="M17 36 L26 26 L34 31 L46 19" fill="none" stroke="#10B981" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="46" cy="19" r="3" fill="#5B3DF5" />
          <rect x="18" y="34" width="6" height="6" rx="1" fill="#4796F8" />
          <rect x="28" y="31" width="6" height="9" rx="1" fill="#5B3DF5" />
          <rect x="38" y="25" width="6" height="15" rx="1" fill="#18182F" />
          <path d="M24 52 H40 M32 44 V52" stroke="#18182F" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="11" y="16" width="24" height="36" rx="3" fill="#18182F" />
          <rect x="16" y="22" width="5" height="5" rx="1" fill="#4796F8" />
          <rect x="25" y="22" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="16" y="31" width="5" height="5" rx="1" fill="#FFFFFF" />
          <rect x="25" y="31" width="5" height="5" rx="1" fill="#4796F8" />
          <rect x="38" y="26" width="15" height="26" rx="3" fill="#4796F8" stroke="#18182F" strokeWidth="2" />
          <circle cx="46" cy="16" r="6" fill="#10B981" stroke="#18182F" strokeWidth="2" />
          <circle cx="46" cy="16" r="2.2" fill="#FFFFFF" />
        </svg>
      );
  }
}

/** Clean 2x5 Engineering Tactical Showcase matching modular card blueprint. */
export default function TacticalRoadmapBoard({
  selectedId,
  onSelect,
  variant = "2d",
}: {
  selectedId: string;
  onSelect: (id: string) => void;
  variant?: "3d" | "2d";
}) {
  const [category, setCategory] = useState<TacticalCategory>("all");
  const is3d = variant === "3d";

  const visibleModules = useMemo(() => {
    if (category === "all") return TACTICAL_MODULES;
    return TACTICAL_MODULES.filter((m) => m.category === category);
  }, [category]);

  return (
    <div className="bg-diagram-grid flex-1 rounded-2xl border border-slate-200/80 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {TACTICAL_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                active
                  ? "bg-[#18182F] text-white shadow-xs"
                  : "border border-slate-200/90 bg-white/95 text-[#525470] hover:border-[#5B3DF5]/40 hover:text-[#18182F]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <div
        className={`grid grid-cols-2 gap-3.5 sm:grid-cols-5 ${
          is3d ? "[perspective:1200px]" : ""
        }`}
      >
        {visibleModules.map((mod) => {
          const active = mod.id === selectedId;
          return (
            <button
              key={mod.id}
              data-variant={variant}
              type="button"
              onClick={() => onSelect(mod.id)}
              className={`group relative flex flex-col items-center justify-between rounded-2xl border bg-white px-3 pt-8 pb-4 text-center transition-all duration-200 ${
                is3d
                  ? active
                    ? "-translate-y-1 border-[#5B3DF5] ring-2 ring-[#5B3DF5]/25 shadow-[0_16px_32px_rgba(91,61,245,0.22),0_4px_0_#5B3DF5]"
                    : "border-slate-200/95 shadow-[0_10px_22px_rgba(24,24,47,0.09),0_4px_0_#E2E8F0] hover:-translate-y-1.5 hover:border-[#5B3DF5]/50 hover:[transform:rotateX(4deg)_rotateY(-2deg)]"
                  : active
                    ? "-translate-y-0.5 border-[#5B3DF5] ring-2 ring-[#5B3DF5]/25 shadow-[0_12px_28px_rgba(91,61,245,0.16)]"
                    : "border-slate-200/90 shadow-[0_6px_18px_rgba(24,24,47,0.06)] hover:-translate-y-0.5 hover:border-[#5B3DF5]/45"
              }`}
            >
              <span
                className={`absolute top-2.5 left-2.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                  active
                    ? "border-[#5B3DF5]/30 bg-[#5B3DF5] text-white"
                    : "border-slate-200 bg-[#F7F8FC] text-[#64748B]"
                }`}
              >
                {mod.code}
              </span>

              <div className="my-2 transition-transform duration-150 group-hover:scale-105">
                <TacticalModuleArtwork id={mod.id} className="h-14 w-14" />
              </div>

              <div className="mt-1 space-y-0.5">
                <p className="text-xs font-semibold tracking-tight text-[#18182F] sm:text-[13px]">
                  {mod.title}
                </p>
                <p className="text-[10px] leading-tight text-[#64748B]">
                  {mod.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
