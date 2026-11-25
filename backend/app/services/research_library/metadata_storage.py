

















# """ faiss stores numerical vectors, not original text
# faiss searches the query vector and then returns say indices=[[1,0]]
# => positions 0 and 1 are closest match.
# but we need the actual text and page numbers => metadata_storage.py

# storage/
# └── vector_store/
#     └── document_1/
#         ├── index.faiss - stores numerical vectors
#         └── metadata.json - stores original text chunks and page numbers
# """

# import json
# from pathlib import Path

# PROJECT_ROOT=Path(__file__).resolve().parents[4]
# METADATA_DIR=PROJECT_ROOT/"storage"/"vector_store"

# def save_chunk_metadata(chunks:list, document_id:int):
#     """
#     this function saves text chunks and their metadata for a document.
#     """

#     document_path=METADATA_DIR/f"document_{document_id}"
#     document_path.mkdir(parents=True, exist_ok=True)
#     metadata_path=document_path/"metadata.json"

#     with open(metadata_path, "w", encoding="utf-8") as file:
#         json.dump(chunks, file, ensure_ascii=False, indent=4)
#     return metadata_path

# def load_chunk_metadata(document_id:int):
#     """
#     this function loads previously saved chunk metadata
#     """
#     metadata_path=(METADATA_DIR/f"document_{document_id}"/"metadata.json")
#     if not metadata_path.exists():
#         raise FileNotFoundError(f"Metadata not found for document {document_id}")
#     with open(metadata_path, "r", encoding="utf-8") as file:
#         return json.load(file)

# # faiss returns a numpy array of indices, usually shaped like [[1,0]]
# # get_chunks_by_indices() function expects a flat Python list
# # We'll handle that conversion in the semantic search service
# def get_chunks_by_indices(indices:list, chunks:list):
#     """
#     this function retrieves original chunks using faiss result positions
#     """
#     results=[]

#     for index in indices:
#         if index==-1:
#             continue
#         if 0<=index<=len(chunks):
#             results.append(chunks[index])
#     return results