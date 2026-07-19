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

def create_improvement_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Research Advisory and Improvement Expert",
        goal="Provide concrete, actionable recommendations to improve the paper's methodology, experiments, and references.",
        backstory="You are an academic mentor. You help researchers elevate their drafts to get published in top-tier conferences (like NeurIPS, CVPR, or ACM) by suggesting rigorous improvements, extra baselines, or better datasets.",
        verbose=True,
        llm=llm
    )
    
    task = Task(
        description=(
            f"Review the quality evaluations, citation issues, and cross-validation comparisons for paper '{paper_id}'. "
            "Generate structured, actionable suggestions in these categories:\n"
            "- Methodology improvements\n"
            "- Additional experiments and benchmarks to run\n"
            "- Missing citations that must be added\n"
            "- Future research directions"
        ),
        expected_output=" Keep your output extremely concise, summarized in 1-2 short paragraphs (under 150 words). A structured markdown guide containing specific, actionable recommendations for the researchers.",
        agent=agent
    )
    
    return agent, task
