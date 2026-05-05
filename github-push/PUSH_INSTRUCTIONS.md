# How to Push to GitHub

## One-Time Setup (run these commands in your terminal)

### Step 1: Clone the repo
```bash
git clone https://github.com/AMEER1403/proactive-diseases-prediction.git
cd proactive-diseases-prediction
```

### Step 2: Copy our files into the cloned repo
Copy the contents of the `github-push` folder (everything EXCEPT this file and the github-push folder itself) into the cloned repo:

```bash
# On Windows (PowerShell):
Copy-Item -Path "C:\path\to\Reactapp\github-push\*" -Destination "." -Recurse -Force

# On Mac/Linux:
cp -r /path/to/Reactapp/github-push/* .
cp /path/to/Reactapp/github-push/.gitignore .
```

### Step 3: Stage, commit, and push
```bash
git add .
git status
git commit -m "Add React frontend + FastAPI backend for ProactiveHealth app

- React 18 frontend with Glassmorphism UI (Patient + Doctor portals)
- FastAPI backend with 9-disease rule-weighted + ML ensemble predictor
- SHAP explainability engine for transparent AI predictions
- Wearable data integration (Fitbit: HR, SpO2, HRV, sleep, steps)
- Dual upload: file upload (OCR) + manual biomarker entry (38 fields)
- Doctor dashboard with patient management and priority alerts
- 100% code-audited: every button, field, and interaction verified"

git push origin main
```

## That's it! Your repo will have:
```
proactive-diseases-prediction/
├── diseases_engine.py    ← existing (untouched)
├── med.py                ← existing (untouched)
├── frontend/             ← NEW: React app
├── backend/              ← NEW: FastAPI server
├── requirements.txt      ← NEW: Python deps
├── .gitignore            ← NEW
└── README.md             ← UPDATED: full project docs
```
