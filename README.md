# ResearchMind — Multi-Agent AI Research Platform

ResearchMind is an advanced AI research assistant platform designed to automate literature reviews, analyze research papers, query documents via cited RAG (Retrieval-Augmented Generation), and generate comprehensive evaluation reports.

---

## 🛠️ Technology Stack

ResearchMind is built using a modern 3-service microservices architecture:

### 1. AI Service (Python FastAPI)
* **API Framework**: FastAPI (running on port `8000`)
* **Vector Database**: ChromaDB (local, persistent storage)
* **LLM Orchestration**: CrewAI (8 sequential, decoupled analytical agents)
* **Embeddings Model**: `sentence-transformers/all-MiniLM-L6-v2` (run locally)
* **PDF Parsing**: PyMuPDF (`fitz`) with Unicode Private Use Area (PUA) stripping to support academic paper formatting.

### 2. Backend Service (Node.js + Express)
* **Runtime**: Node.js & Express (running on port `5000`)
* **Database**: MySQL (using promise-based `mysql2` client pool)
* **Authentication**: JSON Web Tokens (JWT) & `bcryptjs` encryption
* **Document Handling**: Multer (memory buffers for direct streaming ingestion)
* **PDF Generation**: `pdfkit` (generates custom-styled multi-page analytical summaries for downloads)

### 3. Frontend Client (React.js)
* **Build Tool**: Vite & React 18 (running on port `5173`)
* **Styling**: Semantic UI React (with custom dark mode variables, glassmorphic panels, and glowing gradient effects)
* **Charts**: Recharts (interactive Radar and Pie charts)
* **HTTP Client**: Axios (configured with request and response interceptors to automatically attach JWT headers)

---

## ⚙️ Microservices Architecture Overview

```mermaid
graph LR
    subgraph Frontend [React Client]
        UI[pages/Library & Dashboard]
    end
    subgraph Backend [Express API Gateway]
        EX[Node API Server]
        DB[(MySQL Metadata)]
    end
    subgraph AIService [Python AI Service]
        FA[FastAPI Engine]
        CR[CrewAI Agents]
        ST[(ChromaDB Vector Store)]
    end
    
    UI <-->|HTTP / JWT| EX
    EX <-->|Internal HTTP| FA
    EX <-->|SQL Queries| DB
    FA <-->|Embedding Retrieval| ST
    FA <-->|Orchestrates| CR
```

---

## 🚀 Running the Platform

To run the application locally, start the three services in separate terminals:

### 1. Start the AI service (Python/FastAPI)
```bash
cd ai-service
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Start the Express API server (Node.js)
```bash
cd backend
npm install
node src/server.js
```

### 3. Start the React Frontend (Vite)
```bash
cd frontend
npm install
npm run dev
```

Once running, navigate to **`http://localhost:5173`** to access the dashboard!
