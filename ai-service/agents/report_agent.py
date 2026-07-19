from crewai import Agent, Task
from pydantic import BaseModel, Field
from typing import List

import os

from crewai import LLM
import os

def get_llm():
    return LLM(
        model="openai/llama-3.1-8b-instant",
        base_url="https://api.groq.com/openai/v1",
        api_key=os.getenv("GROQ_API_KEY")
    )

class EvidenceItem(BaseModel):
    matched_paper: str = Field(..., description="Title/ID of the matching paper or 'Current Paper'")
    page_number: str = Field(..., description="Page number, section or block where text is located")
    matching_text: str = Field(..., description="Exact text or paragraph being referenced")
    confidence: float = Field(..., description="Confidence score from 0 to 100")
    reason: str = Field(..., description="Brief rationale for this evidence item")

class FinalReportModel(BaseModel):
    paper_id: str = Field(..., description="The unique ID of the paper")
    executive_summary: str = Field(..., description="Overview summary of the paper and findings")
    similarity_report: str = Field(..., description="Summary of similarity/overlap findings")
    citation_analysis: str = Field(..., description="Detailed citation structure and bibliographic analysis")
    quality_report: str = Field(..., description="Research quality review across methodology, dataset, depth, etc.")
    novelty_score: float = Field(..., description="Novelty score from 0 to 100")
    overall_score: float = Field(..., description="Overall calculated score from 0 to 100")
    recommendations: List[str] = Field(..., description="List of specific, actionable suggestions for improvement")
    evidence: List[EvidenceItem] = Field(..., description="List of evidence records backing the scores")


def create_report_agent_and_task(paper_id: str):
    llm = get_llm()
    
    agent = Agent(
        role="Consolidated Report Architect",
        goal="Synthesize all previous analytical steps into a final structured JSON report.",
        backstory="You are a data architect who specializes in converting text reports and qualitative findings into structured data formats, ensuring no loss of detail.",
        verbose=True,
        llm=llm
    )
    
    task = Task(
        description=(
            f"Review the results from all previous tasks for paper '{paper_id}'. "
            "Synthesize them into a valid JSON object matching this structure:\n"
            "{\n"
            '  "paper_id": "string",\n'
            '  "title": "string",\n'
            '  "authors": "string",\n'
            '  "executive_summary": "string",\n'
            '  "similarity_report": "string",\n'
            '  "citation_analysis": "string",\n'
            '  "quality_report": "string",\n'
            '  "novelty_score": float,\n'
            '  "overall_score": float,\n'
            '  "recommendations": ["string"],\n'
            '  "evidence": [\n'
            "    {\n"
            '      "matched_paper": "string",\n'
            '      "page_number": "string",\n'
            '      "matching_text": "string",\n'
            '      "confidence": float,\n'
            '      "reason": "string"\n'
            "    }\n"
            "  ]\n"
            "}\n"
            "Make sure you fill every field in detail based on the text. "
            "Extract the actual paper title and authors from the previous extraction step outputs. "
            "Calculate an overall score out of 100 based on the average of all sub-scores. "
            f"Ensure the paper_id is exactly '{paper_id}'. "
            "Output ONLY the JSON object. Do not add markdown formatting or backticks around it."
        ),
        expected_output="A raw JSON string containing the compiled analysis data.",
        agent=agent
    )
    
    return agent, task

