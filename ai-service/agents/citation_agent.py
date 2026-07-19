from crewai import Agent, Task

import os

from crewai import LLM
import os

def get_llm():
    return LLM(
        model="openai/llama-3.1-8b-instant",
        base_url="https://api.groq.com/openai/v1",
        api_key=os.getenv("GROQ_API_KEY")
    )

def create_citation_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Citation and Reference Reviewer",
        goal="Audit references and in-text citations to identify gaps, outdated sources, and duplicate citations.",
        backstory="You are a meticulous bibliography expert. You check the validity of all citations in a research paper, ensure the references are recent, and identify where critical related work has been omitted.",
        verbose=True,
        llm=llm
    )
    
    task = Task(
        description=(
            f"Review the extracted references and citation contexts of paper '{paper_id}' (provided in the context from previous steps). "
            "Perform the following checks:\n"
            "1. List outdated references (e.g., papers older than 10 years, unless they are seminal works).\n"
            "2. Identify duplicate references in the bibliography.\n"
            "3. Identify key themes in the paper's methodology or related work that lack proper citations.\n"
            "4. Assign a citation health score (0-100)."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A markdown report detailing citation health, listing outdated references, duplicate entries, missing citations, and the final citation score.",
        agent=agent
    )
    
    return agent, task
