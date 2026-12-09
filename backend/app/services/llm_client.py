"""Shared LLM client helper with fast failover (no 60s retry stalls) and Gemini 3.x text extraction."""

from __future__ import annotations

import logging
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_groq import ChatGroq
from pydantic import BaseModel

logger = logging.getLogger(__name__)

_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ROOT_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=_BACKEND_DIR / ".env")
load_dotenv(dotenv_path=_ROOT_DIR / ".env")


def extract_text(content: Any) -> str:
    """Normalize string or Gemini 3.x list-of-blocks responses into plain text."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict):
                text_val = block.get("text")
                if isinstance(text_val, str) and text_val.strip():
                    parts.append(text_val.strip())
        if parts:
            return "\n".join(parts).strip()
    return str(content).strip()


def _iter_chat_models(temperature: float = 0.2, timeout: float = 12.0):
    google_key = (os.getenv("GOOGLE_API_KEY") or "").strip()
    if google_key:
        preferred = (os.getenv("GEMINI_MODEL") or "").strip()
        candidates = [m for m in (preferred, "gemini-3.6-flash", "gemini-3.8-flash") if m]
        seen: set[str] = set()
        for model_name in candidates:
            if model_name in seen:
                continue
            seen.add(model_name)
            try:
                yield (
                    f"gemini:{model_name}",
                    ChatGoogleGenerativeAI(
                        model=model_name,
                        google_api_key=google_key,
                        temperature=temperature,
                        max_retries=0,
                        timeout=timeout,
                    ),
                )
            except Exception as exc:
                logger.warning("Failed to initialize %s: %s", model_name, exc)

    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    if groq_key:
        groq_model = (os.getenv("GROQ_MODEL") or "openai/gpt-oss-120b").strip()
        try:
            yield (
                f"groq:{groq_model}",
                ChatGroq(
                    model=groq_model,
                    groq_api_key=groq_key,
                    temperature=temperature,
                    request_timeout=timeout,
                    max_retries=0,
                ),
            )
        except Exception as exc:
            logger.warning("Failed to initialize Groq %s: %s", groq_model, exc)


def invoke_text_prompt(
    prompt: ChatPromptTemplate,
    inputs: dict[str, Any],
    *,
    temperature: float = 0.2,
    timeout: float = 12.0,
) -> str | None:
    """Try configured LLM providers sequentially with fast failover; return None if unavailable."""
    for label, model in _iter_chat_models(temperature=temperature, timeout=timeout):
        try:
            res = (prompt | model).invoke(inputs)
            text = extract_text(getattr(res, "content", res))
            if text:
                return text
        except Exception as exc:
            logger.warning("LLM text call failed on %s: %s", label, exc)
    return None


def invoke_structured_prompt(
    prompt: ChatPromptTemplate,
    schema: type[BaseModel],
    inputs: dict[str, Any],
    *,
    temperature: float = 0.2,
    timeout: float = 12.0,
) -> Any | None:
    """Try configured LLM providers sequentially for structured Pydantic output."""
    for label, model in _iter_chat_models(temperature=temperature, timeout=timeout):
        try:
            structured = model.with_structured_output(schema)
            res = (prompt | structured).invoke(inputs)
            if res is not None:
                return res
        except Exception as exc:
            logger.warning("LLM structured call failed on %s: %s", label, exc)
    return None
