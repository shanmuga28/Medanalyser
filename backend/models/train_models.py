"""
Model Training Pipeline — ProactiveHealth AI System
=====================================================
Trains Random Forest, XGBoost, and LSTM models on:
  • PIMA Indians Diabetes Dataset
  • Cleveland Heart Disease Dataset
  • Synthetic Liver, Kidney, Thyroid datasets

Generates:
  - saved_models/diabetes_rf.pkl
  - saved_models/diabetes_xgb.pkl
  - saved_models/heart_rf.pkl
  - saved_models/heart_xgb.pkl
  - saved_models/liver_rf.pkl
  - saved_models/kidney_rf.pkl
  - saved_models/thyroid_xgb.pkl
  - saved_models/lstm_temporal.keras
  - saved_models/scaler_*.pkl  (one per disease)

Reference:
  "Integrated Biochemical and Clinical Determinant Analysis
   for Proactive Disease Risk Prediction"
  — Senthil Kumari, Harish D V, Mohammed Ameer C, Prabanja Kumar R
     PSNA College of Engineering and Technology
"""

import os, sys, warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import StandardScaler, MinMaxScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, roc_auc_score, classification_report
import xgboost as xgb
import joblib

# ─── Paths ─────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
MODEL_DIR = os.path.join(BASE_DIR, "saved_models")
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(DATA_DIR, exist_ok=True)


# ══════════════════════════════════════════════════════════
# 1. GENERATE / LOAD DATASETS
# ══════════════════════════════════════════════════════════

def generate_pima_diabetes_dataset(n=768):
    """
    Synthetic recreation of the PIMA Indians Diabetes dataset.
    8 features: Pregnancies, Glucose, BloodPressure, SkinThickness,
                Insulin, BMI, DiabetesPedigreeFunction, Age
    Target: 0 (no diabetes) / 1 (diabetes)
    """
    np.random.seed(42)
    # Healthy group (~65%)
    n_healthy = int(n * 0.65)
    n_diabetic = n - n_healthy

    def gen_group(n_samples, diabetic=False):
        if diabetic:
            return pd.DataFrame({
                "Pregnancies": np.random.randint(2, 14, n_samples),
                "Glucose": np.random.normal(155, 30, n_samples).clip(100, 250),
                "BloodPressure": np.random.normal(78, 12, n_samples).clip(50, 110),
                "SkinThickness": np.random.normal(32, 10, n_samples).clip(10, 60),
                "Insulin": np.random.normal(180, 80, n_samples).clip(30, 500),
                "BMI": np.random.normal(35, 7, n_samples).clip(20, 55),
                "DiabetesPedigreeFunction": np.random.exponential(0.6, n_samples).clip(0.08, 2.4),
                "Age": np.random.randint(30, 70, n_samples),
                "Outcome": 1
            })
        else:
            return pd.DataFrame({
                "Pregnancies": np.random.randint(0, 8, n_samples),
                "Glucose": np.random.normal(105, 20, n_samples).clip(60, 160),
                "BloodPressure": np.random.normal(70, 10, n_samples).clip(40, 100),
                "SkinThickness": np.random.normal(26, 8, n_samples).clip(5, 50),
                "Insulin": np.random.normal(80, 40, n_samples).clip(15, 300),
                "BMI": np.random.normal(28, 5, n_samples).clip(18, 45),
                "DiabetesPedigreeFunction": np.random.exponential(0.35, n_samples).clip(0.08, 2.0),
                "Age": np.random.randint(21, 60, n_samples),
                "Outcome": 0
            })

    df = pd.concat([gen_group(n_healthy, False), gen_group(n_diabetic, True)], ignore_index=True)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    return df


def generate_cleveland_heart_dataset(n=303):
    """
    Synthetic recreation of Cleveland Heart Disease dataset.
    13 features → binary target (0 = no disease, 1 = disease)
    """
    np.random.seed(43)
    n_healthy = int(n * 0.54)
    n_disease = n - n_healthy

    def gen_group(n_samples, disease=False):
        if disease:
            return pd.DataFrame({
                "age": np.random.randint(45, 77, n_samples),
                "sex": np.random.choice([0, 1], n_samples, p=[0.3, 0.7]),
                "cp": np.random.choice([0, 1, 2, 3], n_samples, p=[0.1, 0.2, 0.3, 0.4]),
                "trestbps": np.random.normal(145, 20, n_samples).clip(100, 200),
                "chol": np.random.normal(260, 40, n_samples).clip(150, 400),
                "fbs": np.random.choice([0, 1], n_samples, p=[0.4, 0.6]),
                "restecg": np.random.choice([0, 1, 2], n_samples, p=[0.3, 0.5, 0.2]),
                "thalach": np.random.normal(130, 20, n_samples).clip(80, 190),
                "exang": np.random.choice([0, 1], n_samples, p=[0.3, 0.7]),
                "oldpeak": np.random.exponential(1.8, n_samples).clip(0, 5),
                "slope": np.random.choice([0, 1, 2], n_samples, p=[0.2, 0.3, 0.5]),
                "ca": np.random.choice([0, 1, 2, 3], n_samples, p=[0.2, 0.3, 0.3, 0.2]),
                "thal": np.random.choice([0, 1, 2, 3], n_samples, p=[0.1, 0.1, 0.4, 0.4]),
                "target": 1
            })
        else:
            return pd.DataFrame({
                "age": np.random.randint(29, 70, n_samples),
                "sex": np.random.choice([0, 1], n_samples, p=[0.4, 0.6]),
                "cp": np.random.choice([0, 1, 2, 3], n_samples, p=[0.5, 0.3, 0.15, 0.05]),
                "trestbps": np.random.normal(125, 15, n_samples).clip(90, 170),
                "chol": np.random.normal(220, 35, n_samples).clip(120, 350),
                "fbs": np.random.choice([0, 1], n_samples, p=[0.8, 0.2]),
                "restecg": np.random.choice([0, 1, 2], n_samples, p=[0.6, 0.3, 0.1]),
                "thalach": np.random.normal(155, 18, n_samples).clip(90, 200),
                "exang": np.random.choice([0, 1], n_samples, p=[0.8, 0.2]),
                "oldpeak": np.random.exponential(0.5, n_samples).clip(0, 3),
                "slope": np.random.choice([0, 1, 2], n_samples, p=[0.15, 0.55, 0.3]),
                "ca": np.random.choice([0, 1, 2, 3], n_samples, p=[0.55, 0.25, 0.15, 0.05]),
                "thal": np.random.choice([0, 1, 2, 3], n_samples, p=[0.05, 0.4, 0.45, 0.1]),
                "target": 0
            })

    df = pd.concat([gen_group(n_healthy, False), gen_group(n_disease, True)], ignore_index=True)
    df = df.sample(frac=1, random_state=43).reset_index(drop=True)
    return df


def generate_liver_dataset(n=500):
    """Synthetic liver disease dataset based on ALT, AST, ALP, bilirubin, albumin."""
    np.random.seed(44)
    n_healthy = int(n * 0.72)
    n_disease = n - n_healthy

    healthy = pd.DataFrame({
        "age": np.random.randint(25, 65, n_healthy),
        "gender": np.random.choice([0, 1], n_healthy),
        "total_bilirubin": np.random.normal(0.8, 0.3, n_healthy).clip(0.1, 2),
        "direct_bilirubin": np.random.normal(0.2, 0.1, n_healthy).clip(0, 1),
        "alk_phosphatase": np.random.normal(180, 40, n_healthy).clip(60, 350),
        "alt": np.random.normal(25, 10, n_healthy).clip(5, 56),
        "ast": np.random.normal(22, 8, n_healthy).clip(5, 40),
        "total_proteins": np.random.normal(7.0, 0.5, n_healthy).clip(5, 9),
        "albumin": np.random.normal(4.0, 0.4, n_healthy).clip(2.5, 5.5),
        "ag_ratio": np.random.normal(1.2, 0.2, n_healthy).clip(0.5, 2),
        "target": 0
    })
    disease = pd.DataFrame({
        "age": np.random.randint(35, 75, n_disease),
        "gender": np.random.choice([0, 1], n_disease),
        "total_bilirubin": np.random.normal(3.5, 2, n_disease).clip(1, 15),
        "direct_bilirubin": np.random.normal(1.5, 1, n_disease).clip(0.2, 8),
        "alk_phosphatase": np.random.normal(350, 120, n_disease).clip(100, 800),
        "alt": np.random.normal(75, 35, n_disease).clip(30, 200),
        "ast": np.random.normal(65, 30, n_disease).clip(25, 180),
        "total_proteins": np.random.normal(6.2, 0.8, n_disease).clip(4, 8),
        "albumin": np.random.normal(3.0, 0.6, n_disease).clip(1.5, 4.5),
        "ag_ratio": np.random.normal(0.8, 0.25, n_disease).clip(0.3, 1.5),
        "target": 0
    })
    disease["target"] = 1
    df = pd.concat([healthy, disease], ignore_index=True).sample(frac=1, random_state=44).reset_index(drop=True)
    return df


def generate_kidney_dataset(n=400):
    """Synthetic CKD dataset based on creatinine, BUN, eGFR, blood pressure."""
    np.random.seed(45)
    n_healthy = int(n * 0.75)
    n_disease = n - n_healthy

    healthy = pd.DataFrame({
        "age": np.random.randint(20, 65, n_healthy),
        "blood_pressure": np.random.normal(120, 12, n_healthy).clip(90, 160),
        "specific_gravity": np.random.choice([1.005, 1.010, 1.015, 1.020, 1.025], n_healthy),
        "albumin_urine": np.random.choice([0, 1], n_healthy, p=[0.85, 0.15]),
        "blood_glucose": np.random.normal(95, 15, n_healthy).clip(60, 140),
        "blood_urea": np.random.normal(30, 8, n_healthy).clip(10, 50),
        "serum_creatinine": np.random.normal(1.0, 0.2, n_healthy).clip(0.5, 1.5),
        "sodium": np.random.normal(140, 3, n_healthy).clip(130, 150),
        "potassium": np.random.normal(4.5, 0.4, n_healthy).clip(3.5, 5.5),
        "hemoglobin": np.random.normal(14, 1.5, n_healthy).clip(10, 17),
        "target": 0
    })
    disease = pd.DataFrame({
        "age": np.random.randint(40, 80, n_disease),
        "blood_pressure": np.random.normal(150, 20, n_disease).clip(110, 200),
        "specific_gravity": np.random.choice([1.005, 1.010, 1.015], n_disease),
        "albumin_urine": np.random.choice([0, 1, 2, 3], n_disease, p=[0.1, 0.3, 0.35, 0.25]),
        "blood_glucose": np.random.normal(140, 40, n_disease).clip(70, 300),
        "blood_urea": np.random.normal(80, 30, n_disease).clip(30, 200),
        "serum_creatinine": np.random.normal(4, 2, n_disease).clip(1.2, 12),
        "sodium": np.random.normal(135, 5, n_disease).clip(120, 145),
        "potassium": np.random.normal(5.2, 0.8, n_disease).clip(3.5, 7),
        "hemoglobin": np.random.normal(10, 2, n_disease).clip(5, 15),
        "target": 1
    })
    df = pd.concat([healthy, disease], ignore_index=True).sample(frac=1, random_state=45).reset_index(drop=True)
    return df


def generate_thyroid_dataset(n=400):
    """Synthetic thyroid disorder dataset based on TSH, T3, T4, TT4."""
    np.random.seed(46)
    n_normal = int(n * 0.7)
    n_disorder = n - n_normal

    normal = pd.DataFrame({
        "age": np.random.randint(18, 70, n_normal),
        "sex": np.random.choice([0, 1], n_normal),
        "tsh": np.random.normal(2.5, 0.8, n_normal).clip(0.4, 4.0),
        "t3": np.random.normal(1.8, 0.3, n_normal).clip(0.8, 2.8),
        "t4": np.random.normal(8, 1.5, n_normal).clip(4.5, 12),
        "tt4": np.random.normal(100, 15, n_normal).clip(60, 150),
        "fti": np.random.normal(110, 15, n_normal).clip(70, 160),
        "on_thyroxine": np.random.choice([0, 1], n_normal, p=[0.9, 0.1]),
        "target": 0
    })
    disorder = pd.DataFrame({
        "age": np.random.randint(25, 75, n_disorder),
        "sex": np.random.choice([0, 1], n_disorder, p=[0.35, 0.65]),
        "tsh": np.random.lognormal(2, 0.8, n_disorder).clip(0.01, 50),
        "t3": np.random.normal(1.2, 0.6, n_disorder).clip(0.3, 3.5),
        "t4": np.random.normal(5, 2.5, n_disorder).clip(1, 15),
        "tt4": np.random.normal(70, 25, n_disorder).clip(20, 180),
        "fti": np.random.normal(80, 25, n_disorder).clip(30, 180),
        "on_thyroxine": np.random.choice([0, 1], n_disorder, p=[0.5, 0.5]),
        "target": 1
    })
    df = pd.concat([normal, disorder], ignore_index=True).sample(frac=1, random_state=46).reset_index(drop=True)
    return df


# ══════════════════════════════════════════════════════════
# 2. TRAIN MODELS
# ══════════════════════════════════════════════════════════

def train_disease_model(name, df, target_col="target", model_type="both"):
    """Train RF and/or XGBoost on a dataset. Returns metrics."""
    print(f"\n{'='*60}")
    print(f"  Training: {name}")
    print(f"{'='*60}")

    X = df.drop(columns=[target_col])
    y = df[target_col]

    # Standardize
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    joblib.dump(scaler, os.path.join(MODEL_DIR, f"scaler_{name.lower().replace(' ', '_')}.pkl"))
    print(f"  ✓ Scaler saved")

    X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=0.2, random_state=42, stratify=y)

    results = {}

    if model_type in ["both", "rf"]:
        # Random Forest
        rf = RandomForestClassifier(
            n_estimators=200, max_depth=12, min_samples_split=5,
            min_samples_leaf=2, random_state=42, n_jobs=-1
        )
        rf.fit(X_train, y_train)
        rf_pred = rf.predict(X_test)
        rf_prob = rf.predict_proba(X_test)[:, 1]
        rf_acc = accuracy_score(y_test, rf_pred)
        rf_auc = roc_auc_score(y_test, rf_prob)

        joblib.dump(rf, os.path.join(MODEL_DIR, f"{name.lower().replace(' ', '_')}_rf.pkl"))
        print(f"  ✓ Random Forest — Accuracy: {rf_acc:.4f}, AUC: {rf_auc:.4f}")

        # Cross-validation
        cv_scores = cross_val_score(rf, X_scaled, y, cv=5, scoring="roc_auc")
        print(f"    5-fold CV AUC: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

        results["rf"] = {"accuracy": rf_acc, "auc": rf_auc, "cv_auc": cv_scores.mean()}

    if model_type in ["both", "xgb"]:
        # XGBoost
        xgb_model = xgb.XGBClassifier(
            n_estimators=200, max_depth=6, learning_rate=0.1,
            subsample=0.8, colsample_bytree=0.8,
            random_state=42, use_label_encoder=False, eval_metric="logloss"
        )
        xgb_model.fit(X_train, y_train)
        xgb_pred = xgb_model.predict(X_test)
        xgb_prob = xgb_model.predict_proba(X_test)[:, 1]
        xgb_acc = accuracy_score(y_test, xgb_pred)
        xgb_auc = roc_auc_score(y_test, xgb_prob)

        joblib.dump(xgb_model, os.path.join(MODEL_DIR, f"{name.lower().replace(' ', '_')}_xgb.pkl"))
        print(f"  ✓ XGBoost     — Accuracy: {xgb_acc:.4f}, AUC: {xgb_auc:.4f}")

        cv_scores = cross_val_score(xgb_model, X_scaled, y, cv=5, scoring="roc_auc")
        print(f"    5-fold CV AUC: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

        results["xgb"] = {"accuracy": xgb_acc, "auc": xgb_auc, "cv_auc": cv_scores.mean()}

    # Save feature names
    feature_names = list(X.columns)
    joblib.dump(feature_names, os.path.join(MODEL_DIR, f"{name.lower().replace(' ', '_')}_features.pkl"))

    # Save dataset for reference
    df.to_csv(os.path.join(DATA_DIR, f"{name.lower().replace(' ', '_')}_dataset.csv"), index=False)
    print(f"  ✓ Dataset saved ({len(df)} samples, {len(feature_names)} features)")

    return results


def train_lstm_temporal():
    """
    Train LSTM for temporal health monitoring.
    Predicts health deterioration from sequential vital sign readings.
    """
    print(f"\n{'='*60}")
    print(f"  Training: LSTM Temporal Model")
    print(f"{'='*60}")

    try:
        from tensorflow import keras
        from tensorflow.keras.models import Sequential
        from tensorflow.keras.layers import LSTM, Dense, Dropout
        from tensorflow.keras.callbacks import EarlyStopping

        # Generate synthetic temporal sequences
        np.random.seed(47)
        n_sequences = 500
        seq_length = 30  # 30 days of data
        n_features = 6   # HR, SpO2, HRV, steps, sleep, stress

        X_sequences = []
        y_labels = []

        for i in range(n_sequences):
            if i < n_sequences // 2:
                # Stable/healthy sequences
                seq = np.column_stack([
                    np.random.normal(72, 4, seq_length),     # HR
                    np.random.normal(97, 1, seq_length),     # SpO2
                    np.random.normal(45, 5, seq_length),     # HRV
                    np.random.normal(8000, 1500, seq_length),# Steps
                    np.random.normal(7.5, 0.5, seq_length),  # Sleep
                    np.random.normal(30, 8, seq_length),     # Stress
                ])
                y_labels.append(0)
            else:
                # Deteriorating sequences (trending worse over 30 days)
                days = np.arange(seq_length)
                seq = np.column_stack([
                    70 + days * 0.3 + np.random.normal(0, 3, seq_length),     # HR increasing
                    98 - days * 0.08 + np.random.normal(0, 0.5, seq_length),  # SpO2 dropping
                    48 - days * 0.4 + np.random.normal(0, 3, seq_length),     # HRV decreasing
                    9000 - days * 100 + np.random.normal(0, 500, seq_length), # Steps decreasing
                    7.5 - days * 0.04 + np.random.normal(0, 0.3, seq_length),# Sleep worsening
                    25 + days * 0.8 + np.random.normal(0, 5, seq_length),     # Stress increasing
                ])
                y_labels.append(1)
            X_sequences.append(seq)

        X = np.array(X_sequences)
        y = np.array(y_labels)

        # Normalize
        scaler = MinMaxScaler()
        X_reshaped = X.reshape(-1, n_features)
        X_reshaped = scaler.fit_transform(X_reshaped)
        X = X_reshaped.reshape(n_sequences, seq_length, n_features)
        joblib.dump(scaler, os.path.join(MODEL_DIR, "scaler_lstm_temporal.pkl"))

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        # Build LSTM
        model = Sequential([
            LSTM(64, input_shape=(seq_length, n_features), return_sequences=True),
            Dropout(0.3),
            LSTM(32),
            Dropout(0.3),
            Dense(16, activation="relu"),
            Dense(1, activation="sigmoid")
        ])
        model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])

        history = model.fit(
            X_train, y_train,
            epochs=50, batch_size=32,
            validation_split=0.2,
            callbacks=[EarlyStopping(patience=5, restore_best_weights=True)],
            verbose=0
        )

        loss, acc = model.evaluate(X_test, y_test, verbose=0)
        y_prob = model.predict(X_test, verbose=0).flatten()
        auc = roc_auc_score(y_test, y_prob)

        model.save(os.path.join(MODEL_DIR, "lstm_temporal.keras"))
        print(f"  ✓ LSTM — Accuracy: {acc:.4f}, AUC: {auc:.4f}")
        print(f"    Sequence shape: ({seq_length} days × {n_features} features)")

        return {"accuracy": acc, "auc": auc}

    except ImportError:
        print("  ⚠ TensorFlow not installed — skipping LSTM training.")
        print("    Install with: pip install tensorflow")
        print("    The system will use RF + XGBoost ensemble without LSTM.")
        return None


# ══════════════════════════════════════════════════════════
# 3. MAIN — RUN ALL TRAINING
# ══════════════════════════════════════════════════════════

def main():
    print("\n" + "═" * 60)
    print("  ProactiveHealth — AI Model Training Pipeline")
    print("  Paper: Integrated Biochemical & Clinical Determinant")
    print("         Analysis for Proactive Disease Risk Prediction")
    print("═" * 60)

    all_results = {}

    # 1. Diabetes (PIMA)
    diabetes_df = generate_pima_diabetes_dataset(n=768)
    all_results["diabetes"] = train_disease_model("diabetes", diabetes_df, model_type="both")

    # 2. Heart Disease (Cleveland)
    heart_df = generate_cleveland_heart_dataset(n=303)
    all_results["heart"] = train_disease_model("heart", heart_df, model_type="both")

    # 3. Liver Disease
    liver_df = generate_liver_dataset(n=500)
    all_results["liver"] = train_disease_model("liver", liver_df, model_type="rf")

    # 4. Kidney Disease
    kidney_df = generate_kidney_dataset(n=400)
    all_results["kidney"] = train_disease_model("kidney", kidney_df, model_type="rf")

    # 5. Thyroid Disorder
    thyroid_df = generate_thyroid_dataset(n=400)
    all_results["thyroid"] = train_disease_model("thyroid", thyroid_df, model_type="xgb")

    # 6. LSTM Temporal
    lstm_results = train_lstm_temporal()
    if lstm_results:
        all_results["lstm_temporal"] = lstm_results

    # Summary
    print("\n" + "═" * 60)
    print("  ✅ TRAINING COMPLETE — Summary")
    print("═" * 60)
    for disease, metrics in all_results.items():
        if isinstance(metrics, dict) and "accuracy" in metrics:
            print(f"  {disease:20s} → Acc: {metrics['accuracy']:.3f}  AUC: {metrics['auc']:.3f}")
        else:
            for model_name, m in metrics.items():
                print(f"  {disease:15s} ({model_name:3s}) → Acc: {m['accuracy']:.3f}  AUC: {m['auc']:.3f}")

    print(f"\n  Models saved to: {MODEL_DIR}")
    print(f"  Datasets saved to: {DATA_DIR}")
    print("═" * 60 + "\n")


if __name__ == "__main__":
    main()
