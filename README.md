# ResearchMind — Multi-Agent AI Research Platform

An advanced AI research assistant platform to upload papers, run CrewAI multi-agent validation, query papers via RAG, view qualitative findings on an interactive dashboard, and download PDF reports.

## Services Architecture

1. **`ai-service/`** (FastAPI @ `http://localhost:8000`):
   - PDF parsing (PyMuPDF) & clean text extraction.
   - Local persistent ChromaDB vector store using `sentence-transformers/all-MiniLM-L6-v2`.
   - 8-stage CrewAI analysis pipeline using Groq Llama 3.3.
   - cited RAG QA search.

2. **`backend/`** (Express + MySQL @ `http://localhost:5000`):
   - User JWT authentication & security.
   - Paper metadata, processing states, analysis reports, and RAG chat histories in MySQL.
   - Dynamic PDF generation via `pdfkit`.

3. **`frontend/`** (React + Vite @ `http://localhost:5173`):
   - Modern dark mode styling override on Semantic UI components.
   - Score Cards, Quality Radar Charts, SVG Citation Network, and Topic Pie Chart.
   - Expandable forensic evidence blocks & inline PDF Chat.

## Credentials

- **MySQL Database**:
  - Host: `localhost`
  - Database: `researchmind`
  - User: `root`
  - Password: `Kaarthic_2805`

- **AI Service Model**:
  - Groq Model: `llama-3.3-70b-versatile` (via OpenAI compatible client wrapper)

## Starting the Platform

All services are configured and currently running in the background of the environment.

1. **AI Service**:
   ```bash
   cd ai-service
   .\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
   ```

2. **Backend**:
   ```bash
   cd backend
   node src/server.js
   ```

3. **Frontend**:
   ```bash
   cd frontend
   npm run dev
   ```
