@echo off
rem Adds the two signing secrets to the Soggy Spoon repository on GitHub, using your own GitHub sign-in.
rem It reads the values from the two .txt files beside it and never shows them. It installs nothing.
setlocal
title Add the Soggy Spoon signing secrets
set "REPO=Gear-Box-Git/SoggySpoon"
set "VER=2.108.0"
set "SUM=fbf16c540c4c167fd0b55da15e52cd62ee47a36bdb54e3092583699eff301ef7"
set "TMPD=%TEMP%\soggy-secrets-%RANDOM%%RANDOM%"
set "SIGNEDIN="
set "RESULT=1"

for %%N in (SOGGY_KEY_FILE SOGGY_KEY_PASSWORD) do if not exist "%~dp0%%N.txt" (
  echo %%N.txt is not beside this script.
  echo If you opened this from inside the zip, right-click the zip, choose Extract All, and run it from the new folder.
  goto end
)

set "GH=gh"
where gh >nul 2>nul
if not errorlevel 1 goto signin

echo Fetching GitHub's own command line tool. It is deleted again at the end...
mkdir "%TMPD%"
set "GH=%TMPD%\bin\gh.exe"
"%SystemRoot%\System32\curl.exe" -fsSL -o "%TMPD%\gh.zip" "https://github.com/cli/cli/releases/download/v%VER%/gh_%VER%_windows_amd64.zip"
if errorlevel 1 (echo The download failed. Check the internet connection and try again.& goto end)
"%SystemRoot%\System32\certutil.exe" -hashfile "%TMPD%\gh.zip" SHA256 | "%SystemRoot%\System32\find.exe" /i "%SUM%" >nul
if errorlevel 1 (echo The download is not the file GitHub published, so I stopped.& goto end)
"%SystemRoot%\System32\tar.exe" -xf "%TMPD%\gh.zip" -C "%TMPD%"
if not exist "%GH%" (echo The download could not be unpacked.& goto end)
set "GH_CONFIG_DIR=%TMPD%\config"

:signin
call "%GH%" auth status --hostname github.com >nul 2>nul
if not errorlevel 1 goto add
echo.
echo Sign in to GitHub in your browser. Press Enter when asked, then paste the code. It is already copied.
echo.
call "%GH%" auth login --hostname github.com --web --clipboard --git-protocol ssh --skip-ssh-key
if errorlevel 1 (echo The sign-in did not finish. Run this again to retry.& goto end)
set "SIGNEDIN=1"

:add
echo.
for %%N in (SOGGY_KEY_FILE SOGGY_KEY_PASSWORD) do (
  call "%GH%" secret set %%N --repo %REPO% < "%~dp0%%N.txt"
  if errorlevel 1 (echo GitHub did not accept %%N. The reason is above.& goto end)
)
set "RESULT=0"
echo.
echo Done. Both secrets are on GitHub. Tell Claude they are in, then delete this folder and the zip.

:end
if defined SIGNEDIN call "%GH%" auth logout --hostname github.com >nul 2>nul
if exist "%TMPD%" rmdir /s /q "%TMPD%"
echo.
pause
exit /b %RESULT%
