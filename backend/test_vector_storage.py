from app.database.session import SessionLocal
from app.models.research_document import ResearchDocument
from app.models.research_key_point import ResearchKeyPoint

from app.services.research_library.embedding_service import (
    generate_embeddings,
    generate_query_embedding
)
from app.services.research_library.vector_storage import (
    save_chunks,
    search_similar_chunks
)

db = SessionLocal()

try:
    # Sample chunks for testing
    chunks = [
        {
            "page_number": 1,
            "text": "Machine learning is a subset of artificial intelligence."
        },
        {
            "page_number": 2,
            "text": "Neural networks are inspired by the human brain."
        },
        {
            "page_number": 3,
            "text": "Decision trees are used for classification and regression."
        }
    ]

    # Generate embeddings
    vectors = generate_embeddings(chunks)

    # Save chunks and embeddings
    save_chunks(
        db=db,
        document_id=2,
        chunks=chunks,
        vectors=vectors
    )

    print("Chunks saved successfully!")

    # Generate query embedding
    query = "Which algorithms are used for classification?"
    query_vector = generate_query_embedding(query)

    # Search similar chunks
    results = search_similar_chunks(
        db=db,
        query_vector=query_vector,
        document_id=2,
        top_k=2
    )

    for result in results:
        print("\nPage:", result.page_number)
        print("Content:", result.content)

finally:
    db.close()