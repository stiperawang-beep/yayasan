"""Sync Excel data from Dapodik workbook into src/data/dapodik-data.json."""

import json
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parent.parent
EXCEL_FILE = ROOT / "003. Lampiran Jumlah Data PTK, Tendik, Guru, PD Sesuai Dapodik (1).xlsx"
OUTPUT_FILE = ROOT / "src" / "data" / "dapodik-data.json"


def parse_dapodik_workbook(path: Path) -> dict:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb["Sheet1"]

    title = str(ws.cell(1, 1).value or "").strip()
    unit_header = str(ws.cell(2, 1).value or "").strip()

    periods = []
    current_period = None
    temp: dict[str, dict[str, int]] = {}

    for row_idx in range(5, ws.max_row + 1):
        period_val = ws.cell(row_idx, 1).value
        jk_val = ws.cell(row_idx, 2).value
        guru = ws.cell(row_idx, 3).value
        tendik = ws.cell(row_idx, 4).value
        ptk = ws.cell(row_idx, 5).value
        pd = ws.cell(row_idx, 6).value

        if period_val is not None:
            current_period = str(period_val).strip()
            temp = {}

        if current_period and jk_val is not None:
            key = str(jk_val).strip().lower()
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
                            "laki": male["ptk"],
                            "perempuan": female["ptk"],
                            "total": total["ptk"],
                        },
                        "rasioPdPerGuru": ratio_pd_guru,
                    }
                )

    return {
        "foundation": "Yayasan Sekolah Miftahul Huda Padang",
        "unit": "SD IUT Miftahul Huda",
        "sourceFile": path.name,
        "sourceTitle": title,
        "unitHeader": unit_header,
        "periods": periods,
    }


def main() -> None:
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    payload = parse_dapodik_workbook(EXCEL_FILE)
    OUTPUT_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Synced {len(payload['periods'])} periods to {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
