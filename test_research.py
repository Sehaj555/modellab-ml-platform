
import faiss
import numpy as np

from pathlib import Path

from backend.app.services.research_library.pdf_extractor import extract_text
from backend.app.services.research_library.text_chunker import chunk_text
from backend.app.services.research_library.embedding_service import (
    embeddings,
    generate_embeddings
)
from backend.app.services.research_library.faiss_service import create_faiss_index
from backend.app.services.research_library.vector_storage import (
    save_faiss_index,
    load_faiss_index
)
from backend.app.services.research_library.metadata_storage import (
    save_chunk_metadata,
    load_chunk_metadata,
    get_chunks_by_indices
)


# ------------------------------------------------
# CONFIGURATION
# ------------------------------------------------

PDF_PATH = Path("ml_research_sample.pdf")  # Replace with your PDF
DOCUMENT_ID = 999
TOP_K = 3

if not PDF_PATH.exists():
    raise FileNotFoundError(f"PDF not found: {PDF_PATH}")


# ------------------------------------------------
# STEP 1: PDF EXTRACTION
# ------------------------------------------------

print("\n1. Extracting PDF text...")

pages = extract_text(str(PDF_PATH))

print("Total pages extracted:", len(pages))

if not pages:
    raise ValueError("No text extracted from PDF")


# ------------------------------------------------
# STEP 2: TEXT CHUNKING
# ------------------------------------------------

print("\n2. Creating text chunks...")

chunks = chunk_text(pages)

print("Total chunks:", len(chunks))

if not chunks:
    raise ValueError("No chunks generated")


# ------------------------------------------------
# STEP 3: GENERATE EMBEDDINGS
# ------------------------------------------------

print("\n3. Generating embeddings...")

vectors = generate_embeddings(chunks)

print("Total embeddings:", len(vectors))
print("Embedding dimensions:", len(vectors[0]))

assert len(vectors) == len(chunks)


# ------------------------------------------------
# STEP 4: CREATE FAISS INDEX
# ------------------------------------------------

print("\n4. Creating FAISS index...")

index = create_faiss_index(vectors)

print("Vectors in index:", index.ntotal)
print("Index dimensions:", index.d)

assert index.ntotal == len(chunks)


# ------------------------------------------------
# STEP 5: SAVE FAISS INDEX
# ------------------------------------------------

print("\n5. Saving FAISS index...")

saved_path = save_faiss_index(index, DOCUMENT_ID)

print("Index saved at:", saved_path)


# ------------------------------------------------
# STEP 6: SAVE METADATA
# ------------------------------------------------

print("\n6. Saving chunk metadata...")

metadata_path = save_chunk_metadata(chunks, DOCUMENT_ID)

print("Metadata saved at:", metadata_path)


# ------------------------------------------------
# STEP 7: LOAD INDEX AND METADATA
# ------------------------------------------------

print("\n7. Loading saved data...")

loaded_index = load_faiss_index(DOCUMENT_ID)
loaded_chunks = load_chunk_metadata(DOCUMENT_ID)

print("Loaded vectors:", loaded_index.ntotal)
print("Loaded chunks:", len(loaded_chunks))

assert loaded_index.ntotal == len(loaded_chunks)
assert loaded_index.d == index.d


# ------------------------------------------------
# STEP 8: SEMANTIC SEARCH TEST
# ------------------------------------------------

print("\n8. Performing semantic search...")

query = input("\nEnter your research question: ")

# Generate query embedding
query_vector = embeddings.embed_query(query)

# Convert into NumPy float32 array
query_array = np.array(
    [query_vector],
    dtype=np.float32
)

# Normalize query vector
faiss.normalize_L2(query_array)

# Search FAISS
k = min(TOP_K, loaded_index.ntotal)

distances, indices = loaded_index.search(query_array, k)

# Retrieve original chunks
matched_indices = indices[0].tolist()

matched_chunks = get_chunks_by_indices(
    matched_indices,
    loaded_chunks
)


# ------------------------------------------------
# STEP 9: DISPLAY RESULTS
# ------------------------------------------------

print("\n========== SEARCH RESULTS ==========")

result_position = 0

for position, score in zip(matched_indices, distances[0]):

    if position == -1:
        continue

    chunk = matched_chunks[result_position]
    result_position += 1

    print("\nPage:", chunk["page_number"])
    print("FAISS position:", position)
    print("Similarity score:", round(float(score), 4))
    print("Text:", chunk["text"])


print("\n====================================")
print("RESEARCH LIBRARY PIPELINE WORKING!")
