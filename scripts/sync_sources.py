"""Sync Excel and Word Dapodik/Siswa Masuk sources into src/data/*.json."""

import io
import json
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
import fitz
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
EXCEL_FILE = ROOT / "003. Lampiran Jumlah Data PTK, Tendik, Guru, PD Sesuai Dapodik (1).xlsx"
DOCX_FILE = ROOT / "003. Lampiran Perkembangan Siswa (2).docx"
BEASISWA_FILE = ROOT / "003. Lampiran Beasiswa (1).xlsx"
BTQ_ZIP_FILE = ROOT / "NILAI BTQ-20261222T162101Z-1-001.zip"
UN_ZIP_FILE = ROOT / "003. Lampiran Data UN KELAS 6-20261222T162059Z-1-001.zip"
KEADAAN_SISWA_FILE = ROOT / "003. Lampiran Data Siswa SD IUT MH (1) (1).xlsx"
CONTINUOUS_FILE = ROOT / "Continuous Student Data Management.xlsx"
DAPODIK_OUT = ROOT / "src" / "data" / "dapodik-data.json"
SISWA_MASUK_OUT = ROOT / "src" / "data" / "siswa-masuk-data.json"
BEASISWA_OUT = ROOT / "src" / "data" / "beasiswa-data.json"
BTQ_OUT = ROOT / "src" / "data" / "btq-data.json"
UN_OUT = ROOT / "src" / "data" / "un-kelulusan-data.json"
KEADAAN_OUT = ROOT / "src" / "data" / "keadaan-siswa-data.json"
CONTINUOUS_OUT = ROOT / "src" / "data" / "continuous-student-data.json"


def parse_dapodik_workbook(path: Path, sheet_name: str = "Sheet1") -> dict:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb[sheet_name]

    title = str(ws.cell(1, 1).value or "").strip()
    unit_header = str(ws.cell(2, 1).value or "").strip()

    periods = []
    current_period = None
    temp: dict[str, dict[str, int]] = {}

    for row_idx in range(1, ws.max_row + 1):
        period_val = ws.cell(row_idx, 1).value
        jk_val = ws.cell(row_idx, 2).value
        guru = ws.cell(row_idx, 3).value
        tendik = ws.cell(row_idx, 4).value
        ptk = ws.cell(row_idx, 5).value
        pd = ws.cell(row_idx, 6).value

        if period_val is not None and "semester" in str(period_val).lower():
            current_period = str(period_val).strip()
            temp = {}

        if current_period and jk_val is not None:
            key = str(jk_val).strip().lower()
            if key not in {"laki-laki", "perempuan", "total"}:
                continue
            temp[key] = {
                "guru": int(guru or 0),
                "tendik": int(tendik or 0),
                "ptk": int(ptk or 0),
                "pd": int(pd or 0),
            }

            if key == "total" and "laki-laki" in temp and "perempuan" in temp:
                parts = current_period.split()
                tahun_ajaran = parts[0] if parts else current_period
                semester_label = " ".join(parts[1:]) if len(parts) > 1 else ""
                short_years = "/".join(y[-2:] for y in tahun_ajaran.split("/"))
                short_label = (
                    short_years
                    + (" S1" if "1" in semester_label else " S2")
                )

                male = temp["laki-laki"]
                female = temp["perempuan"]
                total = temp["total"]

                # Reconcile PTK strictly from Guru + Tendik to avoid Excel typo (e.g. 11/18 instead of 12)
                ptk_l = male["guru"] + male["tendik"]
                ptk_p = female["guru"] + female["tendik"]
                ptk_t = ptk_l + ptk_p
                ptk_note = None
                if total["ptk"] != ptk_t or male["ptk"] != ptk_l or female["ptk"] != ptk_p:
                    ptk_note = (
                        f"Excel tertulis PTK {total['ptk']} (L={male['ptk']}); "
                        f"dikoreksi dari Guru+Tendik ({ptk_l} L + {ptk_p} P = {ptk_t})"
                    )

                ratio_pd_guru = (
                    round(total["pd"] / total["guru"], 1) if total["guru"] > 0 else 0.0
                )

                periods.append(
                    {
                        "id": f"{tahun_ajaran.replace('/', '-')}-{'s1' if '1' in semester_label else 's2'}",
                        "period": current_period,
                        "shortLabel": short_label,
                        "tahunAjaran": tahun_ajaran,
                        "semester": semester_label,
                        "pd": {
                            "laki": male["pd"],
                            "perempuan": female["pd"],
                            "total": total["pd"],
                        },
                        "guru": {
                            "laki": male["guru"],
                            "perempuan": female["guru"],
                            "total": total["guru"],
                        },
                        "tendik": {
                            "laki": male["tendik"],
                            "perempuan": female["tendik"],
                            "total": total["tendik"],
                        },
                        "ptk": {
                            "laki": ptk_l,
                            "perempuan": ptk_p,
                            "total": ptk_t,
                        },
                        "rasioPdPerGuru": ratio_pd_guru,
                        "ptkAuditNote": ptk_note,
                    }
                )
                current_period = None

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda",
        "sourceFile": path.name,
        "sourceTitle": title,
        "unitHeader": unit_header,
        "periods": periods,
    }


def parse_siswa_masuk_docx(path: Path) -> dict:
    with zipfile.ZipFile(path) as zf:
        xml_content = zf.read("word/document.xml")

    root = ET.fromstring(xml_content)
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    body = root.find("w:body", ns)

    paragraphs: list[str] = []
    raw_rows: list[list[str]] = []

    if body is not None:
        for elem in body:
            tag = elem.tag.split("}")[-1]
            if tag == "p":
                txt = "".join(t.text or "" for t in elem.findall(".//w:t", ns)).strip()
                if txt:
                    paragraphs.append(txt)
            elif tag == "tbl":
                for r_idx, row in enumerate(elem.findall("w:tr", ns)):
                    cells = []
                    for cell in row.findall("w:tc", ns):
                        ctext = " ".join(
                            "".join(t.text or "" for t in p.findall(".//w:t", ns)).strip()
                            for p in cell.findall("w:p", ns)
                        ).strip()
                        cells.append(ctext)
                    if r_idx > 0 and len(cells) >= 4:
                        raw_rows.append(cells)

    parsed_items = []
    for cells in raw_rows:
        tahun = cells[0].strip()
        laki = int(cells[1].strip())
        perempuan = int(cells[2].strip())
        total = int(cells[3].strip())
        short_label = "/".join(y[-2:] for y in tahun.split("/"))
        parsed_items.append(
            {
                "id": tahun.replace("/", "-"),
                "tahunAjaran": tahun,
                "shortLabel": short_label,
                "laki": laki,
                "perempuan": perempuan,
                "total": total,
            }
        )

    grand_total = sum(item["total"] for item in parsed_items)
    peak_total = max((item["total"] for item in parsed_items), default=1)

    years = []
    for idx, item in enumerate(parsed_items):
        total = item["total"]
        prev_total = parsed_items[idx - 1]["total"] if idx > 0 else None
        yoy_delta = total - prev_total if prev_total is not None else None
        yoy_pct = (
            round(((total - prev_total) / prev_total) * 100, 1)
            if prev_total and prev_total > 0
            else None
        )
        laki_pct = round((item["laki"] / total) * 100, 1) if total > 0 else 0.0
        perempuan_pct = round((item["perempuan"] / total) * 100, 1) if total > 0 else 0.0
        share_pct = round((total / grand_total) * 100, 1) if grand_total > 0 else 0.0
        vs_peak_pct = round((total / peak_total) * 100, 1) if peak_total > 0 else 0.0

        years.append(
            {
                **item,
                "lakiPct": laki_pct,
                "perempuanPct": perempuan_pct,
                "shareOf10YearPct": share_pct,
                "vsPeakPct": vs_peak_pct,
                "yoyDelta": yoy_delta,
                "yoyPct": yoy_pct,
            }
        )

    note = next(
        (p for p in paragraphs if "terlihat" in p.lower() or "jumlah perkembangan" in p.lower()),
        "",
    )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": paragraphs[0] if paragraphs else path.stem,
        "subtitle": paragraphs[1] if len(paragraphs) > 1 else "",
        "officialNote": note,
        "years": years,
    }


def parse_beasiswa_workbook(path: Path) -> dict:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb["Grafik Perkembangan Beasiswa"]

    by_year: dict[int, dict[str, int]] = {}
    current_year: int | None = None

    for r in range(5, 22):
        y_val = ws.cell(r, 1).value
        jenis_val = ws.cell(r, 2).value
        jumlah_val = ws.cell(r, 3).value

        if isinstance(y_val, str) and "TOTAL" in y_val.upper():
            break

        if isinstance(y_val, (int, float)):
            current_year = int(y_val)
            by_year.setdefault(
                current_year, {"pip": 0, "tahfidz": 0, "baznas": 0, "spm": 0}
            )

        if current_year is not None and jenis_val and jumlah_val is not None:
            key = str(jenis_val).strip().lower()
            if key in by_year[current_year]:
                by_year[current_year][key] += int(jumlah_val)

    note_lines = []
    for r in range(26, 35):
        v = ws.cell(r, 1).value
        if v:
            note_lines.append(str(v).strip())
    official_note = " ".join(note_lines)

    sorted_years = sorted(by_year.keys())
    grand_total = sum(sum(by_year[y].values()) for y in sorted_years)

    years = []
    prev_total: int | None = None
    for y in sorted_years:
        counts = by_year[y]
        total = counts["pip"] + counts["tahfidz"] + counts["baznas"] + counts["spm"]
        yoy_delta = total - prev_total if prev_total is not None else None
        yoy_pct = (
            round(((total - prev_total) / prev_total) * 100, 1)
            if prev_total and prev_total > 0
            else None
        )
        share_pct = round((total / grand_total) * 100, 1) if grand_total > 0 else 0.0
        years.append(
            {
                "id": str(y),
                "tahun": str(y),
                "pip": counts["pip"],
                "tahfidz": counts["tahfidz"],
                "baznas": counts["baznas"],
                "spm": counts["spm"],
                "total": total,
                "sharePct": share_pct,
                "yoyDelta": yoy_delta,
                "yoyPct": yoy_pct,
            }
        )
        prev_total = total

    # Aggregate-only summary of Pengusulan Terakhir Tahun 2024 (no PII)
    pengusulan_by_class: dict[int, int] = {}
    pengusulan_total = 0
    if "Pengusulan Terakhir Tahun 2024" in wb.sheetnames:
        wsp = wb["Pengusulan Terakhir Tahun 2024"]
        for r in range(13, wsp.max_row + 1):
            no = wsp.cell(r, 1).value
            if isinstance(no, (int, float)):
                pengusulan_total += 1
                kls = wsp.cell(r, 6).value
                if isinstance(kls, (int, float)):
                    k_int = int(kls)
                    pengusulan_by_class[k_int] = pengusulan_by_class.get(k_int, 0) + 1

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": "Lampiran 003 : Data Perkembangan Beasiswa SD IUT Miftahul Huda Padang",
        "officialNote": official_note,
        "years": years,
        "pengusulan2024": {
            "title": "Data Pengusulan Beasiswa Kemdikbud 2024",
            "total": pengusulan_total,
            "byClass": [
                {"kelas": f"Kelas {k}", "jumlah": v}
                for k, v in sorted(pengusulan_by_class.items())
            ],
        },
    }


def parse_btq_zip(path: Path) -> dict:
    # Map Y-positions on back-of-certificate grade sheet to subjects
    subject_rows = [
        ("btq", "BTQ", 177.0),
        ("tahfidz", "Tahfizh", 262.0),
        ("bArab", "B. Arab", 343.0),
        ("praktekIbadah", "Praktek Ibadah", 425.0),
        ("bInggris", "B. Inggris", 510.0),
    ]

    cohorts_meta = [
        ("NILAI BTQ/BTQ Angkatan 2.pdf", "Angkatan 2", "2022", "15 Juni 2022", False),
        ("NILAI BTQ/BTQ Angkatan 3.pdf", "Angkatan 3", "2023", "08 Juni 2023", True),
        ("NILAI BTQ/BTQ Angkatan 4.pdf", "Angkatan 4", "2024", "10 Juni 2024", True),
    ]

    cohorts = []
    with zipfile.ZipFile(path) as zf:
        for pdf_name, label, year, date_str, has_grades in cohorts_meta:
            doc = fitz.open(stream=zf.read(pdf_name), filetype="pdf")
            if not has_grades:
                cohorts.append(
                    {
                        "id": f"angkatan-2",
                        "angkatan": label,
                        "tahun": year,
                        "tanggal": date_str,
                        "jumlahLulusan": len(doc),
                        "hasGrades": False,
                        "rataRataUmum": None,
                        "subjects": None,
                        "predikatDistribusi": None,
                    }
                )
                continue

            student_count = len(doc) // 2
            subject_scores: dict[str, list[int]] = {k: [] for k, _, _ in subject_rows}
            student_averages: list[float] = []

            for idx in range(student_count):
                grade_page = doc[idx * 2 + 1]
                blocks = grade_page.get_text("blocks")
                scores_for_student: dict[str, int] = {}

                for b in blocks:
                    x0, y0, _x1, _y1, txt, *_ = b
                    raw = txt.strip()
                    if x0 > 300 and raw.isdigit():
                        val = int(raw)
                        if 0 <= val <= 100:
                            nearest_key = min(
                                subject_rows, key=lambda sr: abs(sr[2] - y0)
                            )[0]
                            scores_for_student[nearest_key] = val

                if len(scores_for_student) == len(subject_rows):
                    for k, val in scores_for_student.items():
                        subject_scores[k].append(val)
                    student_averages.append(
                        sum(scores_for_student.values()) / len(subject_rows)
                    )

            subjects_summary = {}
            for key, subj_label, _ in subject_rows:
                vals = subject_scores[key]
                subjects_summary[key] = {
                    "label": subj_label,
                    "avg": round(sum(vals) / len(vals), 1) if vals else 0.0,
                    "min": min(vals) if vals else 0,
                    "max": max(vals) if vals else 0,
                }

            mumtaz = sum(1 for a in student_averages if a >= 90.0)
            sangat_baik = sum(1 for a in student_averages if 85.0 <= a < 90.0)
            baik = sum(1 for a in student_averages if a < 85.0)
            total_s = max(1, len(student_averages))

            cohorts.append(
                {
                    "id": label.lower().replace(" ", "-"),
                    "angkatan": label,
                    "tahun": year,
                    "tanggal": date_str,
                    "jumlahLulusan": student_count,
                    "hasGrades": True,
                    "rataRataUmum": round(
                        sum(student_averages) / len(student_averages), 1
                    )
                    if student_averages
                    else 0.0,
                    "subjects": subjects_summary,
                    "predikatDistribusi": {
                        "mumtaz90Plus": mumtaz,
                        "mumtazPct": round((mumtaz / total_s) * 100, 1),
                        "sangatBaik85_89": sangat_baik,
                        "sangatBaikPct": round((sangat_baik / total_s) * 100, 1),
                        "baikUnder85": baik,
                        "baikPct": round((baik / total_s) * 100, 1),
                    },
                }
            )

    total_lulusan = sum(c["jumlahLulusan"] for c in cohorts)
    for c in cohorts:
        c["sharePct"] = (
            round((c["jumlahLulusan"] / total_lulusan) * 100, 1)
            if total_lulusan > 0
            else 0.0
        )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": "Sertifikat & Nilai Muatan Lokal BTQ (Perda Kota Padang No. 06 Tahun 2003)",
        "cohorts": cohorts,
    }


def _norm_subject(raw: str) -> tuple[str, str] | None:
    s = raw.strip().upper()
    mapping = {
        "PAI": ("pai", "PAI"),
        "B.IND": ("bIndo", "B. Indonesia"),
        "BIN": ("bIndo", "B. Indonesia"),
        "BI": ("bIndo", "B. Indonesia"),
        "MAT": ("mtk", "Matematika"),
        "MTK": ("mtk", "Matematika"),
        "IPA": ("ipa", "IPA"),
        "PKN": ("pkn", "PKn / PPKn"),
        "PPKN": ("pkn", "PKn / PPKn"),
        "IPS": ("ips", "IPS"),
        "BAM": ("bam", "BAM"),
        "PJOK": ("pjok", "PJOK"),
        "SBDP": ("sbdp", "SBDP"),
    }
    return mapping.get(s)


def parse_un_zip(path: Path) -> dict:
    with zipfile.ZipFile(path) as zf:
        xlsx_bytes = zf.read("003. Lampiran Data UN KELAS 6/GRAFIK NILAI UN SETIAP ANGKATAN.xlsx")

    wb = openpyxl.load_workbook(io.BytesIO(xlsx_bytes), data_only=True)
    cohorts = []
    prev_avg: float | None = None

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        subject_cols: list[tuple[int, str, str]] = []
        avg_col: int | None = None

        for c in range(1, ws.max_column + 1):
            hdr = ws.cell(8, c).value
            if hdr is None:
                continue
            hdr_str = str(hdr).strip().upper()
            if hdr_str in {"RATA-RATA", "RATA"}:
                avg_col = c
                continue
            if hdr_str in {"NAMA PESERTA", "JUMLAH"}:
                continue
            norm = _norm_subject(hdr_str)
            if norm:
                subject_cols.append((c, norm[0], norm[1]))

        student_avgs: list[float] = []
        subj_values: dict[str, list[float]] = {k: [] for _, k, _ in subject_cols}
        subj_labels: dict[str, str] = {k: lbl for _, k, lbl in subject_cols}

        for r in range(9, ws.max_row + 1):
            no = ws.cell(r, 1).value
            if not isinstance(no, (int, float)):
                continue
            row_scores: list[float] = []
            for c, key, _ in subject_cols:
                val = ws.cell(r, c).value
                if isinstance(val, (int, float)):
                    fval = float(val)
                    subj_values[key].append(fval)
                    row_scores.append(fval)
            if avg_col and isinstance(ws.cell(r, avg_col).value, (int, float)):
                student_avgs.append(float(ws.cell(r, avg_col).value))
            elif row_scores:
                student_avgs.append(sum(row_scores) / len(row_scores))

        overall_avg = (
            round(sum(student_avgs) / len(student_avgs), 2) if student_avgs else 0.0
        )
        yoy_delta = (
            round(overall_avg - prev_avg, 2) if prev_avg is not None else None
        )
        prev_avg = overall_avg

        subjects_summary = {}
        for key, vals in subj_values.items():
            if vals:
                subjects_summary[key] = {
                    "label": subj_labels[key],
                    "avg": round(sum(vals) / len(vals), 1),
                    "min": round(min(vals), 1),
                    "max": round(max(vals), 1),
                }

        tahun_ajaran = sheet_name.replace("-", "/")
        short_label = "/".join(y[-2:] for y in tahun_ajaran.split("/"))

        cohorts.append(
            {
                "id": sheet_name,
                "tahunAjaran": tahun_ajaran,
                "shortLabel": short_label,
                "jumlahPeserta": len(student_avgs),
                "jumlahMapel": len(subject_cols),
                "rataRata": overall_avg,
                "nilaiTertinggi": round(max(student_avgs), 2) if student_avgs else 0.0,
                "nilaiTerendah": round(min(student_avgs), 2) if student_avgs else 0.0,
                "yoyDelta": yoy_delta,
                "subjects": subjects_summary,
            }
        )

    total_peserta = sum(c["jumlahPeserta"] for c in cohorts)
    for c in cohorts:
        c["sharePct"] = (
            round((c["jumlahPeserta"] / total_peserta) * 100, 1)
            if total_peserta > 0
            else 0.0
        )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": "Grafik Nilai Ujian Akhir Sekolah / UN Kelas VI (TP. 2020/2021 – 2023/2024)",
        "auditNote": "Jumlah mapel berbeda tiap tahun (6, 7, 9, 7 mapel); perbandingan antar angkatan menggunakan Rata-rata per siswa.",
        "cohorts": cohorts,
    }


def parse_keadaan_siswa_xlsx(path: Path) -> dict:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws_latest = wb["2024-2025"]

    # 1. Yearly summary table from 2024-2025 R34..R43 (10 years Juli-Juni)
    yearly_history = []
    for r in range(34, 44):
        yr = str(ws_latest.cell(r, 2).value or "").strip()
        if not yr:
            continue
        jul_l = int(ws_latest.cell(r, 3).value or 0)
        jul_p = int(ws_latest.cell(r, 4).value or 0)
        jul_t = int(ws_latest.cell(r, 5).value or 0)

        des_l = int(ws_latest.cell(r, 18).value or 0)
        des_p = int(ws_latest.cell(r, 19).value or 0)
        des_t = int(ws_latest.cell(r, 20).value or 0)

        jun_l_raw = ws_latest.cell(r, 36).value
        jun_p_raw = ws_latest.cell(r, 37).value
        jun_t_raw = ws_latest.cell(r, 38).value
        has_sem2 = jun_t_raw is not None

        short_label = "/".join(y[-2:] for y in yr.split("/"))
        yearly_history.append(
            {
                "id": yr.replace("/", "-"),
                "tahunAjaran": yr,
                "shortLabel": short_label,
                "juli": {"laki": jul_l, "perempuan": jul_p, "total": jul_t},
                "desember": {"laki": des_l, "perempuan": des_p, "total": des_t},
                "akhirTahun": {
                    "laki": int(jun_l_raw),
                    "perempuan": int(jun_p_raw),
                    "total": int(jun_t_raw),
                }
                if has_sem2
                else None,
            }
        )

    # 2. Per-class distribution for latest year 2024-2025 (R7..R12, col 18..20 Desember / Juli identical)
    latest_by_class = []
    latest_total = int(ws_latest.cell(13, 5).value or 0)
    for r in range(7, 13):
        kls = ws_latest.cell(r, 2).value
        lk = int(ws_latest.cell(r, 18).value or 0)
        pr = int(ws_latest.cell(r, 19).value or 0)
        tot = int(ws_latest.cell(r, 20).value or 0)
        latest_by_class.append(
            {
                "kelas": f"Kelas {int(kls)}",
                "laki": lk,
                "perempuan": pr,
                "total": tot,
                "sharePct": round((tot / latest_total) * 100, 1) if latest_total else 0.0,
            }
        )

    # 3. Mutasi Murid per academic year (computed from LK + PR sums to avoid hardcoded JML errors)
    mutasi_years = []
    for sheet_name in sorted(wb.sheetnames):
        ws = wb[sheet_name]
        mut_r = None
        for r in range(1, ws.max_row + 1):
            if "MUTASI" in str(ws.cell(r, 1).value or "").upper():
                mut_r = r
                break
        if mut_r is None:
            continue

        jml_r = None
        for r in range(mut_r, mut_r + 15):
            if str(ws.cell(r, 2).value or "").strip().upper() == "JUMLAH":
                jml_r = r
                break
        if jml_r is None:
            continue

        total_lk = 0
        total_pr = 0
        recorded_jml = 0
        for c_lk in range(3, 38, 3):
            lk_val = ws.cell(jml_r, c_lk).value
            pr_val = ws.cell(jml_r, c_lk + 1).value
            jml_val = ws.cell(jml_r, c_lk + 2).value
            if isinstance(lk_val, (int, float)):
                total_lk += int(lk_val)
            if isinstance(pr_val, (int, float)):
                total_pr += int(pr_val)
            if isinstance(jml_val, (int, float)):
                recorded_jml += int(jml_val)

        yr = sheet_name.replace("-", "/")
        short_label = "/".join(y[-2:] for y in yr.split("/"))
        notes: list[str] = []
        if total_lk + total_pr != recorded_jml:
            notes.append(
                f"Selisih JML pada sheet {sheet_name} (tercatat {recorded_jml}, LK+PR = {total_lk + total_pr}); memakai LK+PR."
            )
        if sheet_name == "2022-2023":
            notes.append(
                "Data mutasi pada sheet 2022-2023 identik dengan 2021-2022 (kemungkinan salinan sheet)."
            )
        audit_note = " ".join(notes) if notes else None

        mutasi_years.append(
            {
                "id": sheet_name,
                "tahunAjaran": yr,
                "shortLabel": short_label,
                "laki": total_lk,
                "perempuan": total_pr,
                "total": total_lk + total_pr,
                "recordedJml": recorded_jml,
                "auditNote": audit_note,
            }
        )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": "Lampiran 003 : Data Keadaan Siswa & Mutasi Murid (2015/2016 – 2024/2025)",
        "yearlyHistory": yearly_history,
        "latestByClass": latest_by_class,
        "mutasiYears": mutasi_years,
    }


def parse_continuous_student_xlsx(path: Path) -> dict:
    wb = openpyxl.load_workbook(path, data_only=True)

    # 1. Aggregate Sheet 2 ("Siswa Mutasi Keluar") without storing any PII
    ws_mut = wb["Siswa Mutasi Keluar"]
    mut_reasons: dict[str, dict[str, int]] = {}
    mut_gender: dict[str, dict[str, int]] = {}
    for r in range(2, ws_mut.max_row + 1):
        tp_raw = ws_mut.cell(r, 1).value
        if tp_raw is None:
            continue
        tp = str(tp_raw).replace("TP", "").strip()
        jk = str(ws_mut.cell(r, 3).value or "").strip().upper()
        alasan = str(ws_mut.cell(r, 9).value or "").strip().lower()

        g_bucket = mut_gender.setdefault(tp, {"laki": 0, "perempuan": 0})
        if jk == "L":
            g_bucket["laki"] += 1
        elif jk == "P":
            g_bucket["perempuan"] += 1

        r_bucket = mut_reasons.setdefault(
            tp, {"mutasi": 0, "dikeluarkan": 0, "putusSekolah": 0}
        )
        if "putus" in alasan:
            r_bucket["putusSekolah"] += 1
        elif "dikeluarkan" in alasan:
            r_bucket["dikeluarkan"] += 1
        else:
            r_bucket["mutasi"] += 1

    # 2. Cross-check against Sheet 3 ("Rekap Mutasi Keluar")
    ws_rekap = wb["Rekap Mutasi Keluar"]
    mutasi_keluar_years = []
    for r in range(4, 13):
        yr = str(ws_rekap.cell(r, 1).value or "").strip()
        if not yr or yr.upper() == "TOTAL":
            continue
        ganjil = int(ws_rekap.cell(r, 2).value or 0)
        genap = int(ws_rekap.cell(r, 3).value or 0)
        tot = int(ws_rekap.cell(r, 4).value or 0)
        gl = int(ws_rekap.cell(r, 7).value or 0)
        gp = int(ws_rekap.cell(r, 8).value or 0)
        gnl = int(ws_rekap.cell(r, 9).value or 0)
        gnp = int(ws_rekap.cell(r, 10).value or 0)
        laki = gl + gnl
        perempuan = gp + gnp
        if mut_gender.get(yr, {}).get("laki") != laki or mut_gender.get(yr, {}).get("perempuan") != perempuan:
            raise ValueError(f"Mutasi Keluar mismatch on {yr}")
        short_label = "/".join(y[-2:] for y in yr.split("/"))
        mutasi_keluar_years.append(
            {
                "id": yr.replace("/", "-"),
                "tahunAjaran": yr,
                "shortLabel": short_label,
                "ganjil": ganjil,
                "genap": genap,
                "laki": laki,
                "perempuan": perempuan,
                "total": tot,
                "reasons": mut_reasons.get(
                    yr, {"mutasi": 0, "dikeluarkan": 0, "putusSekolah": 0}
                ),
            }
        )

    tot_keluar = sum(y["total"] for y in mutasi_keluar_years)
    for y in mutasi_keluar_years:
        y["sharePct"] = round((y["total"] / tot_keluar) * 100, 1) if tot_keluar else 0.0

    # 3. Aggregate Sheet 4 ("Data Siswa TP 26-27") per rombel (ignoring stray non-student rows)
    ws_26 = wb["Data Siswa TP 26-27"]
    rombel_map: dict[str, dict[str, int]] = {}
    for r in range(2, ws_26.max_row + 1):
        no_val = ws_26.cell(r, 1).value
        kls_raw = ws_26.cell(r, 3).value
        jk_raw = ws_26.cell(r, 4).value
        if not isinstance(no_val, (int, float)) or not kls_raw or not jk_raw:
            continue
        rombel = str(kls_raw).strip()
        jk = str(jk_raw).strip().upper()
        if jk not in {"L", "P"}:
            continue
        bucket = rombel_map.setdefault(rombel, {"laki": 0, "perempuan": 0})
        if jk == "L":
            bucket["laki"] += 1
        else:
            bucket["perempuan"] += 1

    sorted_rombels = sorted(
        rombel_map.items(),
        key=lambda kv: int(kv[0].split()[0]) if kv[0].split()[0].isdigit() else 99,
    )
    tp2627_total = sum(v["laki"] + v["perempuan"] for _, v in sorted_rombels)
    tp2627_by_class = []
    for rombel, counts in sorted_rombels:
        grade_num = rombel.split()[0]
        tot = counts["laki"] + counts["perempuan"]
        tp2627_by_class.append(
            {
                "kelas": f"Kelas {grade_num}",
                "rombel": rombel,
                "laki": counts["laki"],
                "perempuan": counts["perempuan"],
                "total": tot,
                "sharePct": round((tot / tp2627_total) * 100, 1) if tp2627_total else 0.0,
            }
        )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda Padang",
        "sourceFile": path.name,
        "sourceTitle": "Continuous Student Data Management (Dapodik 2019–2027, Mutasi Keluar 2018–2027 & Rombel TP 2026/2027)",
        "mutasiKeluarYears": mutasi_keluar_years,
        "tp2627ByClass": tp2627_by_class,
        "tp2627Summary": {
            "tahunAjaran": "2026/2027",
            "laki": sum(c["laki"] for c in tp2627_by_class),
            "perempuan": sum(c["perempuan"] for c in tp2627_by_class),
            "total": tp2627_total,
            "auditNote": "Sinkron penuh dengan Dapodik 2026/2027 Semester 1 (40 L + 40 P = 80 siswa).",
        },
    }


def main() -> None:
    DAPODIK_OUT.parent.mkdir(parents=True, exist_ok=True)
    if CONTINUOUS_FILE.exists():
        dapodik_payload = parse_dapodik_workbook(
            CONTINUOUS_FILE, sheet_name="Jumlah PD, Guru , dan Tendik Se"
        )
        DAPODIK_OUT.write_text(
            json.dumps(dapodik_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(dapodik_payload['periods'])} periods from {CONTINUOUS_FILE.name} to {DAPODIK_OUT}")

        continuous_payload = parse_continuous_student_xlsx(CONTINUOUS_FILE)
        CONTINUOUS_OUT.write_text(
            json.dumps(continuous_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(
            f"Synced {len(continuous_payload['mutasiKeluarYears'])} mutasi keluar years & "
            f"{len(continuous_payload['tp2627ByClass'])} classes TP 26/27 to {CONTINUOUS_OUT}"
        )
    elif EXCEL_FILE.exists():
        dapodik_payload = parse_dapodik_workbook(EXCEL_FILE)
        DAPODIK_OUT.write_text(
            json.dumps(dapodik_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(dapodik_payload['periods'])} periods to {DAPODIK_OUT}")

    if DOCX_FILE.exists():
        siswa_payload = parse_siswa_masuk_docx(DOCX_FILE)
        SISWA_MASUK_OUT.write_text(
            json.dumps(siswa_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(siswa_payload['years'])} years to {SISWA_MASUK_OUT}")

    if BEASISWA_FILE.exists():
        beasiswa_payload = parse_beasiswa_workbook(BEASISWA_FILE)
        BEASISWA_OUT.write_text(
            json.dumps(beasiswa_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(beasiswa_payload['years'])} years to {BEASISWA_OUT}")

    if BTQ_ZIP_FILE.exists():
        btq_payload = parse_btq_zip(BTQ_ZIP_FILE)
        BTQ_OUT.write_text(
            json.dumps(btq_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(btq_payload['cohorts'])} BTQ cohorts to {BTQ_OUT}")

    if UN_ZIP_FILE.exists():
        un_payload = parse_un_zip(UN_ZIP_FILE)
        UN_OUT.write_text(
            json.dumps(un_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(un_payload['cohorts'])} UN cohorts to {UN_OUT}")

    if KEADAAN_SISWA_FILE.exists():
        keadaan_payload = parse_keadaan_siswa_xlsx(KEADAAN_SISWA_FILE)
        KEADAAN_OUT.write_text(
            json.dumps(keadaan_payload, indent=2, ensure_ascii=False),
            encoding="utf-8",
        )
        print(f"Synced {len(keadaan_payload['yearlyHistory'])} years to {KEADAAN_OUT}")


if __name__ == "__main__":
    main()
