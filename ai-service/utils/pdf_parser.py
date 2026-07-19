import fitz
import re
from typing import List, Dict, Any

# Common section header patterns (e.g., "1. Introduction", "Abstract", "IV. METHODOLOGY")
SECTION_REGEX = re.compile(
    r"^\s*(?:\d+(?:\.\d+)*|[I|V|X|L|C]+)\.?\s+"
    r"(?:Introduction|Related\s+Work|Background|Methodology|System\s+Architecture|Proposed\s+Method|Experimental\s+(?:Setup|Results|Evaluation)|Results|Discussion|Conclusion|References|Bibliography|Future\s+Work)\b"
    r"|^\s*(?:Abstract|Introduction|Related\s+Work|Background|Methodology|System\s+Architecture|Proposed\s+Method|Experimental\s+(?:Setup|Results|Evaluation)|Results|Discussion|Conclusion|References|Bibliography|Future\s+Work)\s*$",
    re.IGNORECASE
)

def clean_text(text: str) -> str:
    """Clean basic text spacing, ligatures, and non-printable Unicode bullet points."""
    text = text.replace("\x00", "")
    # Replace common bullet characters from PDF font mappings
    text = text.replace("\uf0b7", "-")
    # Strip any remaining characters in the Unicode Private Use Area (E000-F8FF)
    text = re.sub(r"[\ue000-\uf8ff]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()

def parse_pdf(pdf_path: str) -> Dict[str, Any]:
    """
    Parses a PDF file using PyMuPDF to extract text, page numbers, and sections.
    Returns a dictionary:
    {
        "filename": str,
        "pages": [
            {"page_number": int, "text": str, "blocks": [{"text": str, "section": str}]}
        ],
        "sections": List[str]
    }
    """
    doc = fitz.open(pdf_path)
    pages_data = []
    detected_sections = ["Abstract"]  # Start with Abstract default
    current_section = "Abstract"

    for page_idx, page in enumerate(doc):
        page_num = page_idx + 1
        blocks = page.get_text("blocks")
        # Sort blocks top-to-bottom, left-to-right
        blocks = sorted(blocks, key=lambda b: (b[1], b[0]))
        
        page_text_list = []
        page_blocks = []

        for b in blocks:
            block_text = b[4].strip()
            if not block_text:
                continue
            
            # Clean up the text
            cleaned_block_text = clean_text(block_text)
            
            # Check if this block looks like a section header
            # Usually headers are short (1-2 lines)
            is_header = False
            lines = [l.strip() for l in block_text.split("\n") if l.strip()]
            if lines and len(lines) <= 2:
                first_line = lines[0]
                if SECTION_REGEX.match(first_line) or (first_line.isupper() and len(first_line) < 50):
                    is_header = True
                    current_section = first_line
                    # Normalize section names
                    if current_section not in detected_sections:
                        detected_sections.append(current_section)
            
            page_text_list.append(cleaned_block_text)
            page_blocks.append({
                "text": cleaned_block_text,
                "section": current_section,
                "is_header": is_header
            })

        pages_data.append({
            "page_number": page_num,
            "text": " ".join(page_text_list),
            "blocks": page_blocks
        })

    return {
        "pages": pages_data,
        "sections": detected_sections
    }

if __name__ == "__main__":
    import sys
    if len(sys.argv) > 1:
        data = parse_pdf(sys.argv[1])
        print(f"Parsed {len(data['pages'])} pages.")
        print(f"Detected sections: {data['sections']}")
