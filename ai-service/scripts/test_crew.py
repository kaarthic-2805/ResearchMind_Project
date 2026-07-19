import os
import sys
import json
from dotenv import load_dotenv

# Add parent directory to path so we can import agents and rag
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

load_dotenv()

from agents.crew import run_analysis_crew

def main():
    # Check for API key
    if not os.getenv("GROQ_API_KEY"):
        print("WARNING: GROQ_API_KEY environment variable is not set.")
        print("Please set GROQ_API_KEY in your environment or in ai-service/.env before running this script.")
        # We can continue, but the LLM call will fail.
    
    paper_id = "test_paper_123"
    print(f"Starting CrewAI analysis for paper_id: {paper_id}...")
    
    try:
        report = run_analysis_crew(paper_id)
        
        print("\n=== Analysis Complete! ===")
        print(f"Overall Score: {report.get('overall_score')}")
        print(f"Novelty Score: {report.get('novelty_score')}")
        print(f"Executive Summary:\n{report.get('executive_summary')}\n")
        print("Actionable Recommendations:")
        for rec in report.get("recommendations", []):
            print(f"- {rec}")
            
        print("\nFull JSON Report:")
        print(json.dumps(report, indent=2))
        
        # Save output to a file
        output_file = os.path.join(os.path.dirname(__file__), "..", "test_report_output.json")
        with open(output_file, "w") as f:
            json.dump(report, f, indent=2)
        print(f"\nSaved full report output to: {output_file}")
        
    except Exception as e:
        print(f"\nError running analysis crew: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
