@echo off
setlocal
cd /d "%~dp0"
if exist Saved\materials.ok del Saved\materials.ok
"%~1\Binaries\Win64\UnrealEditor-Cmd.exe" "%CD%\Yunosti.uproject" -run=pythonscript -script="%CD%\Tools\materials.py" -unattended -nop4 -nosplash -nullrhi -stdout
if errorlevel 1 exit /b 1
if not exist Saved\materials.ok exit /b 1
exit /b 0
