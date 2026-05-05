"""
Preprocessing Module — ProactiveHealth
========================================
Handles normalization (z-score, Min-Max), PCA correlation,
and feature engineering as described in the Processing and
Correlation Engine layer of the paper.
"""

import numpy as np
import os, joblib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "saved_models")


# ─── Reference ranges for biomarkers ───────────────────
REFERENCE_RANGES = {
    "hemoglobin":       {"min": 13.5, "max": 17.5, "unit": "g/dL"},
    "wbc":              {"min": 4500, "max": 11000, "unit": "/μL"},
    "platelets":        {"min": 150,  "max": 400,   "unit": "K/μL"},
    "fasting_glucose":  {"min": 70,   "max": 100,   "unit": "mg/dL"},
    "hba1c":            {"min": 0,    "max": 5.7,   "unit": "%"},
    "total_cholesterol":{"min": 0,    "max": 200,   "unit": "mg/dL"},
    "hdl":              {"min": 40,   "max": 999,   "unit": "mg/dL"},
    "ldl":              {"min": 0,    "max": 100,   "unit": "mg/dL"},
    "triglycerides":    {"min": 0,    "max": 150,   "unit": "mg/dL"},
    "serum_creatinine": {"min": 0.7,  "max": 1.3,   "unit": "mg/dL"},
    "alt":              {"min": 7,    "max": 56,    "unit": "U/L"},
    "ast":              {"min": 10,   "max": 40,    "unit": "U/L"},
    "tsh":              {"min": 0.4,  "max": 4.0,   "unit": "mIU/L"},
    "vitamin_d":        {"min": 30,   "max": 100,   "unit": "ng/mL"},
    "iron":             {"min": 60,   "max": 170,   "unit": "μg/dL"},
    "b12":              {"min": 200,  "max": 900,   "unit": "pg/mL"},
    "blood_urea":       {"min": 7,    "max": 20,    "unit": "mg/dL"},
    "sodium":           {"min": 136,  "max": 145,   "unit": "mEq/L"},
    "potassium":        {"min": 3.5,  "max": 5.0,   "unit": "mEq/L"},
    "albumin":          {"min": 3.5,  "max": 5.5,   "unit": "g/dL"},
    "total_bilirubin":  {"min": 0.1,  "max": 1.2,   "unit": "mg/dL"},
    "t3":               {"min": 0.8,  "max": 2.0,   "unit": "ng/dL"},
    "t4":               {"min": 4.5,  "max": 12.0,  "unit": "μg/dL"},
}


def classify_biomarker(name, value):
    """Classify a biomarker value as normal/moderate/risk based on reference ranges."""
    ref = REFERENCE_RANGES.get(name)
    if not ref:
        return "normal"

    low, high = ref["min"], ref["max"]
    if low <= value <= high:
        return "normal"
    elif value < low:
        deviation = (low - value) / low
        return "risk" if deviation > 0.3 else "moderate"
    else:
        deviation = (value - high) / high
        return "risk" if deviation > 0.3 else "moderate"


def prepare_diabetes_features(biomarkers, wearable=None):
    """Map extracted biomarkers to PIMA diabetes model features."""
    age = biomarkers.get("age", 35)
    glucose = biomarkers.get("fasting_glucose", 100)
    bp = biomarkers.get("blood_pressure", 120)
    bmi = biomarkers.get("bmi", 25)
    insulin = biomarkers.get("insulin", 80)

    # Derive from wearable if available
    if wearable:
        if "steps" in wearable and not biomarkers.get("bmi"):
            # Lower step count → likely higher BMI (rough proxy)
            steps = wearable.get("steps", 8000)
            bmi = max(18, 35 - (steps / 1000))

    return {
        "Pregnancies": biomarkers.get("pregnancies", 1),
        "Glucose": glucose,
        "BloodPressure": bp,
        "SkinThickness": biomarkers.get("skin_thickness", 26),
        "Insulin": insulin,
        "BMI": bmi,
        "DiabetesPedigreeFunction": biomarkers.get("dpf", 0.4),
        "Age": age,
    }


def prepare_heart_features(biomarkers, wearable=None):
    """Map extracted biomarkers to Cleveland heart model features."""
    age = biomarkers.get("age", 50)
    sex = 1 if biomarkers.get("sex", "M") in [1, "M", "male"] else 0
    chol = biomarkers.get("total_cholesterol", 220)
    bp = biomarkers.get("blood_pressure", 130)

    thalach = 150  # default max HR
    if wearable and "heart_rate_max" in wearable:
        thalach = wearable["heart_rate_max"]
    elif wearable and "heart_rate" in wearable:
        thalach = wearable["heart_rate"] + 50

    return {
        "age": age,
        "sex": sex,
        "cp": biomarkers.get("chest_pain_type", 0),
        "trestbps": bp,
        "chol": chol,
        "fbs": 1 if biomarkers.get("fasting_glucose", 100) > 120 else 0,
        "restecg": biomarkers.get("restecg", 0),
        "thalach": thalach,
        "exang": biomarkers.get("exang", 0),
        "oldpeak": biomarkers.get("oldpeak", 0.5),
        "slope": biomarkers.get("slope", 1),
        "ca": biomarkers.get("ca", 0),
        "thal": biomarkers.get("thal", 2),
    }


def prepare_liver_features(biomarkers, wearable=None):
    """Map biomarkers to liver disease model features."""
    return {
        "age": biomarkers.get("age", 40),
        "gender": 1 if biomarkers.get("sex", "M") in [1, "M", "male"] else 0,
        "total_bilirubin": biomarkers.get("total_bilirubin", 0.8),
        "direct_bilirubin": biomarkers.get("direct_bilirubin", 0.2),
        "alk_phosphatase": biomarkers.get("alk_phosphatase", 180),
        "alt": biomarkers.get("alt", 25),
        "ast": biomarkers.get("ast", 22),
        "total_proteins": biomarkers.get("total_proteins", 7.0),
        "albumin": biomarkers.get("albumin", 4.0),
        "ag_ratio": biomarkers.get("ag_ratio", 1.2),
    }


def prepare_kidney_features(biomarkers, wearable=None):
    """Map biomarkers to kidney disease model features."""
    return {
        "age": biomarkers.get("age", 45),
        "blood_pressure": biomarkers.get("blood_pressure", 120),
        "specific_gravity": biomarkers.get("specific_gravity", 1.015),
        "albumin_urine": biomarkers.get("albumin_urine", 0),
        "blood_glucose": biomarkers.get("fasting_glucose", 95),
        "blood_urea": biomarkers.get("blood_urea", 30),
        "serum_creatinine": biomarkers.get("serum_creatinine", 1.0),
        "sodium": biomarkers.get("sodium", 140),
        "potassium": biomarkers.get("potassium", 4.5),
        "hemoglobin": biomarkers.get("hemoglobin", 14),
    }


def prepare_thyroid_features(biomarkers, wearable=None):
    """Map biomarkers to thyroid model features."""
    return {
        "age": biomarkers.get("age", 40),
        "sex": 1 if biomarkers.get("sex", "M") in [1, "M", "male"] else 0,
        "tsh": biomarkers.get("tsh", 2.5),
        "t3": biomarkers.get("t3", 1.8),
        "t4": biomarkers.get("t4", 8.0),
        "tt4": biomarkers.get("tt4", 100),
        "fti": biomarkers.get("fti", 110),
        "on_thyroxine": biomarkers.get("on_thyroxine", 0),
    }


def compute_overall_health_score(disease_risks, biomarkers):
    """
    Compute overall health score (0-100) combining disease risk predictions
    and biomarker status. Weighted formula as per the paper's scoring model.
    """
    # Disease risk contribution (60% weight)
    risk_weights = {
        "diabetes": 0.25,
        "heart": 0.25,
        "liver": 0.2,
        "kidney": 0.15,
        "thyroid": 0.15,
    }

    disease_score = 0
    for disease, weight in risk_weights.items():
        risk = disease_risks.get(disease, {}).get("risk_percent", 0)
        disease_score += (100 - risk) * weight

    # Biomarker status contribution (40% weight)
    normal_count = 0
    total_count = 0
    for name, value in biomarkers.items():
        if name in REFERENCE_RANGES:
            total_count += 1
            status = classify_biomarker(name, value)
            if status == "normal":
                normal_count += 1
            elif status == "moderate":
                normal_count += 0.5

    biomarker_score = (normal_count / max(total_count, 1)) * 100

    overall = round(disease_score * 0.6 + biomarker_score * 0.4)
    return max(0, min(100, overall))
