@echo off
"C:\Program Files\Git\cmd\git.exe" --version > nul 2>&1
if %errorlevel% neq 0 (
  "C:\Program Files (x86)\Git\cmd\git.exe" --version > nul 2>&1
  if %errorlevel% neq 0 (
    echo Git NOT found in standard paths!
    exit /b 1
  ) else (
    set GIT_CMD="C:\Program Files (x86)\Git\cmd\git.exe"
  )
) else (
  set GIT_CMD="C:\Program Files\Git\cmd\git.exe"
)
echo Found git at %GIT_CMD%
%GIT_CMD% init
%GIT_CMD% add .
%GIT_CMD% commit -m "Initial commit"
echo Done.
