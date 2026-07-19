# ResearchMind — Project Spec (v2)

## Overview
AI research assistant: upload papers, run CrewAI multi-agent analysis 
(extraction, cross-paper validation, semantic similarity, citation review, 
research quality, improvement suggestions, evidence validation, report 
generation), store vectors in ChromaDB, view results on an interactive 
dashboard, chat with papers via RAG, and download PDF reports.

## Architecture (3 services)
1. ai-service/  — Python (FastAPI) microservice: PDF parsing, embeddings, 
   ChromaDB, CrewAI pipeline, RAG. Exposes internal REST endpoints only 
   (not public-facing).
2. backend/     — Node.js + Express + MySQL: users, auth (JWT), paper 
   metadata, analysis results, chat history. Calls ai-service internally 
   over HTTP.
3. frontend/    — React.js + Semantic UI React + Recharts: auth pages, 
   upload, paper library, dashboard, chat, PDF report download.

## Tech stack
- ai-service: Python 3.11, FastAPI, CrewAI, LangChain, ChromaDB (local 
  persistent), sentence-transformers/all-MiniLM-L6-v2, PyMuPDF, Groq API 
  (Llama 3.3 70B) as the LLM.
- backend: Node.js, Express, MySQL (mysql2), JWT, bcrypt.js, Multer.
- frontend: React.js, React Router DOM, Axios, Recharts, Semantic UI React.

## Folder structure
researchmind/
  ai-service/
    main.py                # FastAPI app
    agents/
      extraction_agent.py
      cross_validation_agent.py
      similarity_agent.py
      citation_agent.py
      quality_agent.py
      improvement_agent.py
      evidence_agent.py
      report_agent.py
      crew.py              # wires all agents into one Crew
    rag/
      chroma_client.py
      retriever.py
    utils/
      pdf_parser.py
    requirements.txt
    .env.example            # GROQ_API_KEY
  backend/
    src/
      routes/ (auth.js, papers.js, analysis.js, chat.js)
      controllers/
      models/ (User.js, Paper.js, AnalysisResult.js, ChatHistory.js)
      middleware/ (auth.js)
      config/ (db.js)
      services/aiServiceClient.js   # HTTP client to ai-service
      server.js
    package.json
    .env.example             # DB creds, JWT_SECRET, AI_SERVICE_URL
  frontend/
    src/
      pages/ (Login, Register, Library, Dashboard, PaperDetail, Chat)
      components/ (UploadDropzone, ScoreCard, SimilarityHeatmap, 
                    CitationNetwork, EvidencePanel, ChatBox)
      services/api.js
    package.json
  README.md

## MySQL schema (core tables)
- users(id, name, email, password_hash, created_at)
- papers(id, user_id, filename, title, authors, upload_date, status)
- analysis_results(id, paper_id, overall_score, novelty_score, 
  similarity_score, citation_score, quality_score, report_json, created_at)
- chat_history(id, paper_id, user_id, question, answer, sources_json, created_at)

## Build order
1. ai-service: PDF ingestion + ChromaDB storage
2. ai-service: CrewAI pipeline (all 8 stages as Tasks in one Crew)
3. ai-service: FastAPI endpoints (/ingest, /analyze, /query)
4. backend: MySQL schema + models + aiServiceClient
5. backend: JWT auth (register/login) — standard boilerplate
6. backend: papers + analysis + chat routes wired to ai-service
7. frontend: auth pages + upload + library (basic, no styling polish)
8. frontend: dashboard with Recharts (score cards, similarity heatmap, 
   citation network, topic distribution) + evidence expand panels
9. PDF report generation/download (backend, using a PDF library)
