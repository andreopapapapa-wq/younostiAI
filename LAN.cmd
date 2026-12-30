@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
 python lan.py
) else (
 py -3 lan.py
)
pause
