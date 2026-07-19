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

def create_quality_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Research Quality Evaluator",
        goal="Evaluate the research quality across core dimensions and assign numerical scores from 0 to 100.",
        backstory="You are a principal scientist and journal editor-in-chief. You evaluate research quality and assign strict but fair scores for novelty, technical depth, writing quality, experimental design, dataset quality, and evaluation metrics.",
        verbose=True,
        llm=llm
    )
    
    task = Task(
        description=(
            f"Analyze the extracted paper details and cross-validation comparisons for paper '{paper_id}'. "
            "Evaluate and assign a score (0 to 100) for each of the following dimensions:\n"
            "1. Novelty (Is this contribution new or an incremental tweak?)\n"
            "2. Technical Depth (Is the math, logic, or engineering rigour sufficient?)\n"
            "3. Writing Quality (Grammar, structure, clarity, flow)\n"
            "4. Experimental Design (Are the experiments properly controlled?)\n"
            "5. Dataset Quality (Size, diversity, appropriateness of datasets used)\n"
            "6. Evaluation Metrics (Are the right metrics used? Baselines compared?)\n\n"
            "Provide a short reasoning for each score."
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A markdown quality assessment with scores (0-100) and brief rationale for each of the 6 dimensions, plus a combined overall quality estimate.",
        agent=agent
    )
    
    return agent, task
