from crewai import Agent, Task
from rag.retriever import PaperRetrieverTools

import os

from crewai import LLM
import os

def get_llm():
    return LLM(
        model="openai/llama-3.1-8b-instant",
        base_url="https://api.groq.com/openai/v1",
        api_key=os.getenv("GROQ_API_KEY")
    )

def create_similarity_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Plagiarism and Similarity Detection Expert",
        goal="Identify semantic overlap, direct paraphrasing, or potential plagiarism with other papers in the database.",
        backstory="You are a research integrity officer. You look for academic overlap and verify that authors are not resubmitting existing work. You analyze vector search distance metrics where a cosine distance < 0.20 (similarity > 0.80) indicates a highly similar chunk.",
        verbose=True,
        llm=llm,
        tools=[PaperRetrieverTools.search_other_papers]
    )
    
    task = Task(
        description=(
            f"Using the extracted content of paper '{paper_id}', search for high semantic overlap in other papers. "
            "Identify chunks that have extremely high similarity. Note that in the Search Other Papers tool, "
            "distance is printed. A cosine distance less than 0.20 indicates a semantic similarity above 0.80. "
            "Find and list any paragraphs that are direct duplicates or heavily paraphrased versions of work in other papers. "
            "Provide a similarity score from 0 to 100 for the paper overall based on the severity of the matches."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A markdown report detailing any flagged sections, their corresponding source papers and pages, the specific matching text, and an overall similarity rating.",
        agent=agent
    )
    
    return agent, task
