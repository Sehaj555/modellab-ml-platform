from app.database.connection import SessionLocal
from app.services.research_library.rag_service import retrieve_relevant_chunks

from app.models.research_document import ResearchDocument
from app.models.research_chunk import ResearchChunk
from app.models.research_key_point import ResearchKeyPoint

from app.services.research_library.rag_generation_service import generate_rag_answer


db = SessionLocal()

try:
    results = retrieve_relevant_chunks(
        db=db,
        document_id=3,
        question="What methodology does this research paper use?",
        top_k=3
    )

    for index, chunk in enumerate(results, start=1):
        print(f"\n--- Result {index} ---")
        print("Page:", chunk["page_number"])
        print("Chunk:", chunk["chunk_index"])
        print("Content:", chunk["content"])

    print("\n========== GENERATED ANSWER ==========")

    answer = generate_rag_answer(
        question="What methodology does this research paper use?",
        retrieved_chunks=results
    )

    print(answer)

finally:
    db.close()