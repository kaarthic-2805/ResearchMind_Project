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

def create_extraction_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Paper Metadata and Content Extractor",
        goal="Accurately extract title, authors, abstract, keywords, methodology, dataset, algorithms, results, conclusion, and references from the paper.",
        backstory="You are a meticulous research analyst. Your job is to read research paper chunks and extract key metadata and structural elements with high precision.",
        verbose=True,
        llm=llm,
        tools=[PaperRetrieverTools.search_current_paper]
    )
    
    task = Task(
        description=(
            f"Use the 'Search Current Paper Chunks' tool to search the paper with ID '{paper_id}'. "
            "Extract the following information: \n"
            "1. Title of the paper\n"
            "2. Authors\n"
            "3. Abstract\n"
            "4. Keywords\n"
            "5. Methodology details\n"
            "6. Datasets used (if any)\n"
            "7. Algorithms/techniques implemented (if any)\n"
            "8. Results and evaluation findings\n"
            "9. Conclusion\n"
            "10. References list\n\n"
            "Make sure to query the document multiple times if needed to get all sections."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A structured markdown report listing all extracted metadata, methodology, datasets, algorithms, results, conclusion, and references.",
        agent=agent
    )
    
    return agent, task
