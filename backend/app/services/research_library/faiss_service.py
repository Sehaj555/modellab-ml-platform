# """
# FAISS  Facebook AI Similarity Search

# embeddings - convert each text chunk into a numerical vector
# faiss - stores and indexes those vectors so we an efficiently find fimilar vectors later
# semantic search - use faiss to retrieve chunks relevant to user's question
# """

# import faiss
# import numpy as np

# def create_faiss_index(vectors: list):
#     if not vectors:
#         raise ValueError("No embeddings provided") # no faiss index if no vectors

#     # Converting python list of vectors into a numpy array of float32
#     # faiss expects numerical arrays in float32 format, rather than ordinary python lists
#     vector_array=np.array(vectors, dtype=np.float32)

#     # Get embedding dimension
#     # Eg. 100 vectors each having 768 dims => for creating index of 768 dims
#     dimension=vector_array.shape[1]

#     # Normalize vectors for cosine similarity
#     faiss.normalize_L2(vector_array)

#     # create a faiss index
#     index=faiss.IndexFlatIP(dimension) # IndexFlatIP uses inner product to compare vectors

#     # add vectors to fiass index
#     index.add(vector_array)

#     return index

# """
# Eg 
# text_chunker.py => chunks = [
#                         {"page_number": 1,"text": "Machine learning is a subset of artificial intelligence."},
#                         {"page_number": 2,"text": "Neural networks are inspired by the human brain."},
#                         {"page_number": 3,"text": "Decision trees are used for classification and regression."}
#                     ]

# embedding_service => vectors = [
#                         [0.8, 0.2, 0.1],  # Chunk 1
#                         [0.1, 0.9, 0.2],  # Chunk 2
#                         [0.2, 0.3, 0.9]   # Chunk 3
#                     ]

# faiss_service.py => array([
#                 [0.8, 0.2, 0.1],
#                 [0.1, 0.9, 0.2],
#                 [0.2, 0.3, 0.9]
#             ], dtype=float32)

#             then => vector_array.shape #(3,3)
#             then => Normalization converts each vector into a unit vector (beneficial for comparing cosine similarity of vectors)
#             Cosine similarity measures angle between two vectors rather than their magnitude
#             A = [1, 2], B = [2, 4] point in exactly the same direction, so their similarity is 1
#             normalization makes their magnitude one while preserving their directions

#             #faiss indexing for chunks
#             0->chunk1
#             1->chunk2
#             2->chunk3

# """

"""
Earlier :- Chunks → Embeddings → FAISS Index → Similarity Search
Updated :- Chunks → Embeddings → PostgreSQL (pgvector) → Similarity Search
"""
