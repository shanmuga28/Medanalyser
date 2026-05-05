"""
ProactiveHealth — FastAPI Backend Server
==========================================
REST API for the AI-Powered Disease Risk Prediction System.

Endpoints:
  POST /api/predict          — Run full disease risk analysis
  POST /api/predict/{disease} — Single disease prediction
  POST /api/upload-report    — Upload and parse medical report
  POST /api/wearable         — Submit wearable data
  POST /api/temporal          — LSTM temporal analysis
  GET  /api/health           — Health check
  GET  /api/models/status    — Model training status

Reference:
  "Integrated Biochemical and Clinical Determinant Analysis
   for Proactive Disease Risk Prediction"

Run:
  cd backend
  python main.py
  → Server starts at http://localhost:8000
  → API docs at http://localhost:8000/docs
"""

import os
import sys
import json
import tempfile
import shutil
from datetime import datetime

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, List, Any

# ─── Add project paths ──────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(BASE_DIR, "models"))
sys.path.insert(0, os.path.join(BASE_DIR, "utils"))

from predict import predict_all_diseases, predict_disease, predict_temporal
from report_parser import parse_medical_report, parse_json_biomarkers
from preprocessing import classify_biomarker, REFERENCE_RANGES

# ─── App ────────────────────────────────────────────────
app = FastAPI(
    title="ProactiveHealth API",
    description="AI-Powered Disease Risk Prediction System — RF + XGBoost + LSTM Ensemble with SHAP Explainability",
    version="1.0.0",
)

# CORS — allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Pydantic Schemas ──────────────────────────────────

class BiomarkerInput(BaseModel):
    """Biomarker values submitted from the frontend."""
    # Basic info
    age: Optional[float] = Field(35, description="Patient age")
    sex: Optional[str] = Field("M", description="M or F")

    # Diabetes markers
    fasting_glucose: Optional[float] = Field(None, description="mg/dL")
    hba1c: Optional[float] = Field(None, description="%")
    insulin: Optional[float] = Field(None, description="μIU/mL")

    # Lipid panel
    total_cholesterol: Optional[float] = Field(None, description="mg/dL")
    hdl: Optional[float] = Field(None, description="mg/dL")
    ldl: Optional[float] = Field(None, description="mg/dL")
    triglycerides: Optional[float] = Field(None, description="mg/dL")

    # CBC
    hemoglobin: Optional[float] = Field(None, description="g/dL")
    wbc: Optional[float] = Field(None, description="/μL")
    platelets: Optional[float] = Field(None, description="K/μL")

    # Liver
    alt: Optional[float] = Field(None, description="U/L")
    ast: Optional[float] = Field(None, description="U/L")
    total_bilirubin: Optional[float] = Field(None, description="mg/dL")
    albumin: Optional[float] = Field(None, description="g/dL")

    # Kidney
    serum_creatinine: Optional[float] = Field(None, description="mg/dL")
    blood_urea: Optional[float] = Field(None, description="mg/dL")
    sodium: Optional[float] = Field(None, description="mEq/L")
    potassium: Optional[float] = Field(None, description="mEq/L")

    # Thyroid
    tsh: Optional[float] = Field(None, description="mIU/L")
    t3: Optional[float] = Field(None, description="ng/dL")
    t4: Optional[float] = Field(None, description="μg/dL")

    # Vitamins
    vitamin_d: Optional[float] = Field(None, description="ng/mL")
    b12: Optional[float] = Field(None, description="pg/mL")
    iron: Optional[float] = Field(None, description="μg/dL")

    # Vitals
    blood_pressure: Optional[float] = Field(None, description="mmHg systolic")
    bmi: Optional[float] = Field(None, description="kg/m²")


class WearableInput(BaseModel):
    """Wearable sensor data (manual entry or from device)."""
    heart_rate: Optional[float] = Field(None, description="bpm")
    heart_rate_max: Optional[float] = Field(None, description="max bpm")
    spo2: Optional[float] = Field(None, description="%")
    hrv: Optional[float] = Field(None, description="ms")
    steps: Optional[float] = Field(None, description="daily steps")
    sleep_hours: Optional[float] = Field(None, description="total hours")
    sleep_deep: Optional[float] = Field(None, description="deep sleep hours")
    sleep_light: Optional[float] = Field(None, description="light sleep hours")
    sleep_rem: Optional[float] = Field(None, description="REM sleep hours")
    calories: Optional[float] = Field(None, description="kcal burned")
    stress: Optional[float] = Field(None, description="0-100")
    skin_temp: Optional[float] = Field(None, description="°C")
    resp_rate: Optional[float] = Field(None, description="breaths/min")


class PredictionRequest(BaseModel):
    """Full prediction request with biomarkers + optional wearable data."""
    biomarkers: Dict[str, Any]
    wearable: Optional[Dict[str, Any]] = None


class TemporalRequest(BaseModel):
    """LSTM temporal analysis request with historical wearable data."""
    history: List[List[float]] = Field(
        ...,
        description="List of daily readings: [heart_rate, spo2, hrv, steps, sleep, stress]"
    )


# ─── Endpoints ──────────────────────────────────────────

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "ProactiveHealth API",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat(),
    }


@app.get("/api/models/status")
async def models_status():
    """Check which models are trained and available."""
    model_dir = os.path.join(BASE_DIR, "saved_models")
    models = {
        "diabetes_rf": os.path.exists(os.path.join(model_dir, "diabetes_rf.pkl")),
        "diabetes_xgb": os.path.exists(os.path.join(model_dir, "diabetes_xgb.pkl")),
        "heart_rf": os.path.exists(os.path.join(model_dir, "heart_rf.pkl")),
        "heart_xgb": os.path.exists(os.path.join(model_dir, "heart_xgb.pkl")),
        "liver_rf": os.path.exists(os.path.join(model_dir, "liver_rf.pkl")),
        "kidney_rf": os.path.exists(os.path.join(model_dir, "kidney_rf.pkl")),
        "thyroid_xgb": os.path.exists(os.path.join(model_dir, "thyroid_xgb.pkl")),
        "lstm_temporal": os.path.exists(os.path.join(model_dir, "lstm_temporal.keras")),
    }
    all_ready = all(v for k, v in models.items() if k != "lstm_temporal")

    return {
        "models": models,
        "all_core_models_ready": all_ready,
        "message": "All core models trained ✓" if all_ready else "Run: python models/train_models.py",
    }


@app.post("/api/predict")
async def predict_full(request: PredictionRequest):
    """
    Run full disease risk analysis with all models.
    Returns disease risks, overall score, biomarker status, and recommendations.
    """
    try:
        result = predict_all_diseases(request.biomarkers, request.wearable)
        return {
            "success": True,
            "timestamp": datetime.now().isoformat(),
            "data": result,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/predict/{disease}")
async def predict_single(disease: str, request: PredictionRequest):
    """Run prediction for a specific disease."""
    valid = ["diabetes", "heart", "liver", "kidney", "thyroid"]
    if disease not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid disease. Choose from: {valid}")

    try:
        result = predict_disease(disease, request.biomarkers, request.wearable)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/upload-report")
async def upload_report(file: UploadFile = File(...)):
    """
    Upload a medical report file for NLP-based biomarker extraction.
    Supports: PDF, DOCX, TXT, CSV, XLSX, images, DICOM, HL7
    """
    allowed_ext = {".pdf", ".docx", ".doc", ".txt", ".rtf", ".csv", ".xlsx", ".xls",
                   ".jpg", ".jpeg", ".png", ".bmp", ".tiff", ".dicom", ".hl7"}

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {ext}")

    # Save temporarily
    tmp_dir = tempfile.mkdtemp()
    tmp_path = os.path.join(tmp_dir, file.filename)

    try:
        with open(tmp_path, "wb") as f:
            content = await file.read()
            f.write(content)

        # Parse the report
        parsed = parse_medical_report(tmp_path)

        # Run predictions if biomarkers were extracted
        predictions = None
        if parsed["biomarkers"]:
            predictions = predict_all_diseases(parsed["biomarkers"])

        return {
            "success": True,
            "filename": file.filename,
            "format": ext,
            "extraction_method": parsed["extraction_method"],
            "biomarkers_found": len(parsed["biomarkers"]),
            "biomarkers": parsed["biomarkers"],
            "predictions": predictions,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.post("/api/wearable")
async def submit_wearable(data: WearableInput):
    """Submit wearable sensor data for integration with predictions."""
    wearable_dict = {k: v for k, v in data.dict().items() if v is not None}
    return {
        "success": True,
        "data_received": wearable_dict,
        "message": f"Received {len(wearable_dict)} wearable metrics",
    }


@app.post("/api/wearable/csv")
async def upload_wearable_csv(file: UploadFile = File(...)):
    """Upload wearable data as CSV file."""
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".csv", ".json"]:
        raise HTTPException(status_code=400, detail="Only CSV and JSON files accepted")

    try:
        content = await file.read()

        if ext == ".json":
            data = json.loads(content.decode("utf-8"))
            return {"success": True, "records": len(data) if isinstance(data, list) else 1, "data": data}

        else:
            import pandas as pd
            from io import StringIO
            df = pd.read_csv(StringIO(content.decode("utf-8")))
            records = df.to_dict(orient="records")
            return {
                "success": True,
                "records": len(records),
                "columns": list(df.columns),
                "data": records[-7:],  # Last 7 days
                "summary": {col: {"mean": round(df[col].mean(), 2), "min": round(df[col].min(), 2), "max": round(df[col].max(), 2)}
                           for col in df.select_dtypes(include=[float, int]).columns}
            }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/temporal")
async def temporal_analysis(request: TemporalRequest):
    """
    Run LSTM temporal analysis on historical wearable data.
    Input: list of daily readings [HR, SpO2, HRV, steps, sleep, stress]
    """
    if len(request.history) < 7:
        raise HTTPException(status_code=400, detail="At least 7 days of data required")

    try:
        result = predict_temporal(request.history)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── Run Server ────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    print("\n" + "═" * 50)
    print("  ProactiveHealth API Server")
    print("  http://localhost:8000")
    print("  Docs: http://localhost:8000/docs")
    print("═" * 50 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
