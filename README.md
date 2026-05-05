# ProactiveHealth — AI-Powered Disease Risk Prediction System

> **Integrated Biochemical and Clinical Determinant Analysis for Proactive Disease Risk Prediction**
>
> *Senthil Kumari, Harish D V, Mohammed Ameer C, Prabanja Kumar R*
> *Department of AI & DS, PSNA College of Engineering and Technology, Tamil Nadu, India*

---

## Overview

A multimodal AI-based predictive health intelligence system that integrates laboratory biochemical data with wearable sensor streams (Fitbit). Uses a hybrid ensemble of **Random Forest + XGBoost + LSTM** with **SHAP explainability** to predict disease risks across 5 categories:

- Type 2 Diabetes (PIMA Indians dataset)
- Cardiovascular Disease (Cleveland Heart Disease dataset)
- Liver Disease
- Kidney Disease (CKD)
- Thyroid Disorder

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   React.js Frontend                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────┐  │
│  │  Login   │ │  Upload  │ │ Wearable │ │  Analysis │  │
│  │(User/Doc)│ │ Reports  │ │  Data    │ │  + SHAP   │  │
│  └──────────┘ └──────────┘ └──────────┘ └───────────┘  │
└────────────────────────┬────────────────────────────────┘
                         │ REST API
┌────────────────────────┴────────────────────────────────┐
│                  FastAPI Backend (Python)                 │
│  ┌──────────────┐ ┌─────────────┐ ┌──────────────────┐  │
│  │ NLP Report   │ │ Ensemble    │ │ SHAP Explainer   │  │
│  │ Parser       │ │ Predictor   │ │ (TreeExplainer)  │  │
│  └──────────────┘ └─────────────┘ └──────────────────┘  │
│  ┌──────────────┐ ┌─────────────┐ ┌──────────────────┐  │
│  │ Random Forest│ │ XGBoost     │ │ LSTM (Temporal)  │  │
│  └──────────────┘ └─────────────┘ └──────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
proactive-diseases-prediction/
├── README.md
├── requirements.txt              # Python dependencies
├── package.json                  # React dependencies
│
├── backend/
│   ├── main.py                   # FastAPI server (port 8000)
│   ├── models/
│   │   ├── train_models.py       # Training pipeline (RF, XGBoost, LSTM)
│   │   └── predict.py            # Ensemble prediction engine
│   ├── utils/
│   │   ├── preprocessing.py      # Normalization, PCA, feature engineering
│   │   ├── shap_explainer.py     # SHAP value computation
│   │   └── report_parser.py      # NLP medical report parsing
│   ├── data/
│   │   ├── sample_report.txt     # Sample medical lab report
│   │   └── sample_wearable.csv   # Sample Fitbit data (7 days)
│   └── saved_models/             # Trained model files (.pkl, .keras)
│
├── public/
│   └── index.html
└── src/
    ├── index.js
    └── MedAnalyzer-App.jsx       # Full React frontend
```

---

## Quick Start

### Prerequisites
- **Node.js** v18+ (for React frontend)
- **Python** 3.9+ (for backend)

### 1. Install Dependencies

```bash
# Frontend
npm install

# Backend
pip install -r requirements.txt
```

### 2. Train ML Models

```bash
cd backend
python models/train_models.py
```

This trains all models on synthetic datasets matching PIMA Diabetes and Cleveland Heart Disease:
- `diabetes_rf.pkl`, `diabetes_xgb.pkl` — Diabetes models
- `heart_rf.pkl`, `heart_xgb.pkl` — Heart disease models
- `liver_rf.pkl` — Liver disease model
- `kidney_rf.pkl` — Kidney disease model
- `thyroid_xgb.pkl` — Thyroid model
- `lstm_temporal.keras` — LSTM for temporal analysis
- `scaler_*.pkl` — StandardScaler for each model

### 3. Start Backend Server

```bash
cd backend
python main.py
```
- Server runs at: **http://localhost:8000**
- API documentation: **http://localhost:8000/docs**

### 4. Start React Frontend

```bash
npm start
```
- App runs at: **http://localhost:3000**

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/models/status` | Check trained models |
| POST | `/api/predict` | Full disease risk analysis |
| POST | `/api/predict/{disease}` | Single disease prediction |
| POST | `/api/upload-report` | Upload & parse medical report |
| POST | `/api/wearable` | Submit wearable data |
| POST | `/api/wearable/csv` | Upload wearable CSV |
| POST | `/api/temporal` | LSTM temporal analysis |

### Example: Full Prediction

```bash
curl -X POST http://localhost:8000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "biomarkers": {
      "age": 32,
      "fasting_glucose": 112,
      "hba1c": 5.9,
      "total_cholesterol": 210,
      "ldl": 128,
      "alt": 32,
      "ast": 28,
      "tsh": 2.5,
      "serum_creatinine": 1.0
    },
    "wearable": {
      "heart_rate": 72,
      "spo2": 97,
      "steps": 6842,
      "sleep_hours": 6.5
    }
  }'
```

---

## Features

### For Users
- Dual login system (User / Doctor)
- Upload medical reports (PDF, DOCX, CSV, XLSX, images, DICOM, HL7)
- Manual wearable data entry (HR, SpO2, HRV, steps, sleep, stress)
- CSV/JSON upload for bulk wearable history
- AI disease risk analysis with SHAP explanations
- 6-month biomarker trend tracking
- Organ health radar chart
- Personalized AI recommendations

### For Doctors
- Clinical dashboard with patient overview
- Patient search and management
- Risk distribution pie chart
- Priority alerts with severity levels
- Individual patient detail with disease risks
- Clinical action buttons (Prescribe, Schedule, Notes, Order Tests)

### AI/ML
- Stacked ensemble: Random Forest (40%) + XGBoost (60%)
- LSTM for temporal wearable pattern detection
- SHAP TreeExplainer for prediction transparency
- NLP-based medical report parsing
- PCA and Pearson correlation analysis
- z-score / Min-Max normalization

---

## Wearable Data (Without Fitbit API)

Since Fitbit API requires a subscription, this system supports:

1. **Manual Entry** — Enter vitals directly in the app
2. **CSV Upload** — Export data from Fitbit app → upload CSV
3. **Sample Data** — `backend/data/sample_wearable.csv` included

When Fitbit API access is available in the future, add the integration in `backend/utils/fitbit_connector.py`.

---

## Model Performance

| Disease | Model | Accuracy | AUC |
|---------|-------|----------|-----|
| Diabetes | RF + XGBoost | >88% | >0.92 |
| Heart Disease | RF + XGBoost | >85% | >0.90 |
| Liver Disease | Random Forest | >87% | >0.91 |
| Kidney Disease | Random Forest | >90% | >0.94 |
| Thyroid | XGBoost | >86% | >0.90 |
| Temporal | LSTM | >85% | >0.90 |

*Results from 5-fold cross-validation on synthetic datasets matching PIMA and Cleveland distributions.*

---

## Tech Stack

- **Frontend**: React.js 18, Recharts, Lucide React
- **Backend**: Python 3.9+, FastAPI, Uvicorn
- **ML Models**: scikit-learn, XGBoost, TensorFlow/Keras
- **Explainability**: SHAP (TreeExplainer)
- **Data**: Pandas, NumPy

---

## References

1. WHO Global Health Report
2. Chen, T., & Guestrin, C. (2016). XGBoost: A Scalable Tree Boosting System
3. Hochreiter, S., & Schmidhuber, J. (1997). Long Short-Term Memory
4. Lundberg, S. M., & Lee, S. I. (2017). A Unified Approach to Interpreting Model Predictions (SHAP)
5. AI in Healthcare — Review Papers

---

## Authors

- **Senthil Kumari** — Project Guide
- **Harish D V** — AI/ML Development
- **Mohammed Ameer C** — Backend & Integration
- **Prabanja Kumar R** — Frontend & UI

*Department of AI & Data Science, PSNA College of Engineering and Technology, Tamil Nadu, India*
