
import os
from typing import TypedDict


from pydantic import BaseModel, Field

from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_google_genai.chat_models import (
    GoogleAPIError,
    GoogleRateLimitError,
)
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate

from langgraph.graph import StateGraph, START, END


from dotenv import load_dotenv
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=BASE_DIR / ".env")


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

gemini_llm = ChatGoogleGenerativeAI(
    model="gemini-3.8-flash",
    google_api_key=os.getenv("GOOGLE_API_KEY"),
    temperature=0.2,
)

groq_llm = ChatGroq(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
    groq_api_key=os.getenv("GROQ_API_KEY"),
    temperature=0.2,
)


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


# --------------------------------------------------
# STRUCTURED OUTPUT CHAINS
# --------------------------------------------------

gemini_structured_llm = gemini_llm.with_structured_output(
    RevisionNotes
)

groq_structured_llm = groq_llm.with_structured_output(
    RevisionNotes
)

gemini_revision_chain = prompt | gemini_structured_llm
groq_revision_chain = prompt | groq_structured_llm


# --------------------------------------------------
# LANGGRAPH STATE
# --------------------------------------------------

class RevisionNotesState(TypedDict):
    pages: list[dict]
    notes: list[dict]


# --------------------------------------------------
# LANGGRAPH NODE
# --------------------------------------------------

def generate_notes_node(state: RevisionNotesState):

    document_text = "\n\n".join(
        f"[Page {page['page_number']}]\n{page['text']}"
        for page in state["pages"]
    )

    inputs = {
        "document_text": document_text
    }

    # Primary provider: Gemini
    try:
        result = gemini_revision_chain.invoke(inputs)

    except (GoogleRateLimitError, GoogleAPIError) as gemini_error:

        print(f"Gemini revision generation failed: {gemini_error}")
        print("Switching to Groq fallback...")

        # Backup provider: Groq
        try:
            result = groq_revision_chain.invoke(inputs)

        except Exception as groq_error:

            print(f"Groq revision generation failed: {groq_error}")

            raise RuntimeError(
                "Both Gemini and Groq revision-note generation failed."
            ) from groq_error

    return {
        "notes": [
            note.model_dump()
            for note in result.notes
        ]
    }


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
