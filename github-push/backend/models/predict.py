"""
Prediction Engine — ProactiveHealth
=====================================
Hybrid engine: Rule-Weighted Scoring (from diseases_engine.py) + ML Models.

9 Diseases modelled (matching GitHub repo):
  1. Type 2 Diabetes         6. Liver Disease (NAFLD)
  2. Hypertension             7. Thyroid Disorder
  3. Coronary Artery Disease  8. Sleep Apnea / Sleep Disorder
  4. Anaemia                  9. Metabolic Syndrome
  5. Chronic Kidney Disease

Ensemble: Rule-weighted scoring + Random Forest + XGBoost + LSTM
"""

import os
import numpy as np
import joblib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "saved_models")

import sys
sys.path.insert(0, os.path.join(BASE_DIR, "utils"))
from preprocessing import (
    prepare_diabetes_features, prepare_heart_features,
    prepare_liver_features, prepare_kidney_features,
    prepare_thyroid_features, classify_biomarker,
    compute_overall_health_score, REFERENCE_RANGES
)
from shap_explainer import get_shap_for_disease


def _load_model(name):
    path = os.path.join(MODEL_DIR, name)
    if os.path.exists(path):
        return joblib.load(path)
    return None


def _cap(v, lo=0.0, hi=100.0):
    return max(lo, min(hi, v))


def _tier(pct):
    if pct < 25: return "low"
    if pct < 50: return "medium"
    if pct < 75: return "high"
    return "critical"


def _get(d, key, default=None):
    v = d.get(key, default)
    if v is None:
        return default
    try:
        return float(v)
    except (TypeError, ValueError):
        return default


# ─────────────────────────────────────────────────────────────────
# RULE-WEIGHTED DISEASE SCORERS (ported from diseases_engine.py)
# ─────────────────────────────────────────────────────────────────

def _score_diabetes(lab, wear):
    score, drivers = 0.0, []
    hba1c = _get(lab, "hba1c") or _get(lab, "hba1c")
    fbs = _get(lab, "fasting_glucose")
    steps = _get(wear, "steps") if wear else None
    stress = _get(wear, "stress") if wear else None
    sleep = _get(wear, "sleep_hours") if wear else None

    if hba1c is not None:
        if hba1c >= 6.5: score += 40; drivers.append(f"HbA1c {hba1c}% ≥ 6.5 (diabetic range)")
        elif hba1c >= 5.7: score += 22; drivers.append(f"HbA1c {hba1c}% in pre-diabetic range")
    if fbs is not None:
        if fbs >= 126: score += 30; drivers.append(f"Fasting glucose {fbs} mg/dL ≥ 126")
        elif fbs >= 100: score += 15; drivers.append(f"Fasting glucose {fbs} mg/dL (pre-diabetic)")
    if steps is not None and steps < 4000:
        score += 10; drivers.append(f"Very low daily steps ({int(steps)}) — sedentary risk")
    if stress is not None and stress > 65:
        score += 8; drivers.append(f"High stress index ({stress})")
    if sleep is not None and sleep < 5.5:
        score += 7; drivers.append(f"Sleep deprivation ({sleep}h)")

    return {"disease": "Type 2 Diabetes", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🩸",
            "advice": "Monitor HbA1c and fasting glucose every 3 months. Low-glycaemic diet, 7000+ steps/day."}


def _score_hypertension(lab, wear):
    score, drivers = 0.0, []
    sbp = _get(lab, "blood_pressure") or (_get(wear, "systolic_bp") if wear else None)
    ldl = _get(lab, "ldl")
    trigs = _get(lab, "triglycerides")
    stress = _get(wear, "stress") if wear else None
    sleep = _get(wear, "sleep_hours") if wear else None

    if sbp is not None:
        if sbp >= 180: score += 50; drivers.append(f"Systolic BP {sbp} — hypertensive crisis")
        elif sbp >= 140: score += 35; drivers.append(f"Systolic BP {sbp} — Stage 2 hypertension")
        elif sbp >= 130: score += 20; drivers.append(f"Systolic BP {sbp} — Stage 1 hypertension")
    if ldl is not None and ldl > 160:
        score += 5; drivers.append(f"Elevated LDL {ldl} mg/dL")
    if trigs is not None and trigs > 200:
        score += 5; drivers.append(f"High triglycerides {trigs} mg/dL")
    if stress is not None and stress > 70:
        score += 10; drivers.append(f"High stress index ({stress})")
    if sleep is not None and sleep < 6:
        score += 7; drivers.append(f"Poor sleep ({sleep}h)")

    return {"disease": "Hypertension", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🩺",
            "advice": "Track BP twice daily. Limit sodium <2g/day. If BP ≥140/90, seek physician review."}


def _score_cad(lab, wear):
    score, drivers = 0.0, []
    ldl = _get(lab, "ldl")
    hdl = _get(lab, "hdl")
    trigs = _get(lab, "triglycerides")
    hba1c = _get(lab, "hba1c")
    steps = _get(wear, "steps") if wear else None

    if ldl is not None:
        if ldl > 190: score += 30; drivers.append(f"LDL {ldl} — very high")
        elif ldl > 160: score += 18; drivers.append(f"LDL {ldl} — elevated")
        elif ldl > 130: score += 8; drivers.append(f"LDL {ldl} — borderline")
    if hdl is not None and hdl < 35:
        score += 15; drivers.append(f"Low HDL {hdl} mg/dL")
    if trigs is not None and trigs > 200:
        score += 10; drivers.append(f"Triglycerides {trigs} — elevated CV risk")
    if hba1c is not None and hba1c > 6.5:
        score += 7; drivers.append(f"Diabetic HbA1c {hba1c}% — 2× CAD risk")
    if steps is not None and steps < 3000:
        score += 8; drivers.append(f"Very low activity ({int(steps)} steps)")

    return {"disease": "Coronary Artery Disease", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "❤️",
            "advice": "Heart-healthy Mediterranean diet. 150+ min/week moderate exercise. Request lipid panel + ECG."}


def _score_anaemia(lab, wear):
    score, drivers = 0.0, []
    hgb = _get(lab, "hemoglobin")
    mcv = _get(lab, "mcv")
    rdw = _get(lab, "rdw")
    spo2 = _get(wear, "spo2") if wear else None

    if hgb is not None:
        if hgb < 7: score += 55; drivers.append(f"Severe anaemia: Hgb {hgb}")
        elif hgb < 10: score += 35; drivers.append(f"Moderate anaemia: Hgb {hgb}")
        elif hgb < 12: score += 20; drivers.append(f"Mild anaemia: Hgb {hgb}")
    if mcv is not None:
        if mcv < 75: score += 10; drivers.append(f"Microcytic MCV {mcv} fL")
        elif mcv > 100: score += 10; drivers.append(f"Macrocytic MCV {mcv} fL")
    if rdw is not None and rdw > 15:
        score += 8; drivers.append(f"High RDW {rdw}%")
    if spo2 is not None and spo2 < 95:
        score += 10; drivers.append(f"Low SpO2 {spo2}%")

    return {"disease": "Anaemia", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🔴",
            "advice": "Request iron studies, B12, folate. Increase iron-rich foods."}


def _score_ckd(lab, wear):
    score, drivers = 0.0, []
    creat = _get(lab, "serum_creatinine") or _get(lab, "creatinine")
    urea = _get(lab, "blood_urea") or _get(lab, "urea")
    sbp = _get(lab, "blood_pressure")
    hba1c = _get(lab, "hba1c")

    if creat is not None:
        if creat > 5.0: score += 55; drivers.append(f"Creatinine {creat} — severe")
        elif creat > 2.0: score += 35; drivers.append(f"Creatinine {creat} — moderate CKD")
        elif creat > 1.4: score += 18; drivers.append(f"Creatinine {creat} — mildly elevated")
    if urea is not None:
        if urea > 60: score += 20; drivers.append(f"BUN/Urea {urea} — severely elevated")
        elif urea > 30: score += 10; drivers.append(f"BUN/Urea {urea} — elevated")
    if sbp is not None and sbp > 140:
        score += 8; drivers.append(f"Hypertension {sbp} — CKD driver")
    if hba1c is not None and hba1c > 7.0:
        score += 10; drivers.append(f"Poorly controlled diabetes HbA1c {hba1c}%")

    return {"disease": "Chronic Kidney Disease", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🫘",
            "advice": "Stay hydrated. Avoid NSAIDs. Request eGFR and urine protein/creatinine ratio."}


def _score_liver(lab, wear):
    score, drivers = 0.0, []
    sgpt = _get(lab, "alt") or _get(lab, "sgpt")
    sgot = _get(lab, "ast") or _get(lab, "sgot")
    trigs = _get(lab, "triglycerides")
    steps = _get(wear, "steps") if wear else None

    if sgpt is not None:
        if sgpt > 200: score += 40; drivers.append(f"ALT/SGPT {sgpt} — severely elevated")
        elif sgpt > 80: score += 22; drivers.append(f"ALT/SGPT {sgpt} — elevated")
        elif sgpt > 56: score += 10; drivers.append(f"ALT/SGPT {sgpt} — above normal")
    if sgot is not None:
        if sgot > 120: score += 20; drivers.append(f"AST/SGOT {sgot} — severely elevated")
        elif sgot > 40: score += 10; drivers.append(f"AST/SGOT {sgot} — elevated")
    if sgot and sgpt and sgpt > 0 and (sgot / sgpt) > 2:
        score += 10; drivers.append(f"AST:ALT ratio {sgot/sgpt:.1f} > 2 — alcoholic pattern")
    if trigs is not None and trigs > 200:
        score += 10; drivers.append(f"Triglycerides {trigs} — NAFLD risk")
    if steps is not None and steps < 3000:
        score += 7; drivers.append(f"Very low activity ({int(steps)} steps)")

    return {"disease": "Liver Disease (NAFLD)", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🟤",
            "advice": "Avoid alcohol, processed foods. Maintain healthy weight. Request liver panel + ultrasound."}


def _score_thyroid(lab, wear):
    score, drivers = 0.0, []
    disorder = "Thyroid Disorder"
    tsh = _get(lab, "tsh")
    hr = _get(wear, "heart_rate") if wear else None

    if tsh is not None:
        if tsh > 10: score += 45; drivers.append(f"TSH {tsh} — overt hypothyroidism"); disorder = "Hypothyroidism"
        elif tsh > 4.5: score += 25; drivers.append(f"TSH {tsh} — subclinical hypothyroidism")
        elif tsh < 0.1: score += 45; drivers.append(f"TSH {tsh} — overt hyperthyroidism"); disorder = "Hyperthyroidism"
        elif tsh < 0.4: score += 25; drivers.append(f"TSH {tsh} — subclinical hyperthyroidism")
    if hr is not None and hr > 100 and tsh and tsh < 0.4:
        score += 10; drivers.append(f"Tachycardia {hr} bpm — hyperthyroid")
    if hr is not None and hr < 55 and tsh and tsh > 4.5:
        score += 10; drivers.append(f"Bradycardia {hr} bpm — hypothyroid")

    return {"disease": disorder, "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "🦋",
            "advice": "Request free T3, free T4, anti-TPO antibodies. Consult endocrinologist if abnormal."}


def _score_sleep_apnea(lab, wear):
    score, drivers = 0.0, []
    spo2 = _get(wear, "spo2") if wear else None
    hrv = _get(wear, "hrv") if wear else None
    sleep = _get(wear, "sleep_hours") if wear else None
    stress = _get(wear, "stress") if wear else None

    if spo2 is not None:
        if spo2 < 90: score += 40; drivers.append(f"SpO2 {spo2}% — severe nocturnal hypoxia")
        elif spo2 < 94: score += 22; drivers.append(f"SpO2 {spo2}% — borderline")
    if hrv is not None and hrv < 15:
        score += 15; drivers.append(f"Very low HRV {hrv}ms")
    if sleep is not None and sleep < 5:
        score += 6; drivers.append(f"Short sleep ({sleep}h)")
    if stress is not None and stress > 70:
        score += 7; drivers.append(f"High stress ({stress})")

    return {"disease": "Sleep Apnea / Sleep Disorder", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "😴",
            "advice": "Consider home sleep study. Avoid alcohol before sleep, sleep on side, maintain healthy weight."}


def _score_metabolic_syndrome(lab, wear):
    score, drivers = 0.0, []
    criteria = 0
    sbp = _get(lab, "blood_pressure")
    trigs = _get(lab, "triglycerides")
    hdl = _get(lab, "hdl")
    fbs = _get(lab, "fasting_glucose")
    steps = _get(wear, "steps") if wear else None

    if sbp is not None and sbp >= 130:
        criteria += 1; score += 20; drivers.append(f"Elevated BP {sbp} (MetS criterion)")
    if trigs is not None and trigs >= 150:
        criteria += 1; score += 20; drivers.append(f"High triglycerides {trigs} (MetS criterion)")
    if hdl is not None and hdl < 40:
        criteria += 1; score += 20; drivers.append(f"Low HDL {hdl} (MetS criterion)")
    if fbs is not None and fbs >= 100:
        criteria += 1; score += 20; drivers.append(f"Elevated fasting glucose {fbs} (MetS criterion)")
    if steps is not None and steps < 4000:
        criteria += 1; score += 10; drivers.append(f"Very low activity ({int(steps)} steps)")

    if criteria >= 3:
        score = max(score, 65)
        drivers.insert(0, f"⚠️ {criteria}/5 Metabolic Syndrome criteria met")

    return {"disease": "Metabolic Syndrome", "risk_pct": _cap(score), "risk_tier": _tier(_cap(score)),
            "drivers": drivers, "icon": "⚙️",
            "advice": "Focus on weight loss, 150+ min/week aerobic exercise, reduced refined carbs. Request fasting insulin."}


RULE_SCORERS = [
    _score_diabetes, _score_hypertension, _score_cad, _score_anaemia,
    _score_ckd, _score_liver, _score_thyroid, _score_sleep_apnea,
    _score_metabolic_syndrome,
]


# ─────────────────────────────────────────────────────────────────
# ML MODEL PREDICTION (original ensemble for trained models)
# ─────────────────────────────────────────────────────────────────

def _predict_with_model(model, scaler, features_dict, features_list):
    input_array = np.array([[features_dict.get(f, 0) for f in features_list]])
    input_scaled = scaler.transform(input_array)
    prob = model.predict_proba(input_scaled)[0][1]
    return float(prob)


def predict_disease(disease_key, biomarkers, wearable=None):
    """Run ML prediction for a single disease using the ensemble approach."""
    feature_prep = {
        "diabetes": prepare_diabetes_features,
        "heart": prepare_heart_features,
        "liver": prepare_liver_features,
        "kidney": prepare_kidney_features,
        "thyroid": prepare_thyroid_features,
    }

    if disease_key not in feature_prep:
        return {"error": f"Unknown disease: {disease_key}"}

    features = feature_prep[disease_key](biomarkers, wearable)

    model_configs = {
        "diabetes": [("diabetes_rf.pkl", "Random Forest"), ("diabetes_xgb.pkl", "XGBoost")],
        "heart": [("heart_rf.pkl", "Random Forest"), ("heart_xgb.pkl", "XGBoost")],
        "liver": [("liver_rf.pkl", "Random Forest")],
        "kidney": [("kidney_rf.pkl", "Random Forest")],
        "thyroid": [("thyroid_xgb.pkl", "XGBoost")],
    }

    scaler = _load_model(f"scaler_{disease_key}.pkl")
    feature_names = _load_model(f"{disease_key}_features.pkl")

    if scaler is None or feature_names is None:
        return {"error": f"Models not trained for {disease_key}. Run train_models.py first."}

    predictions, models_used = [], []
    for model_file, model_name in model_configs.get(disease_key, []):
        model = _load_model(model_file)
        if model:
            prob = _predict_with_model(model, scaler, features, feature_names)
            predictions.append(prob)
            models_used.append(model_name)

    if not predictions:
        return {"error": f"No trained models found for {disease_key}"}

    if len(predictions) == 2:
        risk_prob = predictions[0] * 0.4 + predictions[1] * 0.6
        primary_model = "Ensemble (RF + XGBoost)"
    else:
        risk_prob = predictions[0]
        primary_model = models_used[0]

    risk_percent = round(risk_prob * 100, 1)
    severity = "high" if risk_percent >= 60 else "medium" if risk_percent >= 35 else "low"

    if len(predictions) >= 2:
        confidence = round(80 + (1 - abs(predictions[0] - predictions[1])) * 20, 1)
    else:
        confidence = 85.0

    shap_values = get_shap_for_disease(disease_key, features)

    return {
        "disease": disease_key,
        "risk_percent": risk_percent,
        "severity": severity,
        "model": primary_model,
        "confidence": confidence,
        "shap_values": shap_values,
        "features_used": features,
    }


# ─────────────────────────────────────────────────────────────────
# MAIN API: predict_all_diseases (9 diseases)
# ─────────────────────────────────────────────────────────────────

def predict_all_diseases(biomarkers, wearable=None):
    """
    Run predictions for ALL 9 diseases using hybrid:
    Rule-Weighted Scoring + ML Ensemble where models are available.
    """
    # 1. Run all 9 rule-weighted scorers
    rule_results = []
    for scorer in RULE_SCORERS:
        try:
            result = scorer(biomarkers, wearable or {})
            rule_results.append(result)
        except Exception:
            continue

    # 2. Also run ML models where available (diabetes, heart, liver, kidney, thyroid)
    ml_map = {}
    for d in ["diabetes", "heart", "liver", "kidney", "thyroid"]:
        try:
            ml = predict_disease(d, biomarkers, wearable)
            if "error" not in ml:
                ml_map[d] = ml
        except Exception:
            pass

    # 3. Merge: use rule-weighted as primary, enhance with ML confidence where available
    disease_risks = {}
    disease_ml_keys = {
        "Type 2 Diabetes": "diabetes",
        "Hypertension": "heart",
        "Coronary Artery Disease": "heart",
        "Chronic Kidney Disease": "kidney",
        "Liver Disease (NAFLD)": "liver",
    }

    for r in rule_results:
        name = r["disease"]
        entry = {
            "display_name": name,
            "risk_percent": round(r["risk_pct"], 1),
            "severity": r["risk_tier"],
            "model": "Rule-Weighted",
            "confidence": 90.0,
            "drivers": r.get("drivers", []),
            "icon": r.get("icon", "🔬"),
            "advice": r.get("advice", ""),
        }

        # Enhance with ML if available
        ml_key = disease_ml_keys.get(name)
        if ml_key and ml_key in ml_map:
            ml = ml_map[ml_key]
            entry["model"] = f"Rule-Weighted + {ml.get('model', 'ML')}"
            entry["confidence"] = ml.get("confidence", 90.0)
            entry["shap_values"] = ml.get("shap_values", [])

        disease_risks[name] = entry

    # 4. Overall health score
    risks = [r["risk_percent"] for r in disease_risks.values()]
    avg_risk = sum(risks) / len(risks) if risks else 0
    overall_score = round(100 - avg_risk, 1)

    # 5. Classify biomarkers
    biomarker_status = []
    for bname, value in biomarkers.items():
        if bname in REFERENCE_RANGES:
            ref = REFERENCE_RANGES[bname]
            status = classify_biomarker(bname, value)
            biomarker_status.append({
                "name": bname, "value": value,
                "unit": ref["unit"], "range": f"{ref['min']}-{ref['max']}",
                "status": status,
            })

    # 6. Recommendations
    recommendations = _generate_recommendations(disease_risks, biomarkers, wearable)

    return {
        "overall_score": overall_score,
        "disease_risks": disease_risks,
        "biomarker_status": biomarker_status,
        "recommendations": recommendations,
        "diseases_analyzed": len(disease_risks),
    }


def predict_temporal(wearable_history):
    """Run LSTM temporal prediction on wearable history data."""
    try:
        from tensorflow import keras
        model_path = os.path.join(MODEL_DIR, "lstm_temporal.keras")
        scaler_path = os.path.join(MODEL_DIR, "scaler_lstm_temporal.pkl")

        if not os.path.exists(model_path):
            return {"error": "LSTM model not found. Run train_models.py first."}

        model = keras.models.load_model(model_path)
        scaler = joblib.load(scaler_path)

        seq_length, n_features = 30, 6
        data = np.array(wearable_history)

        if len(data) < seq_length:
            padding = np.tile(data[:1], (seq_length - len(data), 1))
            data = np.vstack([padding, data])
        elif len(data) > seq_length:
            data = data[-seq_length:]

        data_flat = scaler.transform(data.reshape(-1, n_features))
        data = data_flat.reshape(1, seq_length, n_features)

        prob = float(model.predict(data, verbose=0)[0][0])

        return {
            "deterioration_risk": round(prob * 100, 1),
            "trend": "increasing" if prob > 0.5 else "stable",
            "model": "LSTM",
            "days_analyzed": min(len(wearable_history), seq_length),
        }
    except ImportError:
        return {"error": "TensorFlow not installed. LSTM unavailable."}
    except Exception as e:
        return {"error": str(e)}


def _generate_recommendations(disease_risks, biomarkers, wearable=None):
    """Generate personalized recommendations based on 9-disease predictions."""
    recs = []

    diabetes = disease_risks.get("Type 2 Diabetes", {})
    if diabetes.get("risk_percent", 0) > 50:
        recs.append({"priority": "high", "category": "Diabetes",
                      "text": "Monitor HbA1c and fasting glucose every 3 months. Low-glycaemic diet, 7000+ steps/day. Consult endocrinologist if HbA1c ≥ 6.5%."})

    metsyn = disease_risks.get("Metabolic Syndrome", {})
    if metsyn.get("risk_percent", 0) > 40:
        recs.append({"priority": "high", "category": "Metabolic",
                      "text": "Multiple Metabolic Syndrome criteria met. Focus on weight loss, 150+ min/week aerobic exercise, reduced refined carb intake."})

    if biomarkers.get("vitamin_d", 30) < 30:
        recs.append({"priority": "high", "category": "Supplement",
                      "text": f"Vitamin D critically low ({biomarkers.get('vitamin_d', 'N/A')} ng/mL). Begin D3 supplementation 2000 IU/day, retest in 90 days."})

    cad = disease_risks.get("Coronary Artery Disease", {})
    if cad.get("risk_percent", 0) > 25:
        recs.append({"priority": "medium", "category": "Cardiovascular",
                      "text": "Adopt Mediterranean diet. Request lipid panel + ECG. LDL and triglycerides elevated."})

    htn = disease_risks.get("Hypertension", {})
    if htn.get("risk_percent", 0) > 20:
        recs.append({"priority": "medium", "category": "Hypertension",
                      "text": "Track BP twice daily. Limit sodium <2g/day. If consistently ≥140/90, seek physician review."})

    sleep = disease_risks.get("Sleep Apnea / Sleep Disorder", {})
    if sleep.get("risk_percent", 0) > 15:
        recs.append({"priority": "medium", "category": "Sleep",
                      "text": "Improve sleep consistency. Consider sleep study if snoring or daytime fatigue present."})

    recs.append({"priority": "low", "category": "Follow-up",
                  "text": "Schedule comprehensive follow-up: lipid panel, HbA1c, fasting insulin, Vitamin D, liver panel in 90 days."})

    return recs
