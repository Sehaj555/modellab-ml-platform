from unittest.mock import patch
from langchain_google_genai.chat_models import GoogleRateLimitError

from app.services.research_library.rag_generation_service import generate_rag_answer

sample_chunks = [
    {
        "content": "The paper compares logistic regression and random forest.",
        "page_number": 2,
        "chunk_index": 1
    }
]

with patch("app.services.research_library.rag_generation_service.rag_chain") as mock_chain:
    mock_chain.invoke.side_effect = GoogleRateLimitError(
        "Simulated Gemini quota failure"
    )

    try:
        generate_rag_answer(
            question="Which models are compared?",
            retrieved_chunks=sample_chunks
        )
    except RuntimeError as error:
        print("EXPECTED ERROR:")
        print(error)