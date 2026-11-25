from sqlalchemy.orm import Session
from sqlalchemy import select


from app.models.research_chunk import ResearchChunk

def save_chunks(db: Session, document_id:int, chunks:list, vectors:list):
    """
    Save text chunks and their embeddings in PostgreSQL.

    1. Receives document ID, chunks and embeddings.
    2. Associates each chunk with its embedding.
    3. Stores them in the research_chunks table.
    """

    if not chunks or len(chunks) != len(vectors):
        raise ValueError("Chunks and embeddings must have matching lengths.")

    for chunk_index, (chunk, vector) in enumerate(zip(chunks, vectors)):

        if len(vector) != 3072:
            raise ValueError("Embedding must have 3072 dimensions")
        research_chunk=ResearchChunk(
            document_id=document_id,
            chunk_index=chunk_index,
            page_number=chunk["page_number"],
            content=chunk["text"],
            embedding=vector
        )

        db.add(research_chunk)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

def search_similar_chunks(db:Session, query_vector:list[float], document_id:int, top_k: int=5):
    """
    Retrieve the most semantically similar chunks using cosine distance.
    """

    if len(query_vector)!=3072:
        raise ValueError("Query embedding must have 3072 dimensions.")

    statement=(
        select(ResearchChunk)
        .where(ResearchChunk.document_id==document_id)
        .order_by(ResearchChunk.embedding.cosine_distance(query_vector))
        .limit(top_k)
    )

    return db.scalars(statement).all()















































# import faiss
# from pathlib import Path

# PROJECT_ROOT=Path(__file__).resolve().parents[4]
# VECTOR_STORE_DIR=PROJECT_ROOT/"storage"/"vector_store"

# def save_faiss_index(index, document_id: int):
#     """
#     Save a faiss index to disk for a specific research document.

#     1. recieves the faiss index and document id
#     2. creates a separate folder for that document
#     3. uses faiss.write_index() to serialize and save the folder
#     4. returns the saved file
#     """
#     document_path = VECTOR_STORE_DIR / f"document_{document_id}"

#     # creating directory if it doesn't exist
#     document_path.mkdir(parents=True, exist_ok=True)
#     index_path=document_path/"index.faiss"

#     # save faiss index
#     faiss.write_index(index, str(index_path))

#     return index_path

# def load_faiss_index(document_id:int):
#     """
#     Load a prevously saved faiss index from disk
#     1. recieves the document id
#     2. locates its saved index
#     3. checks whether the file exists
#     4. uses faiss.read_index() to load it back to memory
#     """

#     index_path=(VECTOR_STORE_DIR/f"document_{document_id}"/"index.faiss")
#     if not index_path.is_file():
#         raise FileNotFoundError(f"FAISS index not found for {index_path}, document {document_id}")

#     index=faiss.read_index(str(index_path))

#     return index

