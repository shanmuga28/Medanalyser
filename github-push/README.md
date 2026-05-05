# ProactiveHealth — AI-Powered Disease Risk Prediction System

An AI-powered multimodal disease prediction system combining medical lab reports, wearable sensor data, and ensemble machine learning models to predict risk for **9 chronic diseases** with SHAP explainability.

**Based on the research paper from PSNA College of Engineering and Technology, Tamil Nadu.**

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│                  React Frontend                      │
│  (Glassmorphism UI · 3D Animations · Recharts)       │
├──────────────────────┬──────────────────────────────┤
│   Patient Portal     │      Doctor Dashboard         │
│  - Upload Reports    │  - Clinical Dashboard          │
│  - Manual Entry      │  - Patient Management          │
│  - Wearable Data     │  - Risk Alerts                 │
│  - AI Analysis       │  - Patient Detail View         │
└──────────┬───────────┴──────────────┬───────────────┘
           │         REST API         │
┌──────────▼──────────────────────────▼───────────────┐
│                 FastAPI Backend                       │
│  - 9-Disease Rule-Weighted Scoring Engine             │
│  - RF + XGBoost + LSTM Ensemble Models                │
│  - SHAP Explainability Engine                         │
│  - Tesseract OCR Report Parser                        │
│  - Wearable Data Processor                            │
└─────────────────────────────────────────────────────┘
```

## 🔬 9 Diseases Predicted

| # | Disease | Scoring Method |
|---|---------|---------------|
| 1 | Type 2 Diabetes | Rule-weighted (Glucose, HbA1c, BMI, Insulin) |
| 2 | Hypertension | Rule-weighted (BP, BMI, Sodium, Age) |
| 3 | Coronary Artery Disease (CAD) | Rule-weighted (LDL, HDL, Triglycerides, BP) |
| 4 | Anaemia | Rule-weighted (Hemoglobin, RBC, MCV, Iron) |
| 5 | Chronic Kidney Disease (CKD) | Rule-weighted (Creatinine, Blood Urea, Potassium) |
| 6 | Liver Disease (NAFLD) | Rule-weighted (ALT, AST, BMI, Bilirubin) |
| 7 | Thyroid Disorder | Rule-weighted (TSH, T3, T4) |
| 8 | Sleep Apnea | Rule-weighted (BMI, HRV, SpO2, Sleep Score) |
| 9 | Metabolic Syndrome | Composite (Glucose, Triglycerides, HDL, BP, BMI) |

## 📁 Project Structure

```
proactive-diseases-prediction/
│
│── diseases_engine.py       # Original Python disease scoring engine (research)
│── med.py                   # Original Tesseract OCR report parser (research)
│
├── frontend/                # React.js 18 Web Application
│   ├── src/
│   │   ├── MedAnalyzer-App.jsx    # Main app (2180+ lines, single-file)
│   │   └── index.js               # React entry point
│   ├── public/
│   │   └── index.html             # HTML template
│   └── package.json               # Node dependencies
│
├── backend/                 # FastAPI Python Backend
│   ├── main.py              # API server (endpoints & CORS)
│   ├── models/
│   │   ├── predict.py       # 9-disease rule-weighted + ML hybrid predictor
│   │   └── train_models.py  # ML model training pipeline
│   ├── utils/
│   │   ├── report_parser.py    # Lab report text/OCR extraction
│   │   ├── shap_explainer.py   # SHAP explainability engine
│   │   └── preprocessing.py    # Data normalization & feature engineering
│   └── data/
│       ├── sample_report.txt    # Example lab report
│       └── sample_wearable.csv  # Example Fitbit export
│
├── requirements.txt         # Python dependencies
├── .gitignore
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.9+

### 1. Frontend (React)

```bash
cd frontend
npm install
npm start
```

Opens at `http://localhost:3000`

### 2. Backend (FastAPI)

```bash
pip install -r requirements.txt
cd backend
python main.py
```

Runs at `http://localhost:8000`

### 3. Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Patient | shanmuganathan.p@aptean.com | Test123 |
| Doctor | Any email | Any password (6+ chars, 1 uppercase, 1 number) |

> Sign up first, then log in. Credentials are stored in-memory (resets on refresh).

## ✨ Key Features

### Patient Portal
- **Dual Upload Mode** — Upload lab report (PDF/DOCX/Image) or enter biomarkers manually (38 fields across 9 panels)
- **AI Analysis** — 9-disease risk scores with SHAP waterfall charts showing exactly which biomarkers drive each prediction
- **Wearable Integration** — Manual entry or CSV upload for Fitbit data (heart rate, SpO2, HRV, sleep stages, steps, stress)
- **Live Vitals Dashboard** — Real-time wearable data cards with 7-day trend charts
- **6-Month Biomarker Trends** — Glucose and cholesterol tracking over time
- **Organ Health Radar** — 8-organ function score radar chart

### Doctor Dashboard
- **Clinical Dashboard** — Patient count, high-risk alerts, risk distribution pie chart
- **Patient Management** — Searchable patient list with risk badges and health scores
- **Patient Detail** — Deep-dive view with disease risks, wearable summary, clinical action buttons
- **Alert System** — 8 priority-categorized alerts (critical/high/medium) with click-to-navigate

### Technical
- **API-First with Graceful Fallback** — Works offline with local mock analysis, enhanced with live ML when backend is running
- **Glassmorphism UI** — Dark navy/purple theme, 3D tilt cards, CSS keyframe animations, backdrop blur
- **Responsive** — Mobile-first design (480px max-width container)

## 🧠 ML Pipeline

```
Raw Data → Preprocessing → Feature Engineering → Ensemble Training
                                                    │
                                    ┌───────────────┼───────────────┐
                                    │               │               │
                              Random Forest    XGBoost          LSTM
                                    │               │               │
                                    └───────┬───────┘               │
                                            │                       │
                                     Stacking Meta-learner ◄────────┘
                                            │
                                    Rule-Weighted Hybrid
                                            │
                                    SHAP Explainability
                                            │
                                    Risk Score (0-100%)
```

## 📊 Sample Lab Report Values (used for demo)

```
Patient: Shanmuganathan P. | Age: 32 | Sex: Male
Fasting Glucose: 112 mg/dL ↑  | HbA1c: 5.9% ↑
Total Cholesterol: 210 ↑      | LDL: 128 ↑  | Triglycerides: 155 ↑
Vitamin D: 22 ng/mL ↓         | BP: 128/82   | BMI: 27.5
```

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Recharts, Lucide Icons |
| Backend | FastAPI, Uvicorn |
| ML | scikit-learn, XGBoost, TensorFlow/Keras |
| Explainability | SHAP |
| OCR | Tesseract (pytesseract) |
| Styling | Inline CSS, Glassmorphism, CSS Animations |

## 📄 Research Paper

This project is based on the research conducted at **PSNA College of Engineering and Technology, Dindigul, Tamil Nadu** on proactive disease prediction using multimodal AI combining biochemical markers, wearable sensor data, and ensemble learning.

## 📝 License

This project is for academic and research purposes.
