from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, UploadFile, File
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from src.ddi_engine import predict_interaction
from src.voice_interface import listen_to_user, speak_answer
from src.helper import rag_chain
from src.xray_engine import predict_xray


app = FastAPI()

origins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ───────────────────────────────────────
# REQUEST MODELS
# ───────────────────────────────────────

class ChatRequest(BaseModel):
    message: str


# ───────────────────────────────────────
# HELPER
# ───────────────────────────────────────

def ask_rag(question: str):
    response = rag_chain.invoke({"input": question})
    return response["answer"]


# ───────────────────────────────────────
# TAB 1 : TEXT CHATBOT (RAG)
# ───────────────────────────────────────

@app.post("/chat")
def text_chat(request: ChatRequest):
    query  = request.message
    answer = ask_rag(query)
    return {
        "user_query": query,
        "answer"    : answer
    }


# ───────────────────────────────────────
# TAB 2 : VOICE CHATBOT
# ───────────────────────────────────────

@app.get("/voice-chat")
def voice_chat():
    query = listen_to_user()
    if query is None:
        return {"error": "Could not understand voice"}
    answer = ask_rag(query)
    speak_answer(answer)
    return {
        "user_query": query,
        "answer"    : answer
    }


# ───────────────────────────────────────
# TAB 3 : DDI CHECKER
# ───────────────────────────────────────

@app.get("/check-interaction")
def check_interaction(drug1: str, drug2: str):
    result     = predict_interaction(drug1, drug2)
    risk       = result.get("risk", "unknown")
    slide_color = "green" if risk == "safe" else "red"
    return {
        "drug1"      : drug1,
        "drug2"      : drug2,
        "risk"       : risk,
        "slide_color": slide_color
    }


# ───────────────────────────────────────
# TAB 4 : X-RAY DIAGNOSIS
# ───────────────────────────────────────

@app.post("/xray-diagnose")
async def xray_diagnose(file: UploadFile = File(...)):
    """
    POST /xray-diagnose
    Body    : multipart/form-data → file (image/png or image/jpg)
    Returns :
        status               : success / error
        annotated_image_b64  : base64 PNG with bounding boxes
        detections           : list of {class, confidence}
        report               : structured medical text report
    """
    try:
        image_bytes = await file.read()
        result      = predict_xray(image_bytes)
        return JSONResponse({
            "status"              : "success",
            "annotated_image_b64" : result["annotated_image_b64"],
            "detections"          : result["detections"],
            "report"              : result["report"],
        })
    except Exception as e:
        return JSONResponse(
            status_code = 500,
            content     = {
                "status" : "error",
                "message": str(e)
            }
        )