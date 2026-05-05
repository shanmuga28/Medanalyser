@echo off
echo ============================================
echo   ProactiveHealth - Push to GitHub
echo ============================================
echo.

:: Get the directory where this script lives
set SCRIPT_DIR=%~dp0

:: Create temp folder and clone
echo [1/4] Cloning repo...
cd %TEMP%
if exist proactive-diseases-prediction rmdir /s /q proactive-diseases-prediction
git clone https://github.com/AMEER1403/proactive-diseases-prediction.git
if errorlevel 1 (
    echo ERROR: Clone failed. Make sure git is installed and you have access.
    pause
    exit /b 1
)

cd proactive-diseases-prediction

:: Copy our files
echo.
echo [2/4] Copying files...

:: Copy frontend
xcopy "%SCRIPT_DIR%frontend" "frontend\" /E /I /Y /Q
:: Copy backend
xcopy "%SCRIPT_DIR%backend" "backend\" /E /I /Y /Q
:: Copy root files
copy /Y "%SCRIPT_DIR%.gitignore" ".gitignore"
copy /Y "%SCRIPT_DIR%README.md" "README.md"
copy /Y "%SCRIPT_DIR%requirements.txt" "requirements.txt"

:: Stage and commit
echo.
echo [3/4] Committing...
git add .
git status
echo.
git commit -m "Add React frontend + FastAPI backend for ProactiveHealth app" -m "- React 18 frontend with Glassmorphism UI (Patient + Doctor portals)" -m "- FastAPI backend with 9-disease rule-weighted + ML ensemble predictor" -m "- SHAP explainability engine for transparent AI predictions" -m "- Wearable data integration (Fitbit: HR, SpO2, HRV, sleep, steps)" -m "- Dual upload: file upload (OCR) + manual biomarker entry (38 fields)" -m "- Doctor dashboard with patient management and priority alerts" -m "- 100%% code-audited: every button, field, and interaction verified"

:: Push
echo.
echo [4/4] Pushing to GitHub...
git push origin main

echo.
echo ============================================
echo   DONE! Check: https://github.com/AMEER1403/proactive-diseases-prediction
echo ============================================
pause
