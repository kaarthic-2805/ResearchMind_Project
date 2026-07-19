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

def create_cross_validation_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Cross-Paper Validation Analyst",
        goal="Compare the current paper's methodology, dataset, algorithms, and conclusions with other papers in the database.",
        backstory="You are a senior academic peer reviewer. Your expertise is in mapping related research works, finding common methodologies or datasets, and verifying if conclusions align or conflict with existing literature.",
        verbose=True,
        llm=llm,
        tools=[PaperRetrieverTools.search_other_papers]
    )
    
    task = Task(
        description=(
            f"Based on the extracted content of paper '{paper_id}' (provided in context), "
            "use the 'Search Other Papers Chunks' tool to find other papers in the database that share:\n"
            "- Similar methodology\n"
            "- Identical or similar datasets\n"
            "- Same or comparable algorithms\n"
            "- Matching or conflicting conclusions.\n\n"
            f"Note: Exclude paper '{paper_id}' from your search queries. Summarize what overlap exists, which other papers are related, and how they compare."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A comparative markdown report listing matched papers (titles/IDs), overlap description, and similarities/differences in methodology/datasets/results.",
        agent=agent
    )
    
    return agent, task
