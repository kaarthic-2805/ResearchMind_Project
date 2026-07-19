from crewai.tools import tool
from rag.chroma_client import ChromaDBClient

# Initialize chroma client globally or lazily
_chroma_client = None

def get_chroma_client():
    global _chroma_client
    if _chroma_client is None:
        _chroma_client = ChromaDBClient()
    return _chroma_client

class PaperRetrieverTools:
    @staticmethod
    @tool("Search Current Paper Chunks")
    def search_current_paper(query_text: str, paper_id: str) -> str:
        """
        Searches the vector database for relevant chunks inside the current paper.
        Arguments:
        - query_text: The search query.
        - paper_id: The ID of the paper to search.
        """
        client = get_chroma_client()
        results = client.query_paper(paper_id=paper_id, query_text=query_text, n_results=2)
        if not results:
            return "No matching chunks found in the current paper."
        
        output = []
        for r in results:
            meta = r['metadata']
            output.append(f"--- Chunk on Page {meta['page_number']}, Section: {meta['section']} ---\n{r['document']}\n")
        return "\n".join(output)

    @staticmethod
    @tool("Search Other Papers Chunks")
    def search_other_papers(query_text: str, exclude_paper_id: str) -> str:
        """
        Searches other papers in the vector database to find similarities, cross-validations, or matching citations.
        Arguments:
        - query_text: The search query.
        - exclude_paper_id: The ID of the current paper to exclude.
        """
        client = get_chroma_client()
        results = client.query_cross_validation(exclude_paper_id=exclude_paper_id, query_text=query_text, n_results=2)
        if not results:
            return "No similar content found in other papers."
            
        output = []
        for r in results:
            meta = r['metadata']
            # We include filename and distance/similarity indicator
            dist_str = f" (Distance: {r['distance']:.4f})" if r.get('distance') is not None else ""
            output.append(
                f"--- Paper: {meta['filename']} (ID: {meta['paper_id']}), Page: {meta['page_number']}, Section: {meta['section']}{dist_str} ---\n"
                f"{r['document']}\n"
            )
        return "\n".join(output)
