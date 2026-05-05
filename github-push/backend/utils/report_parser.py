"""
Medical Report Parser — ProactiveHealth
=========================================
NLP-based extraction of biomarkers from uploaded medical reports.
Supports: PDF, DOCX, TXT, CSV, XLSX, and image-based reports.

Data Acquisition Layer as described in the paper:
  "NLP and OCR extract structured data from laboratory reports"
"""

import re
import os
import csv
import json
from io import StringIO

# ─── Biomarker patterns ───────────────────────────────────
# Maps common biomarker names to standardized keys
BIOMARKER_PATTERNS = {
    # Diabetes markers
    "glucose|fasting glucose|fbs|blood sugar": "fasting_glucose",
    "hba1c|glycated hemoglobin|a1c": "hba1c",
    "insulin|fasting insulin": "insulin",

    # Lipid panel
    "total cholesterol|cholesterol": "total_cholesterol",
    "hdl|hdl cholesterol|hdl-c": "hdl",
    "ldl|ldl cholesterol|ldl-c": "ldl",
    "triglycerides|trig": "triglycerides",

    # Complete blood count
    "hemoglobin|hb|hgb": "hemoglobin",
    "wbc|white blood cell|leucocyte": "wbc",
    "platelet|plt": "platelets",
    "rbc|red blood cell|erythrocyte": "rbc",

    # Liver function
    "alt|sgpt|alanine aminotransferase": "alt",
    "ast|sgot|aspartate aminotransferase": "ast",
    "alp|alkaline phosphatase": "alk_phosphatase",
    "bilirubin|total bilirubin": "total_bilirubin",
    "direct bilirubin": "direct_bilirubin",
    "albumin": "albumin",
    "total protein": "total_proteins",

    # Kidney function
    "creatinine|serum creatinine": "serum_creatinine",
    "bun|blood urea nitrogen|urea": "blood_urea",
    "egfr|glomerular filtration": "egfr",
    "sodium|na\\+": "sodium",
    "potassium|k\\+": "potassium",

    # Thyroid
    "tsh|thyroid stimulating": "tsh",
    "t3|triiodothyronine": "t3",
    "t4|thyroxine|free t4": "t4",

    # Vitamins
    "vitamin d|vit d|25-oh": "vitamin_d",
    "b12|cobalamin|vitamin b12": "b12",
    "iron|serum iron": "iron",
    "ferritin": "ferritin",

    # Vital signs
    "blood pressure|bp": "blood_pressure",
    "heart rate|pulse|hr": "heart_rate",
    "spo2|oxygen saturation|o2 sat": "spo2",
    "bmi|body mass index": "bmi",
    "weight": "weight",
    "height": "height",
    "age": "age",
    "sex|gender": "sex",
}

# Value extraction regex: number with optional decimal
VALUE_REGEX = r"(\d+\.?\d*)"


def extract_text_from_pdf(filepath):
    """Extract text from PDF using PyPDF2."""
    try:
        from PyPDF2 import PdfReader
        reader = PdfReader(filepath)
        text = ""
        for page in reader.pages:
            text += page.extract_text() + "\n"
        return text
    except ImportError:
        return ""
    except Exception as e:
        print(f"PDF extraction error: {e}")
        return ""


def extract_text_from_docx(filepath):
    """Extract text from DOCX using python-docx."""
    try:
        from docx import Document
        doc = Document(filepath)
        return "\n".join([para.text for para in doc.paragraphs])
    except ImportError:
        return ""
    except Exception as e:
        print(f"DOCX extraction error: {e}")
        return ""


def extract_text_from_txt(filepath):
    """Read plain text file."""
    try:
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()
    except Exception as e:
        print(f"TXT read error: {e}")
        return ""


def extract_from_csv(filepath):
    """Parse CSV/Excel into structured biomarker data."""
    try:
        import pandas as pd
        if filepath.endswith((".xlsx", ".xls")):
            df = pd.read_excel(filepath)
        else:
            df = pd.read_csv(filepath)

        # Try to identify biomarker columns
        biomarkers = {}
        for col in df.columns:
            col_lower = col.lower().strip()
            for pattern, key in BIOMARKER_PATTERNS.items():
                if re.search(pattern, col_lower):
                    # Take the first/latest value
                    vals = df[col].dropna()
                    if len(vals) > 0:
                        try:
                            biomarkers[key] = float(vals.iloc[-1])
                        except (ValueError, TypeError):
                            pass
                    break
        return biomarkers
    except Exception as e:
        print(f"CSV/Excel parse error: {e}")
        return {}


def parse_text_for_biomarkers(text):
    """
    NLP extraction: scan text for biomarker names and their values.
    Uses regex pattern matching on the raw report text.
    """
    biomarkers = {}
    text_lower = text.lower()
    lines = text_lower.split("\n")

    for line in lines:
        for pattern, key in BIOMARKER_PATTERNS.items():
            if re.search(pattern, line):
                # Find numeric value on the same line
                numbers = re.findall(VALUE_REGEX, line)
                if numbers:
                    # Take the first reasonable numeric value
                    for num_str in numbers:
                        val = float(num_str)
                        # Basic sanity check — skip values that are clearly wrong
                        if 0 < val < 10000:
                            biomarkers[key] = val
                            break
                break

    return biomarkers


def parse_medical_report(filepath):
    """
    Main entry point: parse any supported medical report file.

    Args:
        filepath: Path to the uploaded file

    Returns:
        dict with:
            - biomarkers: dict of extracted biomarker values
            - raw_text: extracted text (if applicable)
            - format: file format detected
            - extraction_method: "nlp" | "structured" | "ocr"
    """
    ext = os.path.splitext(filepath)[1].lower()
    result = {
        "biomarkers": {},
        "raw_text": "",
        "format": ext,
        "extraction_method": "nlp"
    }

    if ext == ".pdf":
        result["raw_text"] = extract_text_from_pdf(filepath)
        result["biomarkers"] = parse_text_for_biomarkers(result["raw_text"])

    elif ext in [".docx", ".doc"]:
        result["raw_text"] = extract_text_from_docx(filepath)
        result["biomarkers"] = parse_text_for_biomarkers(result["raw_text"])

    elif ext in [".csv", ".xlsx", ".xls"]:
        result["biomarkers"] = extract_from_csv(filepath)
        result["extraction_method"] = "structured"

    elif ext in [".txt", ".rtf"]:
        result["raw_text"] = extract_text_from_txt(filepath)
        result["biomarkers"] = parse_text_for_biomarkers(result["raw_text"])

    elif ext in [".jpg", ".jpeg", ".png", ".bmp", ".tiff"]:
        # For images, we'd use OCR (Tesseract) in production
        result["extraction_method"] = "ocr"
        result["raw_text"] = "[OCR: Install pytesseract for image-based report extraction]"

    elif ext in [".hl7", ".dicom"]:
        result["extraction_method"] = "structured"
        result["raw_text"] = extract_text_from_txt(filepath)
        result["biomarkers"] = parse_text_for_biomarkers(result["raw_text"])

    return result


def parse_json_biomarkers(json_data):
    """Parse biomarker data submitted as JSON from the frontend."""
    biomarkers = {}
    if isinstance(json_data, dict):
        for key, val in json_data.items():
            key_lower = key.lower().strip().replace(" ", "_")
            # Direct key match
            if key_lower in [v for v in BIOMARKER_PATTERNS.values()]:
                try:
                    biomarkers[key_lower] = float(val)
                except (ValueError, TypeError):
                    pass
            else:
                # Pattern match
                for pattern, std_key in BIOMARKER_PATTERNS.items():
                    if re.search(pattern, key_lower):
                        try:
                            biomarkers[std_key] = float(val)
                        except (ValueError, TypeError):
                            pass
                        break
    return biomarkers
