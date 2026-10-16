@echo off
cd /d "%~dp0"
echo Fizz Lab math build (100,000 rounds per mode)...
node math\run.js --sims 100000
if errorlevel 1 goto end
node math\verify.js
:end
pause
