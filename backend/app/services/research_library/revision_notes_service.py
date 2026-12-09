
import re
from typing import TypedDict

from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from langgraph.graph import StateGraph, START, END

from app.services.llm_client import invoke_structured_prompt


# --------------------------------------------------
# STRUCTURED OUTPUT SCHEMA
# --------------------------------------------------

class RevisionNote(BaseModel):
    heading: str = Field(description="Title of the key concept")
    content: str = Field(description="Explanation of the concept")
    page_number: int | None = Field(
        description="Original PDF page number, or null if unknown"
    )


class RevisionNotes(BaseModel):
    notes: list[RevisionNote]


# --------------------------------------------------
# LANGCHAIN PROMPT
# --------------------------------------------------

prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are an academic research assistant.

        Your task is to analyze research papers and generate
        accurate, concise and useful revision notes.

        Follow these rules:
        1. Identify important concepts, methods and findings.
        2. Group related information under meaningful headings.
        3. Preserve important technical terminology.
        4. Do not invent information.
        5. Include original page numbers wherever possible.
        6. Avoid unnecessary repetition.
        """
    ),
    (
        "human",
        """
        Generate structured revision notes from this research paper.

        Research paper content:

        {document_text}
        """
    )
])


class RevisionNotesState(TypedDict):
    pages: list[dict]
    notes: list[dict]


_SECTION_RE = re.compile(
    r"^(?:(?:\d+(?:\.\d+)?\.?\s+)?(Abstract|Introduction|Background|Related\s+Work|Methodology|Methods|Approach|Dataset|Data|Experimental\s+Setup|Experiments|Evaluation|Results|Comparison|Discussion|Conclusion|Future\s+Work|Summary)(?:\s*[:\-].*)?)$",
    re.IGNORECASE,
)


def _heuristic_revision_notes(pages: list[dict], max_notes: int = 5) -> list[dict]:
    """Deterministic fallback extracting structured section highlights when LLM providers are unavailable."""
    notes: list[dict] = []
    seen_headings: set[str] = set()

    for page in pages or []:
        page_num = page.get("page_number")
        raw_text = (page.get("text") or "").strip()
        if len(raw_text) < 40:
            continue

        lines = [re.sub(r"\s+", " ", ln).strip() for ln in raw_text.splitlines() if ln.strip()]
        for idx, line in enumerate(lines):
            if len(notes) >= max_notes:
                break
            match = _SECTION_RE.match(line)
            if not match:
                continue
            heading = match.group(1).strip().title()
            if heading.lower() in seen_headings:
                continue
            body_parts = []
            for follow in lines[idx + 1 : idx + 6]:
                if _SECTION_RE.match(follow):
                    break
                body_parts.append(follow)
                if sum(len(p) for p in body_parts) >= 280:
                    break
            body = " ".join(body_parts).strip()
            if len(body) >= 40:
                seen_headings.add(heading.lower())
                notes.append({
                    "heading": heading,
                    "content": body[:340].rstrip() + ("..." if len(body) > 340 else ""),
                    "page_number": page_num,
                })

    if not notes:
        for page in pages or []:
            if len(notes) >= max_notes:
                break
            page_num = page.get("page_number")
            cleaned = re.sub(r"\s+", " ", (page.get("text") or "")).strip()
            if len(cleaned) < 50:
                continue
            notes.append({
                "heading": f"Page {page_num} Key Excerpt" if page_num else "Paper Highlight",
                "content": cleaned[:340].rstrip() + ("..." if len(cleaned) > 340 else ""),
                "page_number": page_num,
            })

    return notes


def generate_notes_node(state: RevisionNotesState):
    document_text = "\n\n".join(
        f"[Page {page['page_number']}]\n{page['text']}"
        for page in state["pages"]
    )[:24000]

    result = invoke_structured_prompt(
        prompt,
        RevisionNotes,
        {"document_text": document_text},
        temperature=0.2,
        timeout=15.0,
    )
    if result is not None and getattr(result, "notes", None):
        return {
            "notes": [
                note.model_dump()
                for note in result.notes
            ]
        }

    return {"notes": _heuristic_revision_notes(state["pages"])}


# --------------------------------------------------
# BUILD LANGGRAPH WORKFLOW
# --------------------------------------------------

workflow = StateGraph(RevisionNotesState)

workflow.add_node("generate_notes", generate_notes_node)

workflow.add_edge(START, "generate_notes")
workflow.add_edge("generate_notes", END)

revision_notes_graph = workflow.compile()


# --------------------------------------------------
# PUBLIC FUNCTION
# --------------------------------------------------

def generate_revision_notes(pages: list):

    result = revision_notes_graph.invoke({
        "pages": pages,
        "notes": []
    })

    return result["notes"]
