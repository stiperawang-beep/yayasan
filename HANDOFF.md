# Handoff: Presentasi Evaluasi Yayasan Sekolah Miftahul Huda Padang
Updated: 2026-12-23 02:05

## Goal & Current State
- Next.js + Three.js architectural slide deck (white studio isometric `#FFFFFF`, `#5B3DF5`, `#4796F8`, `#F44E77`, `#BDBCE4`) with CAD-style `EngineeringPieMenu` radial slide switcher, replacing PPT/Excel for SD IUT Miftahul Huda Padang, ready for Vercel.
- **Done:** Modul No. 1 (Data Peserta Didik) 100% synced & audited across 6 Lampiran 003 sources; website nav/footer replaced by single-board presentation stage + floating HUD dock + radial Pie Menu (`M` / `Space` / Right-Click); long tables behind `[Visual | Matriks Data]` toggles.
- **Pending:** Modul No. 2 — Kepegawaian (`Data PTK TP. 2026-2027` + `Absensi 1 Semester`) & optional split Mutasi Masuk vs Keluar once user provides source files.

## Key Architecture & Decisions (Non-Obvious Only)
- `DapodikThreeStage.tsx`: Pure `<Text>` from `@react-three/drei` + outer React HUD; never use `<Html>` inside `<Canvas>` (triggers React 19 `Attempted to synchronously unmount a root` race condition).
- Audit fixes baked into `scripts/sync_sources.py`:
  - `Beasiswa`: Excel `R18` mislabels total `77` as `"TOTAL PENERIMAAN PIP"` (actual PIP `40`, 51.9%); `60` Kemdikbud 2024 proposals kept separate from `25` realized PIP 2024 recipients.
  - `UN Kelas 6`: Subject counts vary by year (`6, 7, 9, 7`), so cohort trend uses per-student `rataRata`; `2021-2022` sheet typo `"TP. 2022/2023"` normalized to `2021/2022`.
  - `Data Siswa & Mutasi`: Excel `JML` formulas in `2021-2022`/`2024-2025` & duplicated `2022-2023` Mutasi rows reconciled via `LK + PR` calculation with `auditNote` badges.
- PII rule: Never expose raw student names/DOBs/parent contacts from `003.*` files into `src/data/*.json` or UI.

## File Map (Pointers Only)
- `scripts/sync_sources.py` & `scripts/audit_data.py` — ETL + parity audit from `003.*` raw files into `src/data/*.json`.
- `src/data/*.json` — 6 synced JSON datasets (`dapodik`, `siswa-masuk`, `beasiswa`, `btq`, `un-kelulusan`, `keadaan-siswa`).
- `src/lib/evaluasi.ts#L1-L474` — Typed schemas, summary aggregators, `UPCOMING_MODULES`.
- `src/components/DapodikThreeStage.tsx` — 9-mode 3D isometric stage (`pd`, `kelas`, `intake`, `beasiswa`, `un`, `btq`, `donut`, `gender`, `ptk`).
- `src/components/EvaluationCharts.tsx` — 10 SVG/Tailwind charts.
- `src/components/EngineeringPieMenu.tsx` — CAD radial Pie Menu (`01`–`06` annular sectors, vector beam, center hub).
- `src/components/PresentationDeck.tsx` — 6-slide architectural deck frame, floating HUD dock, `[Visual | Matriks Data]` views.
- `script.bat` — Windows dev launcher (auto Python sync + `npm run dev` on `:3000`).

## Verification Status
- `npm run audit-data` — Pass (`11/11` Dapodik, `10/10` Intake, `7/7` Beasiswa + `60` Usulan, `3/3` BTQ, `4/4` UN, `10/10` Keadaan/Mutasi + `6/6` kelas).
- `npx tsc --noEmit` & `npm run build` — Pass (0 TS errors, static build OK).
- `http://localhost:3000` — Live UI, `EngineeringPieMenu` (`M` + sector switch), `[Visual | Matriks Data]`, and Slide `02 Visual 3D` WebGL verified with `0` console/runtime errors.

## Next Step (For Analysis / Next Account)
- When new files arrive (PTK TP 2026–2027 / Absensi 1 Semester), extend `scripts/sync_sources.py` & `scripts/audit_data.py`, update `src/lib/evaluasi.ts`, and wire Modul No. 2 views in `PresentationDeck.tsx` & `DapodikThreeStage.tsx`.
