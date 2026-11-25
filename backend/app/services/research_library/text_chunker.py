# chunk size : maximum number of characters in each chunk
# chunk overlap : number of characters repeated between consecutive chunks]

# chunk overlap is necessary for preserving context

# RecursiveCharacterTextSplitter is a utility that divides large text chunks into smaller chunks based on specified separators
# It tries different separators in order instead of blinding cutting text at a fixed character position
from langchain_text_splitters import RecursiveCharacterTextSplitter

def chunk_text(pages: list, chunk_size: int=1000, chunk_overlap: int=200):
    """
    arguments :- pages, chunk_size, chunk_overlap
    pages -> output of the function extract_text() in pdf_extractor.py
    """

    # splitter - an instance/ object of RecursiveCharacterTextSplitter
    splitter=RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n","\n"," ",""] # paragraph break, line break, space between words, individual characters (order matters)
    )

    chunks=[] # initializing a list for generated chunks

    # looping  over each page
    for page in pages:  # pages -> list of dicts ; page -> a dict

        # split_text() - divides the text according to chunk_size, overlap and separators
        page_chunks=splitter.split_text(page["text"])

        # looping over each chunk in generated page_chunks
        for chunk in page_chunks:
            chunks.append(
                {
                    "page_number":page["page_number"], # storing each chunk with its page number
                    "text":chunk
                }
            )

        # preserving page number because when chatbot gives an answer it has to provide its sourve alongside
        # eg Machine Learning Research Paper, Page 8.
    return chunks