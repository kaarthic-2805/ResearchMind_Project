import os
import chromadb
from chromadb.utils import embedding_functions
from langchain_text_splitters import RecursiveCharacterTextSplitter
from dotenv import load_dotenv
from typing import Dict, Any, List

# Load environment variables
load_dotenv()

CHROMA_DB_PATH = os.getenv("CHROMA_DB_PATH", os.path.join(os.path.dirname(__file__), "..", "data", "chroma_db"))

class ChromaDBClient:
    def __init__(self, db_path: str = CHROMA_DB_PATH):
        # Ensure directory exists
        os.makedirs(db_path, exist_ok=True)
        
        # Initialize chroma client
        self.client = chromadb.PersistentClient(path=db_path)
        
        # Use sentence-transformers embedding function
        self.embedding_function = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name="all-MiniLM-L6-v2"
        )
        
        # Get or create collection
        self.collection = self.client.get_or_create_collection(
            name="papers",
            embedding_function=self.embedding_function
        )
        
        # Chunk splitter: ~500 tokens (~2000 chars) with ~50 tokens (~200 chars) overlap
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=100,
            length_function=len
        )

    def add_paper(self, paper_id: str, filename: str, parsed_data: Dict[str, Any]) -> int:
        """
        Chunks the parsed PDF content and saves it into ChromaDB with metadata.
        Returns the number of chunks added.
        """
        documents = []
        metadatas = []
        ids = []
        chunk_idx = 0

        for page in parsed_data["pages"]:
            page_num = page["page_number"]
            
            # Group blocks on the same page by section
            section_blocks = {}
            for block in page["blocks"]:
                section = block["section"]
                if section not in section_blocks:
                    section_blocks[section] = []
                section_blocks[section].append(block["text"])
            
            # Chunk each section's text on this page
            for section, texts in section_blocks.items():
                section_text = " ".join(texts)
                if not section_text.strip():
                    continue
                
                chunks = self.text_splitter.split_text(section_text)
                for chunk in chunks:
                    chunk_id = f"{paper_id}_{chunk_idx}"
                    documents.append(chunk)
                    metadatas.append({
                        "paper_id": paper_id,
                        "filename": filename,
                        "section": section,
                        "chunk_index": chunk_idx,
                        "page_number": page_num
                    })
                    ids.append(chunk_id)
                    chunk_idx += 1

        if documents:
            self.collection.add(
                documents=documents,
                metadatas=metadatas,
                ids=ids
            )
            
        return chunk_idx

    def query_paper(self, paper_id: str, query_text: str, n_results: int = 5) -> List[Dict[str, Any]]:
        """Query chunks within a specific paper."""
        results = self.collection.query(
            query_texts=[query_text],
            n_results=n_results,
            where={"paper_id": paper_id}
        )
        return self._format_results(results)

    def query_cross_validation(self, exclude_paper_id: str, query_text: str, n_results: int = 5) -> List[Dict[str, Any]]:
        """Query chunks in other papers to find matching content (cross-validation)."""
        results = self.collection.query(
            query_texts=[query_text],
            n_results=n_results,
            where={"paper_id": {"$ne": exclude_paper_id}}
        )
        return self._format_results(results)

    def delete_paper(self, paper_id: str):
        """Delete all chunks for a paper."""
        self.collection.delete(where={"paper_id": paper_id})

    def _format_results(self, results: Dict[str, Any]) -> List[Dict[str, Any]]:
        formatted = []
        if not results or not results.get("documents"):
            return formatted
            
        for i in range(len(results["documents"][0])):
            formatted.append({
                "id": results["ids"][0][i],
                "document": results["documents"][0][i],
                "metadata": results["metadatas"][0][i],
                "distance": results["distances"][0][i] if "distances" in results else None
            })
        return formatted
