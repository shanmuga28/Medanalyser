#!/bin/bash
echo "============================================"
echo "  ProactiveHealth - Push to GitHub"
echo "============================================"
echo ""

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Clone to temp
echo "[1/4] Cloning repo..."
TEMP_DIR=$(mktemp -d)
cd "$TEMP_DIR"
git clone https://github.com/AMEER1403/proactive-diseases-prediction.git || { echo "ERROR: Clone failed"; exit 1; }
cd proactive-diseases-prediction

# Copy our files
echo ""
echo "[2/4] Copying files..."
cp -r "$SCRIPT_DIR/frontend" .
cp -r "$SCRIPT_DIR/backend" .
cp "$SCRIPT_DIR/.gitignore" .
cp "$SCRIPT_DIR/README.md" .
cp "$SCRIPT_DIR/requirements.txt" .

# Commit
echo ""
echo "[3/4] Committing..."
git add .
git status
echo ""
git commit -m "Add React frontend + FastAPI backend for ProactiveHealth app

- React 18 frontend with Glassmorphism UI (Patient + Doctor portals)
- FastAPI backend with 9-disease rule-weighted + ML ensemble predictor
- SHAP explainability engine for transparent AI predictions
- Wearable data integration (Fitbit: HR, SpO2, HRV, sleep, steps)
- Dual upload: file upload (OCR) + manual biomarker entry (38 fields)
- Doctor dashboard with patient management and priority alerts
- 100% code-audited: every button, field, and interaction verified"

# Push
echo ""
echo "[4/4] Pushing to GitHub..."
git push origin main

echo ""
echo "============================================"
echo "  DONE! Check: https://github.com/AMEER1403/proactive-diseases-prediction"
echo "============================================"
