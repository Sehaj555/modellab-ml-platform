
import os

from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_google_genai.chat_models import (
    GoogleAPIError,
    GoogleRateLimitError,
)
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
load_dotenv(dotenv_path=BASE_DIR / ".env")

# Primary LLM: Gemini
gemini_llm = ChatGoogleGenerativeAI(
    model="gemini-3.8-flash",
    google_api_key=os.getenv("GOOGLE_API_KEY"),
    temperature=0.2,
)

# Backup LLM: Groq
groq_llm = ChatGroq(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
    groq_api_key=os.getenv("GROQ_API_KEY"),
    temperature=0.2,
)

prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """
        You are an academic research assistant.

        Answer the user's question using ONLY the provided research paper context.

        Follow these rules:
        1. Do not use external knowledge.
        2. Do not invent facts or conclusions.
        3. If the context does not contain the answer, clearly say so.
        4. Cite the original page number for every important claim.
        5. Keep the answer clear, structured, and technically accurate.
        """
    ),
    (
        "human",
        """
        Research paper context:
        {context}

        User question:
        {question}

        Provide a grounded answer with page citations.
        """
    )
])

# Create chains for both providers
gemini_rag_chain = prompt | gemini_llm
groq_rag_chain = prompt | groq_llm


def generate_rag_answer(question: str, retrieved_chunks: list):
    if not question.strip():
        raise ValueError("Question cannot be empty.")

    if not retrieved_chunks:
        return "No relevant information was found in this research paper."

    context = "\n\n".join(
        f"[Page {chunk['page_number']}]\n{chunk['content']}"
        for chunk in retrieved_chunks
    )

    inputs = {
        "context": context,
        "question": question
    }

    # Try primary provider first
    try:
        response = gemini_rag_chain.invoke(inputs)
        return response.content

    except (GoogleRateLimitError, GoogleAPIError) as gemini_error:
        print(f"Gemini failed: {gemini_error}")
        print("Switching to Groq fallback...")

        # Try backup provider
        try:
            response = groq_rag_chain.invoke(inputs)
            return response.content

        except Exception as groq_error:
            print(f"Groq fallback failed: {groq_error}")

            raise RuntimeError(
                "Both Gemini and Groq AI providers are currently unavailable."
            ) from groq_error
