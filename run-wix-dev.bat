@echo off
cd C:\Users\bg478\Desktop\wix-blog-genarator-app
timeout /t 1 /nobreak >nul
start /b npx wix dev > output.txt 2>&1
timeout /t 5 /nobreak >nul
type output.txt
echo.
echo "Dev server running in background - checking output after 5 seconds"