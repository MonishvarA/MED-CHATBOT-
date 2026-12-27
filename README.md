# AI-Based Wrist Fracture Detection and Clinical Assistance System

A healthcare assistant that combines three AI modules in one web application:

1. **Wrist X-ray detection** using YOLOv8, with bounding boxes and confidence scores.
2. **Medical chatbot** using Retrieval-Augmented Generation (RAG), with text and voice input.
3. **Drug interaction checker** using a graph-based model (VGAE) and a neural network (MLP).

This project was built for academic and research purposes. It is **not** a medical device and does not give medical advice.

## Screenshots

| X-ray detection and report | Medical chatbot |
|---|---|
| ![X-ray detection](docs/xray-detection.jpg) | ![Chatbot answer](docs/chatbot-diabetes.jpg) |

| Drug interaction: danger | Drug interaction: safe |
|---|---|
| ![Danger result](docs/drug-danger.jpg) | ![Safe result](docs/drug-safe.jpg) |

## How it works

**X-ray detection.** The user uploads a wrist X-ray. A YOLOv8m model (trained on the GRAZPEDWRI-DX dataset, 9 classes) finds abnormal regions and returns an annotated image, a class label and a confidence score for each detection, plus a structured text report.

**Chatbot (RAG).** The question is converted into an embedding (`all-MiniLM-L6-v2`). Pinecone returns the closest passages from a medical book and the SIDER 4.1 side-effects data. These passages go to an LLM on Groq, which writes the answer from that context. Voice input is also supported.

**Drug interactions.** The TWOSIDES dataset is used to build a drug graph. A Variational Graph Autoencoder (VGAE) learns a representation of each drug, and a dual-input MLP predicts whether two drugs interact. The interface shows the result in green (safe) or red (danger).

## Results

| Drug interaction model | Score |
|---|---|
| Accuracy | 87.51% |
| Precision | 90.26% |
| Recall | 86.89% |
| F1-score | 88.54% |

The score shows how the model performed on its evaluation data. It does not mean a drug pair is clinically safe.

## Tech stack

- **AI and ML:** Python, PyTorch, YOLOv8 (Ultralytics), OpenCV, VGAE, MLP, Sentence Transformers
- **LLM and retrieval:** Groq, Pinecone
- **Backend:** FastAPI
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui

## Project structure

```
app.py              FastAPI app and API endpoints
src/                X-ray, chatbot, voice and drug interaction code
frontend -main/     React web interface
research/           Model training notebooks
data/               Datasets (not included, see below)
models/             Trained weights (not included, see below)
```

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/chat` | Ask the medical chatbot a text question |
| GET | `/voice-chat` | Ask a question by voice (uses the microphone of the machine running the backend) |
| GET | `/check-interaction?drug1=...&drug2=...` | Check the interaction between two drugs |
| POST | `/xray-diagnose` | Upload a wrist X-ray and get detections and a report |

## Setup

### 1. Clone and install the backend

```bash
git clone https://github.com/MonishvarA/MED-CHATBOT-.git
cd MED-CHATBOT-
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
```

### 2. Add your API keys

Copy `.env.example` to `.env` and fill in your own keys. Never commit this file.

```
GROQ_API_KEY=your_groq_key_here
PINECONE_API_KEY=your_pinecone_key_here
```

### 3. Add the data and models

The datasets and trained weights are too large for GitHub, so they are not in this repo. Download them and place them in `data/` and `models/`.

| Data | Used for | Source |
|---|---|---|
| GRAZPEDWRI-DX | Training the X-ray detector | Public wrist X-ray dataset (search "GRAZPEDWRI-DX") |
| TWOSIDES | Drug interaction training | https://nsides.io/ |
| SIDER 4.1 | Side-effect knowledge for the chatbot | http://sideeffects.embl.de/ |
| RxNorm | Mapping drug names | https://www.nlm.nih.gov/research/umls/rxnorm/ (check the licence terms) |
| Medical reference book (PDF) | Chatbot knowledge base | Place your PDF at `data/Medical_book.pdf` |

Build the Pinecone index from these documents before running the chatbot. The notebooks in `research/` show the training steps.

### 4. Run the backend

```bash
uvicorn app:app --reload
```

The API runs at http://127.0.0.1:8000, and the interactive docs are at http://127.0.0.1:8000/docs.

### 5. Run the frontend

```bash
cd "frontend -main"
npm install
npm run dev
```

Open the address that Vite prints, usually http://localhost:5173.

## Limitations

- The X-ray model only detects the abnormality classes in its training dataset, and image quality affects its predictions.
- The chatbot can give wrong or incomplete answers, because language models make mistakes.
- The drug interaction model depends on its training data. Missing drugs, spelling variations and unknown pairs can give wrong results.
- The project needs clinical evaluation before any real-world medical use.

## Disclaimer

This project is for learning, research and demonstration only. It does not replace professional diagnosis, clinical judgement or a doctor's prescription. A qualified healthcare professional must check every finding.

## Publication

Co-authored paper: *Real Time Wrist Fracture Detection and Clinical Assistance Using Deep Learning, Retrieval Augmented AI and Drug Interaction Analysis*, IEEE ICSCAN 2026. https://ieeexplore.ieee.org/document/11588448

## Author

**Monishvar A**, B.Tech Computer Science and Engineering, Manakula Vinayagar Institute of Technology.
[LinkedIn](https://www.linkedin.com/in/monishvar/) | [GitHub](https://github.com/MonishvarA)

Licensed under the Apache License 2.0. See `LICENSE`.
