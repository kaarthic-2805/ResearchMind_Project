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

def create_evidence_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Academic Forensic Investigator",
        goal="Extract concrete evidence (text snippets, page numbers, matching papers) to substantiate all similarity, citation, and quality claims.",
        backstory="You are a meticulous auditor. You do not accept vague claims. For every similarity flag, citation gap, or quality critique, you search the context to compile a list of backing facts, exact quotes, matching papers, confidence scores (0-100), and rationale.",
        verbose=True,
        llm=llm
    )
    
    task = Task(
        description=(
            f"Go through the findings from the similarity, cross-validation, and quality stages for paper '{paper_id}'. "
            "For each score or similarity flag raised, compile a detailed list of evidence items. Each item must contain:\n"
            "- Matched paper (Title or ID, if applicable; otherwise write 'Current Paper')\n"
            "- Page number or section\n"
            "- Matching paragraph text/exact quote\n"
            "- Confidence score (0 to 100)\n"
            "- Reason why this is valid evidence.\n\n"
            "Format these as a clear list of facts."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A detailed markdown report listing evidence entries for each claim, including matching paper, page, quote, confidence, and reason.",
        agent=agent
    )
    
    return agent, task
