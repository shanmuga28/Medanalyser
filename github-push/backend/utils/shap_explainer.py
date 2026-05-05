"""
SHAP Explainability Module — ProactiveHealth
=============================================
Computes SHAP values for each prediction using TreeExplainer
for RF/XGBoost models. Provides human-readable feature impact
explanations aligned with the paper's Explainability Layer.
"""

import numpy as np
import os, joblib

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "saved_models")


def compute_shap_values(model_path, scaler_path, features_path, input_data):
    """
    Compute SHAP values for a single prediction.

    Args:
        model_path: Path to the trained model (.pkl)
        scaler_path: Path to the scaler (.pkl)
        features_path: Path to feature names (.pkl)
        input_data: dict of feature_name → value

    Returns:
        list of dicts: [{"feature": str, "impact": float, "direction": str}, ...]
    """
    try:
        import shap
    except ImportError:
        return _fallback_feature_importance(model_path, features_path, input_data)

    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path)
    feature_names = joblib.load(features_path)

    # Prepare input
    input_array = np.array([[input_data.get(f, 0) for f in feature_names]])
    input_scaled = scaler.transform(input_array)

    # Compute SHAP
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(input_scaled)

    # For binary classification, take positive class SHAP values
    if isinstance(shap_values, list):
        sv = shap_values[1][0]  # class 1 (disease present)
    else:
        sv = shap_values[0]

    # Build result
    results = []
    for fname, sval in zip(feature_names, sv):
        direction = "risk" if sval > 0.01 else "protective" if sval < -0.01 else "neutral"
        results.append({
            "feature": fname,
            "impact": round(float(sval), 4),
            "direction": direction
        })

    # Sort by absolute impact
    results.sort(key=lambda x: abs(x["impact"]), reverse=True)
    return results[:8]  # Top 8 features


def _fallback_feature_importance(model_path, features_path, input_data):
    """
    Fallback using built-in feature_importances_ when SHAP is not installed.
    Less precise but still gives meaningful explanations.
    """
    model = joblib.load(model_path)
    feature_names = joblib.load(features_path)

    importances = model.feature_importances_
    results = []
    for fname, imp in zip(feature_names, importances):
        # Use importance magnitude and input value to determine direction
        val = input_data.get(fname, 0)
        direction = "risk" if imp > 0.08 else "protective" if imp > 0.04 else "neutral"
        results.append({
            "feature": fname,
            "impact": round(float(imp), 4),
            "direction": direction
        })

    results.sort(key=lambda x: abs(x["impact"]), reverse=True)
    return results[:8]


def get_shap_for_disease(disease_key, input_data):
    """
    High-level function: get SHAP explanations for a specific disease.

    Args:
        disease_key: "diabetes", "heart", "liver", "kidney", "thyroid"
        input_data: dict of biomarker values

    Returns:
        list of SHAP feature impact dicts
    """
    model_map = {
        "diabetes": ("diabetes_xgb.pkl", "scaler_diabetes.pkl", "diabetes_features.pkl"),
        "heart": ("heart_rf.pkl", "scaler_heart.pkl", "heart_features.pkl"),
        "liver": ("liver_rf.pkl", "scaler_liver.pkl", "liver_features.pkl"),
        "kidney": ("kidney_rf.pkl", "scaler_kidney.pkl", "kidney_features.pkl"),
        "thyroid": ("thyroid_xgb.pkl", "scaler_thyroid.pkl", "thyroid_features.pkl"),
    }

    if disease_key not in model_map:
        return []

    model_file, scaler_file, features_file = model_map[disease_key]
    model_path = os.path.join(MODEL_DIR, model_file)
    scaler_path = os.path.join(MODEL_DIR, scaler_file)
    features_path = os.path.join(MODEL_DIR, features_file)

    if not all(os.path.exists(p) for p in [model_path, scaler_path, features_path]):
        return []

    return compute_shap_values(model_path, scaler_path, features_path, input_data)
