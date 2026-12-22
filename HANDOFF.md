# Handoff: Presentasi Evaluasi Yayasan Sekolah Miftahul Huda Padang
Updated: 2026-12-23 03:38

## Goal & Current State
- Next.js + Three.js architectural 6-slide deck (white studio isometric `#FFFFFF`, `#5B3DF5`, `#4796F8`, `#F44E77`, `#BDBCE4`) with pure **Mode 3D / Mode 2D**, **Manajemen Tampilan** popover, floating `EngineeringPieMenu`, Tut Wuri Handayani tab icon, `.bg-diagram-grid` dashed gray diagram backdrop, and `KESIMPULAN` on every slide.
- **Done:** All 7 sources integrated & audited (`003.*`, `NILAI BTQ*`, `Continuous Student Data Management.xlsx`): `16` Dapodik semesters (`2019/2020 S1`–`2026/2027 S2`, `79` PD terkini, `12` PTK), `79` Mutasi Keluar (`2018–2027`), `80` PD TP `2026/2027` (6 rombel), plus Siswa Masuk, Keadaan 24/25, Beasiswa, UN, BTQ. `MetricStrip` removed; `Mode 3D/2D`, camera presets (`Isometrik | Depan | Atas`), `Orbit`, PDF & Fullscreen consolidated in **Manajemen Tampilan**.
- **Pending:** Modul No. 2 detail PTK (`Data PTK TP. 2026-2027` & `Absensi 1 Semester`).

## Key Architecture & Decisions (Non-Obvious Only)
- `DapodikThreeStage.tsx`: Pure `<Text>` from `@react-three/drei`; never use `<Html>` inside `<Canvas>` (React 19 race condition). Supports `mutasiKeluar` + `16`-sem `pd`/`gender`/`ptk`.
- Audit fixes baked into `scripts/sync_sources.py`:
  - `Continuous Dapodik`: Excel `col 5` PTK typos (`11` in 25/26 S1, `18` in 25/26 S2–26/27 S2) reconciled via `Guru + Tendik = 12` (`ptkAuditNote`); TP `26-27` student roster stops cleanly before non-student labels (`rows 2..81 = 80`).
  - `Beasiswa`: Excel `R18` mislabels total `77` as PIP (actual PIP `40`, 51.9%); `60` proposals separate from `25` PIP 2024 recipients.
  - `UN Kelas 6` & `Data Siswa`: Normalized per-student averages and `LK + PR` sums.
- PII rule: Zero student names/NIK/NISN/DOBs/parent names in `src/data/*.json`, UI, GitHub, or Vercel.

## File Map (Pointers Only)
- `scripts/sync_sources.py` & `scripts/audit_data.py` — 7-section ETL + parity audit into `src/data/*.json`.
- `src/data/*.json` — 7 synced non-PII datasets (`dapodik`, `continuous-student`, `siswa-masuk`, `beasiswa`, `btq`, `un-kelulusan`, `keadaan-siswa`).
- `src/lib/evaluasi.ts` — Typed schemas, `continuousStudentData`, `getContinuousSummary`, `UPCOMING_MODULES`.
- `src/components/DapodikThreeStage.tsx` — 11-mode live 3D isometric stage (`mutasiKeluar` added).
- `src/components/EvaluationCharts.tsx` — 11 2D charts (`MutasiKeluarChart` added, 16-sem responsive grids).
- `src/components/PresentationDeck.tsx` — 6-slide dual-mode deck (`Manajemen Tampilan` dialog, `bg-diagram-grid` cards, no `MetricStrip`).
- `src/app/icon.png` & `public/tut-wuri-handayani.png` — `192×192` transparent PNG favicon.
- `src/app/globals.css` — `.bg-architectural-grid` + `.bg-diagram-grid` dashed gray grid utility.

## Verification Status
- `npm run audit-data` — Pass (sections 1–7 verified: `16/16` Dapodik, `9/9` Mutasi Keluar `79`, `6/6` TP 26/27 `80`).
- `npx tsc --noEmit` & `npm run build` — Pass (`0` errors, `/`, `/_not-found`, `/icon.png`).
- `http://localhost:3000` — Live Mode 3D/2D, `Manajemen Tampilan`, `Tut Wuri Handayani` icon (`200`), zero `MetricStrip`, and `KESIMPULAN` overlap checks (`false`) verified (`0` console errors).

## Next Step
- Complete browser check of `.bg-diagram-grid`, commit cleanly to `main`, and deploy production to Vercel (`vercel --prod --yes`).
