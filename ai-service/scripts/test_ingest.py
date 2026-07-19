import os
import sys

# Add parent directory to path so we can import utils and rag
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from utils.pdf_parser import parse_pdf
from rag.chroma_client import ChromaDBClient

def main():
    pdf_path = os.path.join(os.path.dirname(__file__), "..", "sample.pdf")
    if not os.path.exists(pdf_path):
        print(f"Error: Sample PDF not found at {pdf_path}")
        return

    print(f"Parsing PDF: {pdf_path}...")
    parsed_data = parse_pdf(pdf_path)
    
    print("\n--- Parsing Summary ---")
    print(f"Total Pages: {len(parsed_data['pages'])}")
    print(f"Detected Sections: {parsed_data['sections']}")
    
    print("\nInitializing ChromaDB Client...")
    chroma_client = ChromaDBClient()
    
    # Clean up old test data if any
    paper_id = "test_paper_123"
    filename = "sample.pdf"
    print(f"Deleting existing paper_id '{paper_id}' if any...")
    chroma_client.delete_paper(paper_id)
    
    print(f"Adding paper '{filename}' to ChromaDB...")
    num_chunks = chroma_client.add_paper(paper_id, filename, parsed_data)
    print(f"Successfully added {num_chunks} chunks.")
    
    # Verify by querying
    print("\nQuerying ChromaDB for 'Abstract' content...")
    results = chroma_client.query_paper(paper_id, "Abstract", n_results=2)
    print(f"Query returned {len(results)} results:")
    for idx, r in enumerate(results):
        print(f"\nResult {idx + 1}:")
        print(f"  ID: {r['id']}")
        print(f"  Page: {r['metadata']['page_number']}")
        print(f"  Section: {r['metadata']['section']}")
        print(f"  Content Snippet: {r['document'][:200]}...")

if __name__ == "__main__":
    main()
