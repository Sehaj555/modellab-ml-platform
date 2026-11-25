"""
An embedding is a numerical vector representing the semantic meaning of a piece of text
Semantically similar sentences should have relatively similar vector representation
Embeddings make semantic similarity seach possible
"""

import os

from dotenv import load_dotenv
from langchain_google_genai import GoogleGenerativeAIEmbeddings

# Loads env variables from .env
load_dotenv()

# GoogleGenerativeAIEmbeddings() initializes google's embedding model
# embeddings object created to access embed_documents() function
embeddings=GoogleGenerativeAIEmbeddings(
    model="models/gemini-embedding-001",
    google_api_key=os.getenv("GOOGLE_API_KEY"),
    output_dimensionality=3072  # because PostgreSQL column has 3072 dimensions
)



def generate_embeddings(chunks:list):
    texts=[
        chunk["text"] for chunk in chunks
    ]
    # embed_documents() function sends text chunks to Google's embeddng model and returns their vector representation
    vectors=embeddings.embed_documents(texts)
    return vectors

"""E.g vectors = [
    [0.12, 0.45, 0.78, 0.23, ...],  # Embedding for chunk 1
    [0.34, 0.67, 0.21, 0.89, ...],  # Embedding for chunk 2
    [0.56, 0.11, 0.92, 0.43, ...]   # Embedding for chunk 3
]
"""

def generate_query_embedding(query: str):
    """ converts a user's question into a query vector
    """
    vector = embeddings.embed_query(query)
    return vector

    