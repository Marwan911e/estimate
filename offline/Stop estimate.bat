@echo off
rem Stops the estimate app. The data stays; run start.bat to continue.
cd /d "%~dp0"
docker compose down
pause
