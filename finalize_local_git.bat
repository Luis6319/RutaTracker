@echo off
set GIT_CMD="C:\Program Files\Git\cmd\git.exe"
"C:\Program Files\Git\cmd\git.exe" --version > nul 2>&1
if %errorlevel% neq 0 (
  set GIT_CMD="C:\Program Files (x86)\Git\cmd\git.exe"
)

%GIT_CMD% config --local user.email "antigravity-ai@users.noreply.github.com"
%GIT_CMD% config --local user.name "Antigravity AI"
%GIT_CMD% init > nul 2>&1
%GIT_CMD% add . > nul 2>&1
%GIT_CMD% commit -m "Initial commit by Antigravity AI" > nul 2>&1
echo Local repository initialized and initial commit created.
%GIT_CMD% remote -v
