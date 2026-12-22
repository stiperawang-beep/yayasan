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
} from "@/lib/evaluasi";
import { TACTICAL_MODULES } from "@/components/TacticalRoadmapBoard";

export type ExportFormatId = "pdf" | "docx" | "pptx";

export interface ExportProgressState {
  format: ExportFormatId;
  progress: number;
  stage: string;
}

type ProgressCallback = (state: ExportProgressState) => void;

const STUDIO_VIOLET = "5B3DF5";
const STUDIO_BLUE = "4796F8";
const STUDIO_ROSE = "F44E77";
const STUDIO_NAVY = "18182F";
const STUDIO_SLATE = "525470";
const STUDIO_MUTED = "8386A3";
const STUDIO_LAVENDER = "BDBCE4";
const STUDIO_SURFACE = "F7F8FC";
const STUDIO_BORDER = "E2E8F0";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Generates an executive, strictly non-PII Microsoft Word (.docx) evaluation report
 * synchronized with all 7 verified Yayasan Miftahul Huda Padang datasets.
 */
export async function exportToWordDocx(
  onProgress?: ProgressCallback
): Promise<string> {
  const filename = "Evaluasi-Yayasan-Miftahul-Huda-Padang.docx";
  onProgress?.({
    format: "docx",
    progress: 14,
    stage: "Menyiapkan mesin dokumen Word...",
  });
  await sleep(160);

  const docx = await import("docx");
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Footer,
    Header,
    HeadingLevel,
    Packer,
    PageBreak,
    PageNumber,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableRow,
    TextRun,
    WidthType,
  } = docx;

  onProgress?.({
    format: "docx",
    progress: 38,
    stage: "Menyusun ringkasan 7 sumber data teraudit...",
  });
  await sleep(160);

  const dapodikSummary = getDapodikSummary(dapodikData.periods);
  const continuousSummary = getContinuousSummary(continuousStudentData);
  const siswaMasukSummary = getSiswaMasukSummary(siswaMasukData.years);
  const beasiswaSummary = getBeasiswaSummary(beasiswaData.years);
  const btqSummary = getBtqSummary(btqData.cohorts);
  const unSummary = getUnSummary(unData.cohorts);
  const keadaanSummary = getKeadaanSiswaSummary(keadaanSiswaData);

  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: STUDIO_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: STUDIO_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: STUDIO_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: STUDIO_BORDER },
  };

  const makeHeading = (code: string, title: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 280, after: 120 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 8, color: STUDIO_VIOLET },
      },
      children: [
        new TextRun({
          text: `${code}  `,
          bold: true,
          color: STUDIO_VIOLET,
          size: 24,
          font: "Calibri",
        }),
        new TextRun({
          text: title,
          bold: true,
          color: STUDIO_NAVY,
          size: 24,
          font: "Calibri",
        }),
      ],
    });

  const makeBody = (text: string, opts?: { bold?: boolean; muted?: boolean }) =>
    new Paragraph({
      spacing: { before: 60, after: 100 },
      children: [
        new TextRun({
          text,
          bold: opts?.bold ?? false,
          color: opts?.muted ? STUDIO_MUTED : STUDIO_SLATE,
          size: 20,
          font: "Calibri",
        }),
      ],
    });

  const makeBullet = (label: string, detail: string) =>
    new Paragraph({
      bullet: { level: 0 },
      spacing: { before: 40, after: 60 },
      children: [
        new TextRun({
          text: `${label}: `,
          bold: true,
          color: STUDIO_NAVY,
          size: 20,
          font: "Calibri",
        }),
        new TextRun({
          text: detail,
          color: STUDIO_SLATE,
          size: 20,
          font: "Calibri",
        }),
      ],
    });

  const makeStyledTable = (
    headers: string[],
    rows: (string | number)[][],
    colWidthsPct?: number[]
  ) => {
    const widths =
      colWidthsPct ??
      headers.map(() => Math.floor(100 / Math.max(1, headers.length)));

    const headerRow = new TableRow({
      tableHeader: true,
      children: headers.map(
        (header, idx) =>
          new TableCell({
            width: { size: widths[idx], type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: STUDIO_NAVY, color: "auto" },
            borders: cellBorders,
            margins: { top: 90, bottom: 90, left: 110, right: 110 },
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: header,
                    bold: true,
                    color: "FFFFFF",
                    size: 18,
                    font: "Calibri",
                  }),
                ],
              }),
            ],
          })
      ),
    });

    const dataRows = rows.map(
      (row, rowIdx) =>
        new TableRow({
          children: row.map(
            (val, cellIdx) =>
              new TableCell({
                width: { size: widths[cellIdx], type: WidthType.PERCENTAGE },
                shading: {
                  type: ShadingType.CLEAR,
                  fill: rowIdx % 2 === 1 ? STUDIO_SURFACE : "FFFFFF",
                  color: "auto",
                },
                borders: cellBorders,
                margins: { top: 75, bottom: 75, left: 110, right: 110 },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: String(val),
                        bold: cellIdx === 0,
                        color: cellIdx === 0 ? STUDIO_NAVY : STUDIO_SLATE,
                        size: 18,
                        font: "Calibri",
                      }),
                    ],
                  }),
                ],
              })
          ),
        })
    );

    return new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [headerRow, ...dataRows],
    });
  };

  onProgress?.({
    format: "docx",
    progress: 64,
    stage: "Membangun tabel analitik & 10 solusi taktis...",
  });
  await sleep(160);

  const generatedDate = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date());

  const doc = new Document({
    creator: "Yayasan Sekolah Miftahul Huda Padang",
    title: "Laporan Evaluasi Eksekutif SD IUT Miftahul Huda Padang",
    description:
      "Ringkasan eksekutif non-PII berbasis 7 sumber data teraudit Yayasan Sekolah Miftahul Huda Padang.",
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${dapodikData.foundation} · ${dapodikData.unit} · Laporan Eksekutif Non-PII`,
                    color: STUDIO_MUTED,
                    size: 16,
                    font: "Calibri",
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `Dicetak ${generatedDate} · Halaman `,
                    color: STUDIO_MUTED,
                    size: 16,
                    font: "Calibri",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    color: STUDIO_NAVY,
                    bold: true,
                    size: 16,
                  }),
                  new TextRun({
                    text: " dari ",
                    color: STUDIO_MUTED,
                    size: 16,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    color: STUDIO_NAVY,
                    bold: true,
                    size: 16,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            spacing: { before: 120, after: 80 },
            children: [
              new TextRun({
                text: "LAPORAN EVALUASI EKSEKUTIF YAYASAN",
                bold: true,
                color: STUDIO_VIOLET,
                size: 20,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 100 },
            children: [
              new TextRun({
                text: `${dapodikData.foundation} — ${dapodikData.unit}`,
                bold: true,
                color: STUDIO_NAVY,
                size: 34,
                font: "Calibri",
              }),
            ],
          }),
          makeBody(
            `Konsolidasi menyeluruh 7 sumber data teraudit (Dapodik 16 semester 2019/2020 S1–2026/2027 S2, Continuous Student Data Management TP 2026/2027 & Mutasi Keluar 2018–2027, Siswa Masuk 10 Tahun, Program Beasiswa, Nilai UN Kelas 6, Nilai BTQ & Tahfidz, serta Keadaan Siswa 2024/2025). Seluruh tabel diagregasi tanpa identitas pribadi siswa (Non-PII).`,
            { muted: true }
          ),

          makeHeading("01", "Ringkasan KPI Eksekutif & Tren Dapodik 16 Semester"),
          makeStyledTable(
            ["Indikator Utama", "Nilai Audit", "Pembanding / Catatan"],
            [
              [
                "Peserta Didik Aktif (TP 2026/2027 S2)",
                `${dapodikSummary.latest.pd.total} PD (L ${dapodikSummary.latest.pd.laki} / P ${dapodikSummary.latest.pd.perempuan})`,
                `Kontraksi vs puncak ${dapodikSummary.peakPdPeriod.pd.total} PD (${dapodikSummary.peakPdPeriod.shortLabel})`,
              ],
              [
                "Rombel Berkelanjutan (TP 2026/2027)",
                `${continuousStudentData.tp2627Summary.total} PD`,
                `6 rombel aktif · terbanyak ${continuousSummary.largestTp2627Class.kelas} (${continuousSummary.largestTp2627Class.total} PD)`,
              ],
              [
                "Siswa Masuk 10 Tahun (2015–2025)",
                `${siswaMasukSummary.totalMasuk} siswa (${siswaMasukSummary.avgPerYear}/thn)`,
                `Puncak ${siswaMasukSummary.peakYear.total} (${siswaMasukSummary.peakYear.tahunAjaran}) · Terkini ${siswaMasukSummary.latest.total} (${siswaMasukSummary.dropFromPeakPct}%)`,
              ],
              [
                "Mutasi Keluar Detail (2018–2027)",
                `${continuousSummary.totalKeluar} siswa keluar`,
                `Ganjil ${continuousSummary.totalGanjil} / Genap ${continuousSummary.totalGenap} · Putus sekolah: ${continuousSummary.reasonsTotal.putusSekolah}`,
              ],
              [
                "Program Beasiswa (2021–2024)",
                `${beasiswaSummary.totalPenerima} penerima`,
                `PIP ${beasiswaSummary.categories[0].total} (${beasiswaSummary.categories[0].pct}%) · Usulan 2024: ${beasiswaData.pengusulan2024.total} calon`,
              ],
              [
                "Capaian UN Kelas 6 & BTQ",
                `UN ${unSummary.totalPeserta} · BTQ ${btqSummary.totalLulusan}`,
                `UN 23/24 avg ${unSummary.latest.rataRata} · BTQ A4 avg ${btqSummary.latest.rataRataUmum} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz)`,
              ],
              [
                "Tenaga Kependidikan (PTK) Aktif",
                `${dapodikSummary.latest.ptk.total} PTK (${dapodikSummary.latest.guru.total} Guru + ${dapodikSummary.latest.tendik.total} Tendik)`,
                `Rasio 1:${dapodikSummary.latest.rasioPdPerGuru} murid/guru`,
              ],
            ],
            [32, 28, 40]
          ),

          makeBody(""),
          makeStyledTable(
            ["Periode Dapodik", "PD (L/P)", "PD Total", "Guru", "Tendik", "PTK", "Rasio PD/Guru"],
            dapodikData.periods.map((p) => [
              p.period,
              `${p.pd.laki} / ${p.pd.perempuan}`,
              p.pd.total,
              p.guru.total,
              p.tendik.total,
              p.ptk.total,
              `1 : ${p.rasioPdPerGuru}`,
            ]),
            [26, 15, 11, 10, 10, 10, 18]
          ),

          new Paragraph({ children: [new PageBreak()] }),
          makeHeading("02", "Siswa Masuk, Rombel 26/27 & Mutasi Keluar (2015–2027)"),
          makeBody(
            `Terjadi gap signifikan antara penurunan siswa masuk (-57.1% dari puncak ${siswaMasukSummary.peakYear.total} ke ${siswaMasukSummary.latest.total}) dengan akumulasi mutasi keluar (${continuousSummary.totalKeluar} siswa pada 2018–2027, puncak ${continuousSummary.peakKeluar.total} pada ${continuousSummary.peakKeluar.shortLabel}).`
          ),
          makeStyledTable(
            ["Tahun Ajaran (Mutasi Keluar)", "Ganjil", "Genap", "Laki-laki", "Perempuan", "Total Keluar"],
            continuousStudentData.mutasiKeluarYears.map((m) => [
              m.tahunAjaran,
              m.ganjil,
              m.genap,
              m.laki,
              m.perempuan,
              m.total,
            ]),
            [30, 14, 14, 14, 14, 14]
          ),
          makeBody(""),
          makeStyledTable(
            ["Kelas / Rombel TP 2026/2027", "Laki-laki", "Perempuan", "Total", "Porsi"],
            continuousStudentData.tp2627ByClass.map((c) => [
              `${c.kelas} (${c.rombel})`,
              c.laki,
              c.perempuan,
              c.total,
              `${c.sharePct}%`,
            ]),
            [32, 17, 17, 17, 17]
          ),

          makeHeading("03", "Program Beasiswa (2021–2024) & Keadaan Siswa 24/25"),
          makeStyledTable(
            ["Tahun", "PIP", "Tahfidz", "BAZNAS", "SPM", "Total", "YoY"],
            beasiswaData.years.map((y) => [
              y.tahun,
              y.pip,
              y.tahfidz,
              y.baznas,
              y.spm,
              y.total,
              y.yoyPct === null ? "Base" : `${y.yoyPct > 0 ? "+" : ""}${y.yoyPct}%`,
            ]),
            [16, 13, 13, 13, 13, 14, 18]
          ),
          makeBody(""),
          makeStyledTable(
            ["Kelas (Keadaan 24/25)", "Laki-laki", "Perempuan", "Total", "Porsi"],
            keadaanSiswaData.latestByClass.map((c) => [
              c.kelas,
              c.laki,
              c.perempuan,
              c.total,
              `${c.sharePct}%`,
            ]),
            [28, 18, 18, 18, 18]
          ),

          new Paragraph({ children: [new PageBreak()] }),
          makeHeading("04", "Kelulusan UN Kelas 6 & Keunggulan Nilai BTQ"),
          makeBody(
            `Kontras mutu terlihat jelas: nilai BTQ/Tahfidz Angkatan 4 mencapai rata-rata ${btqSummary.latest.rataRataUmum} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz), sedangkan rata-rata UN Kelas 6 TP 2023/2024 berada pada angka ${unSummary.latest.rataRata} dengan titik terlemah pada ${unSummary.weakestLatestSubject.label} (${unSummary.weakestLatestSubject.avg}).`
          ),
          makeStyledTable(
            ["Kohort UN Kelas 6", "Peserta", "Rata-rata", "Tertinggi", "Terendah", "Delta YoY"],
            unData.cohorts.map((c) => [
              c.tahunAjaran,
              c.jumlahPeserta,
              c.rataRata,
              c.nilaiTertinggi,
              c.nilaiTerendah,
              c.yoyDelta === null ? "Base" : `${c.yoyDelta > 0 ? "+" : ""}${c.yoyDelta}`,
            ]),
            [26, 14, 15, 15, 15, 15]
          ),
          makeBody(""),
          makeStyledTable(
            ["Angkatan BTQ", "Tanggal", "Lulusan", "Rata-rata", "Mumtaz (>=90)"],
            btqData.cohorts.map((c) => [
              c.angkatan,
              c.tanggal,
              c.jumlahLulusan,
              c.rataRataUmum ?? "N/A",
              c.predikatDistribusi
                ? `${c.predikatDistribusi.mumtaz90Plus} (${c.predikatDistribusi.mumtazPct}%)`
                : "Catatan lulusan",
            ]),
            [22, 22, 16, 16, 24]
          ),

          makeHeading("05", "Pemodelan Variabel Ilmiah, Evaluasi & Kesimpulan Akhir"),
          makeBullet(
            "X1 (Daya Tarik PPDB)",
            `Intake turun dari ${siswaMasukSummary.peakYear.total} menjadi ${siswaMasukSummary.latest.total} siswa/tahun (-57.1%).`
          ),
          makeBullet(
            "X2 (Retensi Internal)",
            `Mutasi keluar 2018–2027 mencapai ${continuousSummary.totalKeluar} siswa; perlu penguncian retensi <= 4 siswa/tahun.`
          ),
          makeBullet(
            "X3 (Diferensiasi Keagamaan BTQ)",
            `Keunggulan kompetitif kuat dengan rata-rata ${btqSummary.latest.rataRataUmum} (${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz).`
          ),
          makeBullet(
            "X4 (Akses & Ekosistem Beasiswa)",
            `Konversi ${beasiswaData.pengusulan2024.total} calon usulan 2024 perlu dipercepat agar menjaga daya beli wali murid.`
          ),
          makeBullet(
            "Y1 & Y2 (Stabilitas Populasi & Daya Saing Akademik)",
            `Pertumbuhan riil Y1 = X1 - X2 + X4 masih negatif saat ini; pemulihan membutuhkan rekrutmen PPDB dini >= 18–22 PD/tahun dan klinik numerasi UN +10 poin.`
          ),

          new Paragraph({ children: [new PageBreak()] }),
          makeHeading("06", "Tahapan Harapan Evaluasi & 10 Modul Solusi Taktis"),
          makeStyledTable(
            ["No", "Modul & Variabel", "Evaluasi Kondisi", "Solusi Taktis", "Target KPI"],
            TACTICAL_MODULES.map((m) => [
              m.code,
              `${m.title} (${m.variableTag})`,
              m.evaluation,
              m.solutions.join(" | "),
              `${m.targetKpi} — ${m.expectation}`,
            ]),
            [6, 18, 24, 30, 22]
          ),
        ],
      },
    ],
  });

  onProgress?.({
    format: "docx",
    progress: 88,
    stage: "Mengompresi paket OOXML (.docx)...",
  });
  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, filename);

  onProgress?.({
    format: "docx",
    progress: 100,
    stage: "Berkas Word (.docx) berhasil dibuat",
  });
  return filename;
}

function buildSlideTransitionAndTimingXml(
  slideXml: string,
  slideIdx: number
): string {
  const transitions = [
    '<p:transition spd="med" advClick="1"><p:fade thruBlk="0"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:push dir="r"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:wipe dir="r"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:cover dir="l"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:push dir="u"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:wipe dir="d"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:fade thruBlk="0"/></p:transition>',
    '<p:transition spd="med" advClick="1"><p:cover dir="r"/></p:transition>',
  ];
  const transitionXml = transitions[slideIdx % transitions.length];

  // Extract shape IDs from p:sp -> p:nvSpPr -> p:cNvPr id="..." (skipping root group id="1")
  const spMatches = [
    ...slideXml.matchAll(/<p:sp\b[\s\S]*?<p:cNvPr\s+id="(\d+)"/g),
  ];
  const shapeIds = Array.from(
    new Set(spMatches.map((m) => m[1]).filter((id) => Number(id) > 1))
  ).slice(0, 14);

  let timingXml = "";
  if (shapeIds.length > 0) {
    let nextId = 2;
    const animNodes = shapeIds
      .map((spid, order) => {
        const parOuterId = nextId++;
        const parInnerId = nextId++;
        const animSetId = nextId++;
        const animEffectId = nextId++;
        const delayMs = order * 90;
        const grpId = order;

        return (
          `<p:par><p:cTn id="${parOuterId}" fill="hold"><p:stCondLst><p:cond delay="${delayMs}"/></p:stCondLst>` +
          `<p:childTnLst><p:par><p:cTn id="${parInnerId}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="${grpId}" nodeType="withEffect">` +
          `<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>` +
          `<p:set><p:cBhvr><p:cTn id="${animSetId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>` +
          `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>` +
          `<p:to><p:strVal val="visible"/></p:to></p:set>` +
          `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${animEffectId}" dur="420"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect>` +
          `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`
        );
      })
      .join("");

    const rootParId = nextId++;
    timingXml =
      `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>` +
      `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${rootParId}" dur="indefinite" nodeType="mainSeq"><p:childTnLst>` +
      `${animNodes}` +
      `</p:childTnLst></p:cTn></p:seq>` +
      `</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
  }

  return slideXml.replace("</p:sld>", `${transitionXml}${timingXml}</p:sld>`);
}

/**
 * Generates an animated 8-slide 16:9 PowerPoint (.pptx) executive presentation
 * with native editable charts, architectural cards, slide transitions, and entrance animations.
 */
export async function exportToPowerPointPptx(
  onProgress?: ProgressCallback
): Promise<string> {
  const filename = "Evaluasi-Yayasan-Miftahul-Huda-Padang.pptx";
  onProgress?.({
    format: "pptx",
    progress: 12,
    stage: "Memuat generator PowerPoint 16:9...",
  });
  await sleep(160);

  const PptxGenJS = (await import("pptxgenjs")).default;
  const JSZip = (await import("jszip")).default;

  const dapodikSummary = getDapodikSummary(dapodikData.periods);
  const continuousSummary = getContinuousSummary(continuousStudentData);
  const siswaMasukSummary = getSiswaMasukSummary(siswaMasukData.years);
  const beasiswaSummary = getBeasiswaSummary(beasiswaData.years);
  const btqSummary = getBtqSummary(btqData.cohorts);
  const unSummary = getUnSummary(unData.cohorts);
  const keadaanSummary = getKeadaanSiswaSummary(keadaanSiswaData);

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Yayasan Sekolah Miftahul Huda Padang";
  pptx.company = dapodikData.unit;
  pptx.subject = "Evaluasi Eksekutif 7 Sumber Data Sekolah";
  pptx.title = "Presentasi Evaluasi Yayasan Sekolah Miftahul Huda Padang";

  const addHeader = (
    slide: ReturnType<typeof pptx.addSlide>,
    code: string,
    title: string,
    subtitle: string
  ) => {
    slide.background = { color: "FFFFFF" };
    slide.addShape("roundRect", {
      x: 0.45,
      y: 0.34,
      w: 0.62,
      h: 0.38,
      fill: { color: STUDIO_VIOLET },
      line: { color: STUDIO_VIOLET, width: 0 },
      rectRadius: 0.08,
    });
    slide.addText(code, {
      x: 0.45,
      y: 0.34,
      w: 0.62,
      h: 0.38,
      fontSize: 12,
      bold: true,
      color: "FFFFFF",
      align: "center",
      valign: "middle",
    });
    slide.addText(title, {
      x: 1.2,
      y: 0.3,
      w: 8.6,
      h: 0.4,
      fontSize: 20,
      bold: true,
      color: STUDIO_NAVY,
    });
    slide.addText(`${dapodikData.unit} · ${subtitle}`, {
      x: 1.2,
      y: 0.68,
      w: 8.6,
      h: 0.25,
      fontSize: 10,
      color: STUDIO_MUTED,
    });
    slide.addShape("line", {
      x: 0.45,
      y: 1.02,
      w: 12.43,
      h: 0,
      line: { color: STUDIO_BORDER, width: 1 },
    });
  };

  const addConclusionBox = (
    slide: ReturnType<typeof pptx.addSlide>,
    code: string,
    text: string,
    opts?: { x?: number; y?: number; w?: number; h?: number }
  ) => {
    const x = opts?.x ?? 9.25;
    const y = opts?.y ?? 1.22;
    const w = opts?.w ?? 3.63;
    const h = opts?.h ?? 5.75;

    slide.addShape("roundRect", {
      x,
      y,
      w,
      h,
      fill: { color: STUDIO_SURFACE },
      line: { color: STUDIO_BORDER, width: 1 },
      rectRadius: 0.08,
    });
    slide.addShape("roundRect", {
      x: x + 0.18,
      y: y + 0.18,
      w: 1.38,
      h: 0.3,
      fill: { color: STUDIO_VIOLET },
      line: { color: STUDIO_VIOLET, width: 0 },
      rectRadius: 0.06,
    });
    slide.addText(`KESIMPULAN ${code}`, {
      x: x + 0.18,
      y: y + 0.18,
      w: 1.38,
      h: 0.3,
      fontSize: 9,
      bold: true,
      color: "FFFFFF",
      align: "center",
      valign: "middle",
    });
    slide.addText(text, {
      x: x + 0.18,
      y: y + 0.6,
      w: w - 0.36,
      h: h - 0.8,
      fontSize: 11.5,
      color: STUDIO_NAVY,
      valign: "top",
      lineSpacingMultiple: 1.25,
    });
  };

  onProgress?.({
    format: "pptx",
    progress: 32,
    stage: "Merender Slide 01–04 dengan grafik interaktif...",
  });
  await sleep(160);

  // SLIDE 01: Overview
  const s1 = pptx.addSlide();
  addHeader(
    s1,
    "01",
    "Ringkasan Eksekutif & Kesehatan Sekolah",
    "Audit 7 Sumber Data · Dapodik 16 Semester"
  );
  const s1Cards = [
    {
      label: "PD AKTIF (TP 26/27 S2)",
      val: `${dapodikSummary.latest.pd.total} PD`,
      sub: `Puncak ${dapodikSummary.peakPdPeriod.pd.total} (${dapodikSummary.peakPdPeriod.shortLabel})`,
      accent: STUDIO_VIOLET,
    },
    {
      label: "SISWA MASUK 10 THN",
      val: `${siswaMasukSummary.totalMasuk} Anak`,
      sub: `Rata-rata ${siswaMasukSummary.avgPerYear}/thn · Terkini ${siswaMasukSummary.latest.total}`,
      accent: STUDIO_BLUE,
    },
    {
      label: "MUTASI KELUAR (18–27)",
      val: `${continuousSummary.totalKeluar} PD`,
      sub: `Puncak ${continuousSummary.peakKeluar.total} (${continuousSummary.peakKeluar.shortLabel})`,
      accent: STUDIO_ROSE,
    },
    {
      label: "BTQ & RASIO PTK",
      val: `BTQ ${btqSummary.latest.rataRataUmum}`,
      sub: `${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz · 1:${dapodikSummary.latest.rasioPdPerGuru} guru`,
      accent: STUDIO_NAVY,
    },
  ];
  s1Cards.forEach((c, idx) => {
    const cx = 0.45 + idx * 2.15;
    s1.addShape("roundRect", {
      x: cx,
      y: 1.22,
      w: 2.02,
      h: 1.15,
      fill: { color: "FFFFFF" },
      line: { color: STUDIO_BORDER, width: 1 },
      rectRadius: 0.06,
    });
    s1.addShape("rect", {
      x: cx,
      y: 1.22,
      w: 2.02,
      h: 0.07,
      fill: { color: c.accent },
      line: { color: c.accent, width: 0 },
    });
    s1.addText(c.label, {
      x: cx + 0.12,
      y: 1.35,
      w: 1.78,
      h: 0.22,
      fontSize: 8.5,
      bold: true,
      color: STUDIO_MUTED,
    });
    s1.addText(c.val, {
      x: cx + 0.12,
      y: 1.6,
      w: 1.78,
      h: 0.38,
      fontSize: 18,
      bold: true,
      color: STUDIO_NAVY,
    });
    s1.addText(c.sub, {
      x: cx + 0.12,
      y: 2.0,
      w: 1.78,
      h: 0.28,
      fontSize: 8.5,
      color: STUDIO_SLATE,
    });
  });

  s1.addChart(
    pptx.ChartType.line,
    [
      {
        name: "Peserta Didik",
        labels: dapodikData.periods.map((p) => p.shortLabel),
        values: dapodikData.periods.map((p) => p.pd.total),
      },
      {
        name: "PTK Aktif",
        labels: dapodikData.periods.map((p) => p.shortLabel),
        values: dapodikData.periods.map((p) => p.ptk.total),
      },
    ],
    {
      x: 0.45,
      y: 2.55,
      w: 8.55,
      h: 4.42,
      chartColors: [STUDIO_VIOLET, STUDIO_BLUE],
      showTitle: true,
      title: "Kurva Perkembangan Peserta Didik & PTK (16 Semester)",
      titleFontSize: 12,
      titleColor: STUDIO_NAVY,
      showLegend: true,
      legendPos: "b",
      lineSize: 3,
      showValue: true,
      dataLabelFontSize: 8,
    }
  );
  addConclusionBox(
    s1,
    "01",
    `Populasi siswa mencapai puncak pada ${dapodikSummary.peakPdPeriod.shortLabel} (${dapodikSummary.peakPdPeriod.pd.total} PD) lalu terkontraksi hingga ${dapodikSummary.latest.pd.total} PD pada ${dapodikSummary.latest.shortLabel}.\n\n` +
      `Kekuatan utama yayasan ada pada keunggulan karakter BTQ (${btqSummary.latest.rataRataUmum}, ${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz) dan rasio guru 1:${dapodikSummary.latest.rasioPdPerGuru} yang sangat ideal.\n\n` +
      `Prioritas strategis saat ini adalah membalikkan tren intake PPDB agar kembali menembus 18–22 siswa per tahun.`
  );

  // SLIDE 02: Siswa Masuk & Mutasi Keluar
  const s2 = pptx.addSlide();
  addHeader(
    s2,
    "02",
    "Siswa Masuk, Rombel 26/27 & Mutasi Keluar (2015–2027)",
    "Intake PPDB 10 Tahun vs Retensi Mutasi Keluar"
  );
  s2.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "Siswa Masuk",
        labels: siswaMasukData.years.map((y) => y.shortLabel),
        values: siswaMasukData.years.map((y) => y.total),
      },
    ],
    {
      x: 0.45,
      y: 1.22,
      w: 8.55,
      h: 2.75,
      chartColors: [STUDIO_BLUE],
      showTitle: true,
      title: `Penerimaan Siswa Masuk 10 Tahun (Total ${siswaMasukSummary.totalMasuk} · Terkini ${siswaMasukSummary.latest.total})`,
      titleFontSize: 11,
      showValue: true,
      dataLabelFontSize: 9,
      showLegend: false,
    }
  );
  s2.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "Mutasi Keluar",
        labels: continuousStudentData.mutasiKeluarYears.map((m) => m.shortLabel),
        values: continuousStudentData.mutasiKeluarYears.map((m) => m.total),
      },
    ],
    {
      x: 0.45,
      y: 4.15,
      w: 8.55,
      h: 2.82,
      chartColors: [STUDIO_ROSE],
      showTitle: true,
      title: `Mutasi Keluar Detail 2018–2027 (Total ${continuousSummary.totalKeluar} · Puncak ${continuousSummary.peakKeluar.total})`,
      titleFontSize: 11,
      showValue: true,
      dataLabelFontSize: 9,
      showLegend: false,
    }
  );
  addConclusionBox(
    s2,
    "02",
    `Intake siswa baru turun -57.1% dari puncak ${siswaMasukSummary.peakYear.total} PD (${siswaMasukSummary.peakYear.tahunAjaran}) menjadi ${siswaMasukSummary.latest.total} PD (${siswaMasukSummary.latest.tahunAjaran}).\n\n` +
      `Di sisi lain, akumulasi mutasi keluar mencapai ${continuousSummary.totalKeluar} PD pada periode 2018–2027 (Ganjil ${continuousSummary.totalGanjil}, Genap ${continuousSummary.totalGenap}).\n\n` +
      `Rombel aktif TP 2026/2027 berjumlah ${continuousStudentData.tp2627Summary.total} PD dengan kelas terpadat pada ${continuousSummary.largestTp2627Class.kelas} (${continuousSummary.largestTp2627Class.total} PD).`
  );

  // SLIDE 03: Beasiswa
  const s3 = pptx.addSlide();
  addHeader(
    s3,
    "03",
    "Beasiswa, PIP, Tahfidz & BAZNAS (2021–2024)",
    "Skema Dukungan Biaya Pendidikan Siswa"
  );
  s3.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "PIP",
        labels: beasiswaData.years.map((y) => y.tahun),
        values: beasiswaData.years.map((y) => y.pip),
      },
      {
        name: "Tahfidz",
        labels: beasiswaData.years.map((y) => y.tahun),
        values: beasiswaData.years.map((y) => y.tahfidz),
      },
      {
        name: "BAZNAS",
        labels: beasiswaData.years.map((y) => y.tahun),
        values: beasiswaData.years.map((y) => y.baznas),
      },
      {
        name: "SPM",
        labels: beasiswaData.years.map((y) => y.tahun),
        values: beasiswaData.years.map((y) => y.spm),
      },
    ],
    {
      x: 0.45,
      y: 1.22,
      w: 5.3,
      h: 5.75,
      barGrouping: "stacked",
      chartColors: [STUDIO_VIOLET, STUDIO_BLUE, STUDIO_ROSE, STUDIO_LAVENDER],
      showTitle: true,
      title: `Tren Penerima Beasiswa (${beasiswaSummary.totalPenerima} Penerima)`,
      titleFontSize: 11.5,
      showLegend: true,
      legendPos: "b",
      showValue: true,
      dataLabelFontSize: 9,
    }
  );
  s3.addChart(
    pptx.ChartType.doughnut,
    [
      {
        name: "Proporsi Skema",
        labels: beasiswaSummary.categories.map((c) => c.label),
        values: beasiswaSummary.categories.map((c) => c.total),
      },
    ],
    {
      x: 5.9,
      y: 1.22,
      w: 3.1,
      h: 3.4,
      chartColors: [STUDIO_VIOLET, STUDIO_BLUE, STUDIO_ROSE, STUDIO_LAVENDER],
      showTitle: true,
      title: "Komposisi Skema Beasiswa",
      titleFontSize: 11,
      showLegend: true,
      legendPos: "b",
      showPercent: true,
    }
  );
  s3.addTable(
    [
      [
        {
          text: `Usulan PIP 2024 (${beasiswaData.pengusulan2024.total} Calon)`,
          options: { bold: true, fill: { color: STUDIO_NAVY }, color: "FFFFFF" },
        },
        {
          text: "Jumlah",
          options: { bold: true, fill: { color: STUDIO_NAVY }, color: "FFFFFF" },
        },
      ],
      ...beasiswaData.pengusulan2024.byClass.map((row) => [
        { text: row.kelas },
        { text: `${row.jumlah} siswa` },
      ]),
    ],
    {
      x: 5.9,
      y: 4.75,
      w: 3.1,
      h: 2.22,
      fontSize: 9.5,
      border: { type: "solid", pt: 0.75, color: STUDIO_BORDER },
    }
  );
  addConclusionBox(
    s3,
    "03",
    `Total ${beasiswaSummary.totalPenerima} penerima beasiswa tersalurkan selama 2021–2024, dengan dominasi PIP (${beasiswaSummary.categories[0].pct}%), Tahfidz (${beasiswaSummary.categories[1].pct}%), BAZNAS (${beasiswaSummary.categories[2].pct}%), dan SPM (${beasiswaSummary.categories[3].pct}%).\n\n` +
      `Puncak penerima terjadi pada tahun ${beasiswaSummary.peakYear.tahun} sebanyak ${beasiswaSummary.peakYear.total} siswa.\n\n` +
      `Terdapat ${beasiswaData.pengusulan2024.total} calon usulan 2024 lintas kelas yang siap dikawal untuk menjaga retensi.`
  );

  // SLIDE 04: UN & BTQ
  const s4 = pptx.addSlide();
  addHeader(
    s4,
    "04",
    "Kelulusan UN Kelas 6 & Keunggulan BTQ / Tahfidz",
    `UN (${unSummary.totalPeserta} Siswa) · BTQ (${btqSummary.totalLulusan} Lulusan)`
  );
  const unLatestSubjects = Object.values(unSummary.latest.subjects);
  s4.addChart(
    pptx.ChartType.bar,
    [
      {
        name: `UN ${unSummary.latest.shortLabel}`,
        labels: unLatestSubjects.map((s) => s.label),
        values: unLatestSubjects.map((s) => s.avg),
      },
    ],
    {
      x: 0.45,
      y: 1.22,
      w: 8.55,
      h: 2.75,
      chartColors: [STUDIO_ROSE],
      showTitle: true,
      title: `Rata-rata Mapel UN Kelas 6 ${unSummary.latest.tahunAjaran} (Avg Umum: ${unSummary.latest.rataRata})`,
      titleFontSize: 11,
      showValue: true,
      dataLabelFontSize: 9.5,
      showLegend: false,
    }
  );
  const btqLatestSubjects = btqSummary.latest.subjects
    ? Object.values(btqSummary.latest.subjects)
    : [];
  s4.addChart(
    pptx.ChartType.bar,
    [
      {
        name: `BTQ ${btqSummary.latest.angkatan}`,
        labels: btqLatestSubjects.map((s) => s.label),
        values: btqLatestSubjects.map((s) => s.avg),
      },
    ],
    {
      x: 0.45,
      y: 4.15,
      w: 8.55,
      h: 2.82,
      chartColors: [STUDIO_VIOLET],
      showTitle: true,
      title: `Keunggulan BTQ & Tahfidz ${btqSummary.latest.angkatan} (Avg: ${btqSummary.latest.rataRataUmum} · ${btqSummary.latest.predikatDistribusi?.mumtazPct}% Mumtaz)`,
      titleFontSize: 11,
      showValue: true,
      dataLabelFontSize: 9.5,
      showLegend: false,
    }
  );
  addConclusionBox(
    s4,
    "04",
    `Capaian karakter & Al-Qur'an sangat unggul: Angkatan 4 BTQ meraih rata-rata ${btqSummary.latest.rataRataUmum} (+${btqSummary.avgDelta} poin) dengan bidang tertinggi ${btqSummary.topScoreSubject.label} (${btqSummary.topScoreSubject.avg}).\n\n` +
      `Sebaliknya, nilai UN Kelas 6 ${unSummary.latest.tahunAjaran} berada pada rata-rata ${unSummary.latest.rataRata}, dengan ${unSummary.weakestLatestSubject.label} (${unSummary.weakestLatestSubject.avg}) sebagai fokus perbaikan utama.\n\n` +
      `Program klinik numerasi dibutuhkan agar capaian akademik sejajar dengan mutu keagamaan.`
  );

  onProgress?.({
    format: "pptx",
    progress: 58,
    stage: "Merender Slide 05–08, kesimpulan & 10 modul solusi...",
  });
  await sleep(160);

  // SLIDE 05: Keadaan Siswa
  const s5 = pptx.addSlide();
  addHeader(
    s5,
    "05",
    "Keadaan Siswa & Distribusi Kelas TP 2024/2025",
    "Komposisi Laki-laki / Perempuan & Dinamika Kelas 1–6"
  );
  s5.addChart(
    pptx.ChartType.bar,
    [
      {
        name: "Laki-laki",
        labels: keadaanSiswaData.latestByClass.map((c) => c.kelas),
        values: keadaanSiswaData.latestByClass.map((c) => c.laki),
      },
      {
        name: "Perempuan",
        labels: keadaanSiswaData.latestByClass.map((c) => c.kelas),
        values: keadaanSiswaData.latestByClass.map((c) => c.perempuan),
      },
    ],
    {
      x: 0.45,
      y: 1.22,
      w: 8.55,
      h: 5.75,
      barGrouping: "clustered",
      chartColors: [STUDIO_BLUE, STUDIO_ROSE],
      showTitle: true,
      title: `Distribusi Siswa per Kelas (Total ${keadaanSummary.totalLatestStudents} PD)`,
      titleFontSize: 12,
      showLegend: true,
      legendPos: "b",
      showValue: true,
      dataLabelFontSize: 9.5,
    }
  );
  addConclusionBox(
    s5,
    "05",
    `Jumlah siswa terbesar tercatat pada ${keadaanSummary.largestClass.kelas} (${keadaanSummary.largestClass.total} siswa / ${keadaanSummary.largestClass.sharePct}%), sementara kelas bawah mulai menyusut.\n\n` +
      `Jika kelulusan Kelas 5 & Kelas 6 tidak diimbangi rekrutmen Kelas 1 yang cukup besar, total rombel dalam 2 tahun ke depan akan turun signifikan.\n\n` +
      `Diperlukan pengisian bertahap kapasitas kelas bawah hingga 18–22 siswa per kelas.`
  );

  // SLIDE 06: Kepegawaian PTK
  const s6 = pptx.addSlide();
  addHeader(
    s6,
    "06",
    "Kepegawaian, PTK & Rasio Layanan (1:11.0)",
    "Kapasitas Pendidik, Tenaga Kependidikan & Efisiensi"
  );
  s6.addChart(
    pptx.ChartType.line,
    [
      {
        name: "Total PTK",
        labels: dapodikData.periods.map((p) => p.shortLabel),
        values: dapodikData.periods.map((p) => p.ptk.total),
      },
      {
        name: "Guru",
        labels: dapodikData.periods.map((p) => p.shortLabel),
        values: dapodikData.periods.map((p) => p.guru.total),
      },
      {
        name: "Tendik",
        labels: dapodikData.periods.map((p) => p.shortLabel),
        values: dapodikData.periods.map((p) => p.tendik.total),
      },
    ],
    {
      x: 0.45,
      y: 1.22,
      w: 8.55,
      h: 5.75,
      chartColors: [STUDIO_NAVY, STUDIO_VIOLET, STUDIO_BLUE],
      showTitle: true,
      title: "Perkembangan PTK, Guru & Tendik (2019/2020 – 2026/2027)",
      titleFontSize: 12,
      showLegend: true,
      legendPos: "b",
      lineSize: 3,
      showValue: true,
      dataLabelFontSize: 8.5,
    }
  );
  addConclusionBox(
    s6,
    "06",
    `Kekuatan staf saat ini adalah ${dapodikSummary.latest.ptk.total} PTK (${dapodikSummary.latest.guru.total} Guru dan ${dapodikSummary.latest.tendik.total} Tendik) dengan rasio 1:${dapodikSummary.latest.rasioPdPerGuru}.\n\n` +
      `Rasio kecil memungkinkan pendekatan personal & pembinaan intensif tanpa harus langsung menambah beban gaji tetap baru.\n\n` +
      `Pengembangan berikutnya: pengadaan modul No. 2 (Absensi 1 Semester & Sertifikasi PTK).`
  );

  // SLIDE 07: Kesimpulan Ilmiah
  const s7 = pptx.addSlide();
  addHeader(
    s7,
    "07",
    "Kesimpulan Akhir, Variabel Ilmiah & Harapan Evaluasi",
    "Sintesis Menyeluruh Seluruh Sumber Data Sekolah"
  );
  const quadBoxes = [
    {
      tag: "LATAR BELAKANG",
      title: "Basis Data 7 Sumber Teraudit",
      body: `Konsolidasi Dapodik (${dapodikSummary.totalPeriods} sem), Mutasi (${continuousSummary.totalKeluar}), PPDB (${siswaMasukSummary.totalMasuk}), Beasiswa (${beasiswaSummary.totalPenerima}), UN (${unSummary.totalPeserta}), dan BTQ (${btqSummary.totalLulusan}).`,
      accent: STUDIO_VIOLET,
      x: 0.45,
      y: 1.22,
    },
    {
      tag: "PERMASALAHAN",
      title: "Gap Intake & Mutasi Keluar",
      body: `Intake turun -57.1% dari puncak 28 ke ${siswaMasukSummary.latest.total}/thn, diperberat oleh ${continuousSummary.totalKeluar} mutasi keluar serta rata-rata UN ${unSummary.latest.rataRata}.`,
      accent: STUDIO_ROSE,
      x: 4.82,
      y: 1.22,
    },
    {
      tag: "RUMUSAN VARIABEL ILMIAH",
      title: "Persamaan Pertumbuhan Y1 = X1 - X2 + X4",
      body: `X1 (PPDB) -> X2 (Mutasi) -> X3 (BTQ ${btqSummary.latest.rataRataUmum}) -> X4 (Beasiswa ${beasiswaData.pengusulan2024.total} calon) menentukan Y1 (Stabilitas Populasi) & Y2 (Daya Saing UN +10 poin).`,
      accent: STUDIO_BLUE,
      x: 0.45,
      y: 4.18,
    },
    {
      tag: "HARAPAN EVALUASI",
      title: "Pemulihan Berkelanjutan",
      body: `Mengembalikan intake ke >=18–22 siswa/tahun, menekan mutasi <=4 siswa/tahun, dan menyelaraskan mutu akademik UN dengan keunggulan BTQ.`,
      accent: STUDIO_NAVY,
      x: 4.82,
      y: 4.18,
    },
  ];
  quadBoxes.forEach((b) => {
    s7.addShape("roundRect", {
      x: b.x,
      y: b.y,
      w: 4.18,
      h: 2.75,
      fill: { color: "FFFFFF" },
      line: { color: STUDIO_BORDER, width: 1 },
      rectRadius: 0.08,
    });
    s7.addShape("rect", {
      x: b.x,
      y: b.y,
      w: 4.18,
      h: 0.08,
      fill: { color: b.accent },
      line: { color: b.accent, width: 0 },
    });
    s7.addText(b.tag, {
      x: b.x + 0.18,
      y: b.y + 0.2,
      w: 3.8,
      h: 0.24,
      fontSize: 9,
      bold: true,
      color: b.accent,
    });
    s7.addText(b.title, {
      x: b.x + 0.18,
      y: b.y + 0.48,
      w: 3.8,
      h: 0.34,
      fontSize: 13,
      bold: true,
      color: STUDIO_NAVY,
    });
    s7.addText(b.body, {
      x: b.x + 0.18,
      y: b.y + 0.9,
      w: 3.8,
      h: 1.65,
      fontSize: 10.5,
      color: STUDIO_SLATE,
      lineSpacingMultiple: 1.25,
    });
  });
  addConclusionBox(
    s7,
    "07",
    `Kesimpulan Akhir: SD IUT Miftahul Huda tidak menghadapi krisis mutu pembinaan (BTQ ${btqSummary.latest.rataRataUmum} & rasio 1:${dapodikSummary.latest.rasioPdPerGuru} sudah kuat), melainkan tantangan konversi pemasaran PPDB, penguncian retensi siswa berjalan, serta klinik peningkatan numerasi UN.`
  );

  // SLIDE 08: 10 Tactical Solutions 2x5 Grid
  const s8 = pptx.addSlide();
  addHeader(
    s8,
    "08",
    "Tahapan Harapan Evaluasi & 10 Solusi Taktis",
    "Matriks Modul Solusi Terukur Seluruh Variabel"
  );
  const gridCols = 5;
  const cardW = 2.38;
  const cardH = 2.74;
  const gapX = 0.13;
  const gapY = 0.18;
  TACTICAL_MODULES.forEach((mod, idx) => {
    const col = idx % gridCols;
    const row = Math.floor(idx / gridCols);
    const gx = 0.45 + col * (cardW + gapX);
    const gy = 1.2 + row * (cardH + gapY);
    const accent =
      mod.statusTag === "Prioritas Kritis"
        ? STUDIO_ROSE
        : mod.statusTag === "Penguatan Mutu"
          ? STUDIO_VIOLET
          : STUDIO_BLUE;

    s8.addShape("roundRect", {
      x: gx,
      y: gy,
      w: cardW,
      h: cardH,
      fill: { color: "FFFFFF" },
      line: { color: STUDIO_BORDER, width: 1 },
      rectRadius: 0.08,
    });
    s8.addShape("roundRect", {
      x: gx + 0.12,
      y: gy + 0.12,
      w: 0.36,
      h: 0.24,
      fill: { color: accent },
      line: { color: accent, width: 0 },
      rectRadius: 0.05,
    });
    s8.addText(mod.code, {
      x: gx + 0.12,
      y: gy + 0.12,
      w: 0.36,
      h: 0.24,
      fontSize: 8.5,
      bold: true,
      color: "FFFFFF",
      align: "center",
      valign: "middle",
    });
    s8.addText(mod.variableTag, {
      x: gx + 0.54,
      y: gy + 0.12,
      w: cardW - 0.66,
      h: 0.24,
      fontSize: 7.5,
      bold: true,
      color: STUDIO_MUTED,
      align: "right",
      valign: "middle",
    });
    s8.addText(mod.title, {
      x: gx + 0.12,
      y: gy + 0.44,
      w: cardW - 0.24,
      h: 0.3,
      fontSize: 11,
      bold: true,
      color: STUDIO_NAVY,
    });
    s8.addText(mod.solutions[0], {
      x: gx + 0.12,
      y: gy + 0.78,
      w: cardW - 0.24,
      h: 1.25,
      fontSize: 8.5,
      color: STUDIO_SLATE,
      valign: "top",
      lineSpacingMultiple: 1.18,
    });
    s8.addShape("roundRect", {
      x: gx + 0.12,
      y: gy + 2.18,
      w: cardW - 0.24,
      h: 0.42,
      fill: { color: STUDIO_SURFACE },
      line: { color: STUDIO_BORDER, width: 0.5 },
      rectRadius: 0.04,
    });
    s8.addText(mod.targetKpi, {
      x: gx + 0.16,
      y: gy + 2.18,
      w: cardW - 0.32,
      h: 0.42,
      fontSize: 8,
      bold: true,
      color: accent,
      align: "center",
      valign: "middle",
    });
  });

  onProgress?.({
    format: "pptx",
    progress: 82,
    stage: "Menyematkan transisi slide & animasi masuk...",
  });
  await sleep(160);

  const rawBuffer = (await pptx.write({
    outputType: "arraybuffer",
    compression: true,
  })) as ArrayBuffer;

  const zip = await JSZip.loadAsync(rawBuffer);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/)?.[1] ?? 0);
      const nb = Number(b.match(/slide(\d+)\.xml/)?.[1] ?? 0);
      return na - nb;
    });

  for (let i = 0; i < slideFiles.length; i++) {
    const file = zip.file(slideFiles[i]);
    if (!file) continue;
    const originalXml = await file.async("string");
    zip.file(slideFiles[i], buildSlideTransitionAndTimingXml(originalXml, i));
  }

  onProgress?.({
    format: "pptx",
    progress: 94,
    stage: "Mengompresi paket Presentasi (.pptx)...",
  });

  const finalBlob = await zip.generateAsync({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    compression: "DEFLATE",
  });
  triggerBlobDownload(finalBlob, filename);

  onProgress?.({
    format: "pptx",
    progress: 100,
    stage: "Presentasi PowerPoint (.pptx) berhasil dibuat",
  });
  return filename;
}
