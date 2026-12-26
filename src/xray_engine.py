# src/xray_engine.py

import cv2
import json
import base64
import tempfile
import requests
import numpy as np
from pathlib import Path
from ultralytics import YOLO
from sentence_transformers import SentenceTransformer
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
import os

BASE_DIR   = Path(__file__).parent.parent
MODEL_PATH = BASE_DIR / "research" / "models" / "wrist_xray_best.pt"
CLASS_PATH = BASE_DIR / "research" / "models" / "class_names.json"

IMG_SIZE = 640
CONF     = 0.25
IOU      = 0.45

with open(CLASS_PATH) as f:
    CLASS_NAMES = {int(k): v for k, v in json.load(f).items()}

COLOR_MAP = {
    "boneanomaly"       : (230, 126,  34),
    "bonelesion"        : (155,  89, 182),
    "foreignbody"       : (  0, 200, 200),
    "fracture"          : (231,  76,  60),
    "metal"             : (149, 165, 166),
    "periostealreaction": ( 52, 152, 219),
    "pronatorsign"      : (241, 196,  15),
    "softtissue"        : ( 46, 204, 113),
    "text"              : (189, 195, 199),
}

_yolo_model = None
_embedder   = None
_llm        = None
_chain      = None


def _load_models():
    global _yolo_model, _embedder, _llm, _chain

    if _yolo_model is None:
        _yolo_model = YOLO(str(MODEL_PATH))

    if _embedder is None:
        _embedder = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2")

    if _llm is None:
        _llm = ChatGroq(
            groq_api_key = os.environ["GROQ_API_KEY"],
            model_name   = "llama-3.3-70b-versatile",
            temperature  = 0.2,
            max_tokens   = 1500
        )
        prompt = ChatPromptTemplate.from_messages([
            ("system",
             "You are an expert medical AI assistant "
             "specializing in orthopedic radiology analyzing a wrist X-ray. "
             "Use the retrieved context to generate a structured clinical report. "
             "Always recommend professional consultation. "
             "Context: {context}"),
            ("human",
             "X-ray finding: {question}\n\n"
             "Generate report with EXACTLY these sections:\n\n"
             "## Detected Injury Type\n"
             "[injury name and clinical description]\n\n"
             "## Affected Bone / Region\n"
             "[specific bone, anatomical location]\n\n"
             "## Severity Assessment\n"
             "[mild / moderate / severe with justification]\n\n"
             "## Recommended Medication\n"
             "[analgesics, anti-inflammatories with dosage notes]\n\n"
             "## Next Steps & Referral Advice\n"
             "[imaging, specialist referral, immobilization, follow-up]\n\n"
             "## Important Notice\n"
             "This report is AI-generated and must be reviewed "
             "by a licensed physician.")
        ])
        _chain = prompt | _llm | StrOutputParser()


def _query_pinecone(query_text, top_k=6):
    api_key    = os.environ["PINECONE_API_KEY"]
    index_name = os.environ.get("PINECONE_INDEX", "medical-chatbot")
    headers    = {
        "Api-Key"      : api_key,
        "Content-Type" : "application/json"
    }
    resp   = requests.get(
        "https://api.pinecone.io/indexes/" + index_name,
        headers=headers
    )
    host   = "https://" + resp.json()["host"]
    vector = _embedder.encode(query_text).tolist()
    resp   = requests.post(
        host + "/query",
        headers=headers,
        json={
            "vector"         : vector,
            "topK"           : top_k,
            "includeMetadata": True
        }
    )
    matches = resp.json().get("matches", [])
    docs    = []
    for m in matches:
        meta = m.get("metadata", {})
        text = meta.get("text", meta.get("content", str(meta)))
        docs.append(text)
    return "\n\n".join(docs)


def predict_xray(image_bytes: bytes) -> dict:
    _load_models()

    with tempfile.NamedTemporaryFile(
            suffix=".png", delete=False) as tmp:
        tmp.write(image_bytes)
        tmp_path = tmp.name

    preds   = _yolo_model.predict(
        tmp_path, conf=CONF, iou=IOU,
        imgsz=IMG_SIZE, verbose=False)[0]

    img_cv  = cv2.cvtColor(
        cv2.imread(tmp_path), cv2.COLOR_BGR2RGB)
    overlay = img_cv.copy()
    found   = []

    for box in preds.boxes:
        cls_id   = int(box.cls[0])
        conf_s   = float(box.conf[0])
        cls_name = CLASS_NAMES.get(cls_id, "unknown")
        if cls_name == "text":
            continue
        found.append({
            "class"     : cls_name,
            "confidence": round(conf_s, 3)
        })
        x1, y1, x2, y2 = map(int, box.xyxy[0])
        color = COLOR_MAP.get(cls_name, (255, 255, 255))
        cv2.rectangle(overlay, (x1, y1), (x2, y2), color, -1)
        img_cv  = cv2.addWeighted(overlay, 0.18, img_cv, 0.82, 0)
        overlay = img_cv.copy()
        cv2.rectangle(img_cv, (x1, y1), (x2, y2), color, 2)
        lbl = cls_name + " " + str(round(conf_s * 100)) + "%"
        (tw, th), _ = cv2.getTextSize(
            lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 1)
        cv2.rectangle(img_cv,
            (x1, max(y1 - th - 10, 0)),
            (x1 + tw + 8, y1), color, -1)
        cv2.putText(img_cv, lbl,
            (x1 + 4, max(y1 - 5, th)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55, (255, 255, 255), 1, cv2.LINE_AA)

    if found:
        classes_str = ", ".join([d["class"] for d in found])
        confs_str   = ", ".join(
            [str(round(d["confidence"] * 100)) + "%" for d in found])
        query = (
            "Wrist X-ray shows: " + classes_str + ". "
            "Confidence: " + confs_str + ". "
            "Provide complete diagnosis and treatment."
        )
    else:
        query = (
            "Wrist X-ray shows no detected pathology. "
            "Discuss normal anatomy and further imaging advice."
        )

    context = _query_pinecone(query)
    report  = _chain.invoke({
        "context" : context,
        "question": query
    })

    _, buf  = cv2.imencode(
        ".png", cv2.cvtColor(img_cv, cv2.COLOR_RGB2BGR))
    img_b64 = base64.b64encode(buf).decode()

    os.unlink(tmp_path)

    return {
        "annotated_image_b64": img_b64,
        "detections"         : found,
        "report"             : report
    }