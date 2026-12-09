
from langchain_core.prompts import ChatPromptTemplate

from app.services.llm_client import invoke_text_prompt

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


def generate_rag_answer(question: str, retrieved_chunks: list):
    if not question.strip():
        raise ValueError("Question cannot be empty.")

    if not retrieved_chunks:
        return "No relevant information was found in this research paper."

    context = "\n\n".join(
        f"[Page {chunk['page_number']}]\n{chunk['content']}"
        for chunk in retrieved_chunks
    )

    answer = invoke_text_prompt(
        prompt,
        {"context": context, "question": question},
        temperature=0.2,
        timeout=15.0,
    )
    if answer:
        return answer

    raise RuntimeError(
        "Both Gemini and Groq AI providers are currently unavailable."
    )
