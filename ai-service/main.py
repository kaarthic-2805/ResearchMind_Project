import sys
sys.stdout.reconfigure(encoding='utf-8', errors='ignore')
sys.stderr.reconfigure(encoding='utf-8', errors='ignore')

import os
import uuid
import shutil
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Dict, Any
from dotenv import load_dotenv

# Load env variables
load_dotenv()

from utils.pdf_parser import parse_pdf
from rag.chroma_client import ChromaDBClient
from agents.crew import run_analysis_crew
from langchain_groq import ChatGroq

app = FastAPI(title="ResearchMind AI Service")

# Initialize Chroma client
chroma_client = ChromaDBClient()

class QueryRequest(BaseModel):
    paper_id: str
    question: str

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/ingest")
async def ingest_paper(file: UploadFile = File(...)):
    """
    Ingests a PDF file, parses text and section headers, and stores chunks in ChromaDB.
    Returns the generated paper_id and metadata.
    """
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    
    paper_id = str(uuid.uuid4())
    temp_dir = os.path.join(os.path.dirname(__file__), "temp")
    os.makedirs(temp_dir, exist_ok=True)
    
    temp_file_path = os.path.join(temp_dir, f"{paper_id}.pdf")
    
    try:
        # Save file locally
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Parse PDF
        parsed_data = parse_pdf(temp_file_path)
        
        # Save to Chroma
        num_chunks = chroma_client.add_paper(
            paper_id=paper_id,
            filename=file.filename,
            parsed_data=parsed_data
        )
        
        return {
            "paper_id": paper_id,
            "filename": file.filename,
            "page_count": len(parsed_data["pages"]),
            "chunk_count": num_chunks,
            "sections": parsed_data["sections"]
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"PDF ingestion failed: {str(e)}")
        
    finally:
        # Clean up temp file
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)

@app.post("/analyze/{paper_id}")
def analyze_paper(paper_id: str):
    """
    Runs the multi-agent CrewAI pipeline on the ingested paper.
    Returns the structured JSON analysis report.
    """
    # Verify paper has chunks in ChromaDB
    # (By querying 1 result, we can check if it exists)
    results = chroma_client.query_paper(paper_id=paper_id, query_text="*", n_results=1)
    if not results:
        raise HTTPException(status_code=404, detail="Paper not found in database. Ingest the paper first.")
        
    try:
        report = run_analysis_crew(paper_id)
        return report
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"CrewAI analysis failed: {str(e)}")

@app.post("/query")
async def query_paper_rag(req: QueryRequest):
    """
    RAG Chat endpoint: queries both current paper and other relevant papers,
    and returns a cited answer using Groq LLM.
    """
    paper_id = req.paper_id
    question = req.question
    
    # 1. Query current paper
    curr_results = chroma_client.query_paper(paper_id=paper_id, query_text=question, n_results=2)
    # 2. Query other papers (cross validation context)
    other_results = chroma_client.query_cross_validation(exclude_paper_id=paper_id, query_text=question, n_results=1)
    
    if not curr_results and not other_results:
        return {
            "answer": "No relevant context found in the database for this paper.",
            "sources": []
        }
        
    # Build context and source lists
    context_chunks = []
    sources = []
    
    for r in curr_results:
        meta = r["metadata"]
        context_chunks.append(
            f"Source: {meta['filename']} (Current), Page {meta['page_number']}, Section {meta['section']}:\n{r['document']}"
        )
        sources.append({
            "filename": meta["filename"],
            "page_number": meta["page_number"],
            "section": meta["section"],
            "text_snippet": r["document"][:200] + "..."
        })
        
    for r in other_results:
        meta = r["metadata"]
        context_chunks.append(
            f"Source: {meta['filename']} (Related), Page {meta['page_number']}, Section {meta['section']}:\n{r['document']}"
        )
        sources.append({
            "filename": meta["filename"],
            "page_number": meta["page_number"],
            "section": meta["section"],
            "text_snippet": r["document"][:200] + "..."
        })
        
    context_text = "\n\n".join(context_chunks)
    
    # 3. Call LLM
    try:
        llm = ChatGroq(
            api_key=os.getenv("GROQ_API_KEY"),
            model_name=os.getenv("GROQ_MODEL_NAME", "llama-3.3-70b-versatile")
        )
        
        system_prompt = (
            "You are an elite research assistant. Answer the user's question using the provided context chunks.\n"
            "CRITICAL DIRECTIVES:\n"
            "- Format your response in a highly structured manner (use markdown headings, sub-headings, bullet points, or bold highlights).\n"
            "- Be direct, analytical, and extremely concise. Avoid any pleasantries, introductions, transitions, or meta-commentary (do NOT start with 'Based on the context...' or 'Here is the answer...').\n"
            "- Cite your sources (filename, page number, section) inside the response when referencing facts.\n"
            "- If the context doesn't contain the answer, state that directly in one sentence without guessing.\n\n"
            f"Context:\n{context_text}\n"
        )
        
        # CrewAI / LangChain invocation
        messages = [
            ("system", system_prompt),
            ("user", question)
        ]
        
        response = llm.invoke(messages)
        answer = response.content
        
        return {
            "answer": answer,
            "sources": sources
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"RAG query failed: {str(e)}")

@app.delete("/papers/{paper_id}")
def delete_paper(paper_id: str):
    """Deletes all vector chunks of a paper from ChromaDB."""
    try:
        chroma_client.delete_paper(paper_id)
        return {"status": "success", "message": f"Deleted paper {paper_id} from vector store."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
