@echo off
git --version
if %errorlevel% neq 0 (
  echo Git not found!
  exit /b 1
)
git init
git add .
git commit -m "Initial commit"
echo Done.
