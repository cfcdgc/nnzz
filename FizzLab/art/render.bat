@echo off
rem Renders the store artwork in art\out\ with Microsoft Edge (headless). Run from anywhere.
cd /d "%~dp0"
python extract-symbols.py
set EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe
if not exist "%EDGE%" set EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe
set PAGE=file:///%~dp0art.html
set PAGE=%PAGE:\=/%
set OPTS=--headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 --virtual-time-budget=1500 --user-data-dir="%TEMP%\fizzlab-art"
"%EDGE%" %OPTS% --window-size=1920,1080 --screenshot="%~dp0out\background-16x9.png" "%PAGE%?view=bg169"
"%EDGE%" %OPTS% --window-size=1224,1638 --screenshot="%~dp0out\background-3x4.png" "%PAGE%?view=bg34"
"%EDGE%" %OPTS% --window-size=1400,1400 --screenshot="%~dp0out\foreground.png" "%PAGE%?view=fg"
"%EDGE%" %OPTS% --window-size=1800,180 --screenshot="%~dp0out\studio-logo-white.png" "%PAGE%?view=logo"
"%EDGE%" %OPTS% --window-size=1280,720 --screenshot="%~dp0out\preview-cover-16x9.png" "%PAGE%?view=cover169"
"%EDGE%" %OPTS% --window-size=816,1092 --screenshot="%~dp0out\preview-tile-3x4.png" "%PAGE%?view=tile34"
echo Done: %~dp0out
