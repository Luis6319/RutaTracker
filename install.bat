@echo off
echo Starting installation... > install_progress.txt
call npm install @react-google-maps/api --legacy-peer-deps --no-fund --no-audit >> install_progress.txt 2>&1
call npm install -D @types/google.maps --legacy-peer-deps --no-fund --no-audit >> install_progress.txt 2>&1
echo Done. >> install_progress.txt
