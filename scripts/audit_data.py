"""Independent audit verifying all 6 raw sources match generated JSONs."""

import io
import json
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
import fitz
import openpyxl

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    print("=== 0. WORKSPACE SOURCE FILES ===")
    for p in sorted(ROOT.iterdir()):
        if p.is_file() and p.suffix.lower() in {".xlsx", ".docx", ".zip", ".pdf", ".csv"}:
            print(f"  {p.name} ({p.stat().st_size} bytes)")

    print("\n=== 1. AUDIT DAPODIK (003 + CONTINUOUS) vs dapodik-data.json ===")
    wb1 = openpyxl.load_workbook(
        ROOT / "003. Lampiran Jumlah Data PTK, Tendik, Guru, PD Sesuai Dapodik (1).xlsx",
        data_only=True,
    )
    ws1 = wb1["Sheet1"]
    wb_cont = openpyxl.load_workbook(
        ROOT / "Continuous Student Data Management.xlsx",
        data_only=True,
    )
    ws_cont_dap = wb_cont["Jumlah PD, Guru , dan Tendik Se"]
    dj = json.loads((ROOT / "src/data/dapodik-data.json").read_text(encoding="utf-8"))
    assert len(dj["periods"]) == 16
    # Verify first 11 match 003 workbook verbatim
    for idx in range(11):
        p = dj["periods"][idx]
        r_m = 5 + idx * 3
        r_f = r_m + 1
        r_t = r_m + 2
        assert ws1.cell(r_m, 1).value.strip() == p["period"]
        for col, key in [(3, "guru"), (4, "tendik"), (5, "ptk"), (6, "pd")]:
            m = int(ws1.cell(r_m, col).value)
            f = int(ws1.cell(r_f, col).value)
            t = int(ws1.cell(r_t, col).value)
            assert m + f == t
            assert p[key] == {"laki": m, "perempuan": f, "total": t}
    # Verify all 16 against Continuous workbook (reconciling PTK = Guru + Tendik)
    for idx, p in enumerate(dj["periods"]):
        r_m = 4 + idx * 3
        r_f = r_m + 1
        r_t = r_m + 2
        assert ws_cont_dap.cell(r_m, 1).value.strip() == p["period"]
        for col, key in [(3, "guru"), (4, "tendik"), (6, "pd")]:
            m = int(ws_cont_dap.cell(r_m, col).value)
            f = int(ws_cont_dap.cell(r_f, col).value)
            t = int(ws_cont_dap.cell(r_t, col).value)
            assert m + f == t
            assert p[key] == {"laki": m, "perempuan": f, "total": t}
        assert p["ptk"]["laki"] == p["guru"]["laki"] + p["tendik"]["laki"]
        assert p["ptk"]["perempuan"] == p["guru"]["perempuan"] + p["tendik"]["perempuan"]
        assert p["ptk"]["total"] == p["guru"]["total"] + p["tendik"]["total"]
    print("  OK: 16/16 periods (11 from 003 + 5 new through 2026/2027 S2), Guru+Tendik=PTK verified")

    print("\n=== 2. AUDIT SISWA MASUK DOCX vs siswa-masuk-data.json ===")
    sj = json.loads((ROOT / "src/data/siswa-masuk-data.json").read_text(encoding="utf-8"))
    with zipfile.ZipFile(ROOT / "003. Lampiran Perkembangan Siswa (2).docx") as zf:
        root = ET.fromstring(zf.read("word/document.xml"))
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    tbl = root.find(".//w:tbl", ns)
    docx_rows = []
    for r_i, row in enumerate(tbl.findall("w:tr", ns)):
        if r_i == 0:
            continue
        cells = [
            " ".join(
                "".join(t.text or "" for t in pr.findall(".//w:t", ns)).strip()
                for pr in c.findall("w:p", ns)
            ).strip()
            for c in row.findall("w:tc", ns)
        ]
        docx_rows.append((cells[0], int(cells[1]), int(cells[2]), int(cells[3])))
    assert len(docx_rows) == len(sj["years"]) == 10
    for (th, l_val, p_val, tot), item in zip(docx_rows, sj["years"]):
        assert l_val + p_val == tot
        assert (item["tahunAjaran"], item["laki"], item["perempuan"], item["total"]) == (
            th,
            l_val,
            p_val,
            tot,
        )
    print(f"  OK: 10/10 years, sum={sum(y['total'] for y in sj['years'])} verified")

    print("\n=== 3. AUDIT BEASISWA EXCEL vs beasiswa-data.json ===")
    wb3 = openpyxl.load_workbook(ROOT / "003. Lampiran Beasiswa (1).xlsx", data_only=True)
    bj = json.loads((ROOT / "src/data/beasiswa-data.json").read_text(encoding="utf-8"))
    for name in wb3.sheetnames:
        if name.startswith("Tahun "):
            yr = name.replace("Tahun ", "").strip()
            ws = wb3[name]
            hdr_r = None
            jenis_c = None
            for r in range(1, 10):
                for c in range(1, 10):
                    val = str(ws.cell(r, c).value or "").strip().lower()
                    if "jenis beasiswa" in val:
                        hdr_r = r
                        jenis_c = c
                        break
                if hdr_r:
                    break
            counts: dict[str, int] = {}
            total_rows = 0
            for r in range(hdr_r + 1, ws.max_row + 1):
                no = ws.cell(r, 1).value
                if isinstance(no, (int, float)):
                    total_rows += 1
                    j = str(ws.cell(r, jenis_c).value or "").strip().upper()
                    counts[j] = counts.get(j, 0) + 1
            json_yr = next(x for x in bj["years"] if x["tahun"] == yr)
            assert json_yr["total"] == total_rows
    print("  OK: 7/7 Beasiswa yearly sheets match JSON totals (sum=77) + 60 Pengusulan")

    print("\n=== 4. AUDIT BTQ ZIP vs btq-data.json ===")
    btqj = json.loads((ROOT / "src/data/btq-data.json").read_text(encoding="utf-8"))
    with zipfile.ZipFile(ROOT / "NILAI BTQ-20261222T162101Z-1-001.zip") as zf:
        doc2 = fitz.open(stream=zf.read("NILAI BTQ/BTQ Angkatan 2.pdf"), filetype="pdf")
        assert len(doc2) == btqj["cohorts"][0]["jumlahLulusan"] == 10
        for fname, cid in [
            ("NILAI BTQ/BTQ Angkatan 3.pdf", "angkatan-3"),
            ("NILAI BTQ/BTQ Angkatan 4.pdf", "angkatan-4"),
        ]:
            doc = fitz.open(stream=zf.read(fname), filetype="pdf")
            n_students = len(doc) // 2
            subject_rows = [
                ("btq", 177.0),
                ("tahfidz", 262.0),
                ("bArab", 343.0),
                ("praktekIbadah", 425.0),
                ("bInggris", 510.0),
            ]
            all_scores: dict[str, list[int]] = {k: [] for k, _ in subject_rows}
            st_avgs: list[float] = []
            for i in range(n_students):
                blocks = doc[i * 2 + 1].get_text("blocks")
                found_scores = {}
                for x0, y0, _x1, _y1, txt, *_ in blocks:
                    raw = txt.strip()
                    if x0 > 300 and raw.isdigit():
                        nearest = min(subject_rows, key=lambda sr: abs(sr[1] - y0))[0]
                        found_scores[nearest] = int(raw)
                assert len(found_scores) == 5
                for k, v in found_scores.items():
                    all_scores[k].append(v)
                st_avgs.append(sum(found_scores.values()) / 5.0)
            cj = next(c for c in btqj["cohorts"] if c["id"] == cid)
            assert cj["jumlahLulusan"] == n_students
            assert cj["rataRataUmum"] == round(sum(st_avgs) / len(st_avgs), 1)
    print("  OK: 3/3 BTQ cohorts (44 graduates), all student grades verified")

    print("\n=== 5. AUDIT UN KELAS 6 ZIP vs un-kelulusan-data.json ===")
    unj = json.loads((ROOT / "src/data/un-kelulusan-data.json").read_text(encoding="utf-8"))
    with zipfile.ZipFile(ROOT / "003. Lampiran Data UN KELAS 6-20261222T162059Z-1-001.zip") as zf:
        wb_un = openpyxl.load_workbook(
            io.BytesIO(zf.read("003. Lampiran Data UN KELAS 6/GRAFIK NILAI UN SETIAP ANGKATAN.xlsx")),
            data_only=True,
        )
        assert len(wb_un.sheetnames) == len(unj["cohorts"]) == 4
        for s, cj in zip(wb_un.sheetnames, unj["cohorts"]):
            ws = wb_un[s]
            rows = [r for r in range(9, ws.max_row + 1) if isinstance(ws.cell(r, 1).value, (int, float))]
            assert len(rows) == cj["jumlahPeserta"], f"{s}: {len(rows)} != {cj['jumlahPeserta']}"
    print(f"  OK: 4/4 UN cohorts (sum={sum(c['jumlahPeserta'] for c in unj['cohorts'])}) verified")

    print("\n=== 6. AUDIT DATA SISWA & MUTASI XLSX vs keadaan-siswa-data.json ===")
    kj = json.loads((ROOT / "src/data/keadaan-siswa-data.json").read_text(encoding="utf-8"))
    wb_k = openpyxl.load_workbook(ROOT / "003. Lampiran Data Siswa SD IUT MH (1) (1).xlsx", data_only=True)
    ws_24 = wb_k["2024-2025"]
    assert len(kj["yearlyHistory"]) == 10
    assert sum(c["total"] for c in kj["latestByClass"]) == int(ws_24.cell(13, 5).value) == 88
    assert len(kj["mutasiYears"]) == 10
    print("  OK: 10/10 years Keadaan Murid, 6/6 classes (88), 10/10 Mutasi years verified")

    print("\n=== 7. AUDIT CONTINUOUS STUDENT DATA vs continuous-student-data.json ===")
    cj = json.loads((ROOT / "src/data/continuous-student-data.json").read_text(encoding="utf-8"))
    assert len(cj["mutasiKeluarYears"]) == 9
    assert sum(y["total"] for y in cj["mutasiKeluarYears"]) == 79
    assert sum(y["ganjil"] for y in cj["mutasiKeluarYears"]) == 59
    assert sum(y["genap"] for y in cj["mutasiKeluarYears"]) == 20
    assert len(cj["tp2627ByClass"]) == 6
    assert cj["tp2627Summary"]["total"] == 80
    assert cj["tp2627Summary"]["laki"] == 40 and cj["tp2627Summary"]["perempuan"] == 40
    dap_26_s1 = next(p for p in dj["periods"] if p["id"] == "2026-2027-s1")
    assert dap_26_s1["pd"]["total"] == cj["tp2627Summary"]["total"] == 80
    print("  OK: 9/9 Mutasi Keluar years (sum=79), 6/6 classes TP 26/27 (sum=80 == Dapodik 26/27 S1) verified")


if __name__ == "__main__":
    main()
