"""
Extract structured academic paper metadata (authors, publication_year, abstract,
topic_tags, ai_takeaways) from the opening pages of a PDF using Gemini -> Groq fallback,
with deterministic heuristic fallback so ingestion remains resilient.
"""

from __future__ import annotations

import os
import re
from pathlib import Path

from dotenv import load_dotenv
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate

from app.services.llm_client import invoke_structured_prompt

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=BASE_DIR / ".env")


class PaperMetadata(BaseModel):
    authors: str | None = Field(default=None, description="Comma-separated author names if present")
    publication_year: int | None = Field(default=None, description="4-digit publication year if present")
    abstract: str | None = Field(default=None, description="Concise 2-4 sentence paper abstract")
    topic_tags: list[str] = Field(default_factory=list, description="Up to 3 concise ML research topic tags")
    ai_takeaways: list[str] = Field(default_factory=list, description="3 crisp bullet takeaways grounded in the paper")


_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        (
            "You extract clean academic bibliographic metadata from ML research paper text. "
            "Never invent authors, years, or claims not present in the provided text. "
            "Keep topic_tags to at most 3 short 1-3 word labels, and ai_takeaways to 3 concise findings."
        ),
    ),
    (
        "human",
        "Paper title: {title}\n\nOpening text:\n{excerpt}",
    ),
])


def _heuristic_metadata(pages: list[dict]) -> dict:
    first_text = (pages[0]["text"] if pages else "") or ""
    year_match = re.search(r"\b(199\d|20[0-2]\d)\b", first_text)
    year = int(year_match.group(1)) if year_match else None

    abstract = None
    abs_match = re.search(r"(?is)abstract\s*[:.\n]+(.{80,900}?)(?:\n\s*\n|1\.?\s+introduction|keywords)", first_text)
    if abs_match:
        abstract = re.sub(r"\s+", " ", abs_match.group(1)).strip()
    elif len(first_text.strip()) > 60:
        abstract = re.sub(r"\s+", " ", first_text.strip())[:420]

    return {
        "authors": None,
        "publication_year": year,
        "abstract": abstract,
        "topic_tags": [],
        "ai_takeaways": [],
    }


def extract_paper_metadata(title: str, pages: list[dict]) -> dict:
    excerpt = "\n\n".join(
        f"[Page {p['page_number']}]\n{p['text']}" for p in pages[:4]
    )[:9000]

    if not excerpt.strip():
        return _heuristic_metadata(pages)

    inputs = {"title": title, "excerpt": excerpt}

    res = invoke_structured_prompt(
        _prompt,
        PaperMetadata,
        inputs,
        temperature=0.1,
        timeout=12.0,
    )
    if res is not None:
        data = res.model_dump()
        data["topic_tags"] = (data.get("topic_tags") or [])[:4]
        data["ai_takeaways"] = (data.get("ai_takeaways") or [])[:4]
        return data
    return _heuristic_metadata(pages)
