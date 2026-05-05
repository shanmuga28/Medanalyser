@echo off
echo ==========================================
echo   Pushing ProactiveHealth to GitHub
echo ==========================================
echo.

cd /d "%~dp0"

echo Removing old .git folder...
if exist ".git" rd /s /q .git

echo Initializing new repository...
git init
git branch -M main
git remote add origin https://github.com/shanmuga28/Medanalyser.git

echo Adding all files...
git add -A

echo Creating commit...
git commit -m "Add ProactiveHealth - AI Disease Risk Prediction System"

echo Pushing to GitHub...
git push -u origin main

echo.
echo ==========================================
if %ERRORLEVEL% EQU 0 (
    echo   SUCCESS! Files uploaded to GitHub.
    echo   https://github.com/shanmuga28/Medanalyser
) else (
    echo   Push failed. You may need to login.
    echo   Try: git push -u origin main
)
echo ==========================================
pause
