from crewai import Crew, Process
from typing import Dict, Any

from agents.extraction_agent import create_extraction_agent_and_task
from agents.cross_validation_agent import create_cross_validation_agent_and_task
from agents.similarity_agent import create_similarity_agent_and_task
from agents.citation_agent import create_citation_agent_and_task
from agents.quality_agent import create_quality_agent_and_task
from agents.improvement_agent import create_improvement_agent_and_task
from agents.evidence_agent import create_evidence_agent_and_task
from agents.report_agent import create_report_agent_and_task

def run_analysis_crew(paper_id: str) -> Dict[str, Any]:
    """
    Runs the multi-agent analysis crew sequentially on a given paper_id.
    Returns the final structured report JSON as a dictionary.
    """
    # 1. Extraction
    a1, t1 = create_extraction_agent_and_task(paper_id)
    # 2. Cross Validation
    a2, t2 = create_cross_validation_agent_and_task(paper_id)
    # 3. Similarity Check
    a3, t3 = create_similarity_agent_and_task(paper_id)
    # 4. Citation Review
    a4, t4 = create_citation_agent_and_task(paper_id)
    # 5. Quality Evaluation
    a5, t5 = create_quality_agent_and_task(paper_id)
    # 6. Improvement Advisory
    a6, t6 = create_improvement_agent_and_task(paper_id)
    # 7. Evidence Assembly
    a7, t7 = create_evidence_agent_and_task(paper_id)
    # 8. Final Report Consolidation
    a8, t8 = create_report_agent_and_task(paper_id)

    t2.context = []
    t3.context = []
    t4.context = []
    t5.context = []
    t6.context = []
    t7.context = []
    t8.context = [t1, t2, t3, t4, t5, t6, t7]
    
    crew = Crew(
        agents=[a1, a2, a3, a4, a5, a6, a7, a8],
        tasks=[t1, t2, t3, t4, t5, t6, t7, t8],
        process=Process.sequential,
        verbose=True
    )
    
    # Run the crew
    crew_output = crew.kickoff()
    
    # Process output
    import json_repair
    import json
    
    raw_output = crew_output.raw.strip()
    if raw_output.startswith("```"):
        lines = raw_output.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines[-1].startswith("```"):
            lines = lines[:-1]
        raw_output = "\n".join(lines).strip()
        
    try:
        return json_repair.loads(raw_output)
    except Exception:
        try:
            return json.loads(raw_output)
        except Exception:
            return {"raw_output": crew_output.raw}
