@echo off
title Evaluasi Yayasan Sekolah Miftahul Huda Padang
cd /d "%~dp0"

echo ============================================================
echo   Evaluasi Yayasan Sekolah Miftahul Huda Padang
echo   Menyiapkan server presentasi web...
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js tidak ditemukan. Silakan instal Node.js terlebih dahulu.
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] Menginstal dependensi...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Gagal menginstal dependensi.
        pause
        exit /b 1
    )
)

where python >nul 2>nul
if not errorlevel 1 (
    echo [2/3] Menyinkronkan data Excel ^& Word terbaru...
    python scripts\sync_sources.py
) else (
    echo [2/3] Python tidak ditemukan di PATH, memakai data JSON terakhir.
)

echo [3/3] Menjalankan server di http://localhost:3000 ...
echo       Browser akan terbuka otomatis dalam beberapa detik.
echo       Tekan Ctrl+C atau tutup jendela ini untuk menghentikan server.
echo.

start "" /b cmd /c "ping -n 4 127.0.0.1 >nul && start http://localhost:3000"
call npm run dev

pause
