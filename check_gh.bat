@echo off
set GIT_CMD="C:\Program Files\Git\cmd\git.exe"
set GH_CMD="C:\Program Files\GitHub CLI\gh.exe"

%GIT_CMD% --version > nul 2>&1
if %errorlevel% neq 0 (
  set GIT_CMD="C:\Program Files (x86)\Git\cmd\git.exe"
)

%GH_CMD% --version > nul 2>&1
if %errorlevel% neq 0 (
   :: Check common user path for GH
   if exist "%LocalAppData%\GitHub CLI\gh.exe" (
     set GH_CMD="%LocalAppData%\GitHub CLI\gh.exe"
   ) else (
     echo GH CLI not found!
     exit /b 1
   )
)

echo Found Git at %GIT_CMD%
echo Found GH at %GH_CMD%

%GH_CMD% auth status
