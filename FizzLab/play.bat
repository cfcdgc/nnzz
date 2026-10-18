@echo off
cd /d "%~dp0"
rem opened from disk the browser cannot load the mp3 files, so copy the sounds into play-cache\sfx-disk.js first
where node >nul 2>&1 && node tools\pack-sfx.js
start "" "game\index.html"
