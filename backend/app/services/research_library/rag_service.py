from sqlalchemy.orm import Session

from app.services.research_library.embedding_service import generate_query_embedding
from app.services.research_library.vector_storage import search_similar_chunks


def retrieve_relevant_chunks(
    db: Session,
    document_id: int,
    question: str,
    top_k: int = 5
):

    """
    This function converts the user's question into a embedding, searches postgresql for the most similar chunks, and returns the retrieved text with its original paper number.
    """
    
    if not question.strip():
        raise ValueError("Question cannot be empty.")

    query_vector = generate_query_embedding(question)

    chunks = search_similar_chunks(
        db=db,
        query_vector=query_vector,
        document_id=document_id,
        top_k=top_k
    )

    return [
        {
            "content": chunk.content,
            "page_number": chunk.page_number,
            "chunk_index": chunk.chunk_index
        }
        for chunk in chunks
    ]