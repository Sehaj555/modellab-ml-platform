# pymupdf allows python to interact with pdf documents, including opening pdfs, extracting text and images, reading metadata, and accessing individual pages
import pymupdf

def extract_text(pdf_path:str) -> list[dict]:
    """
    pdf_path - function expects a string containing the pdf's file path
               eg. extract_text("research_paper.pdf")
    Extract text from a PDF while preserving page numbers.
    """

    # doc = python object representing the entire pdf
    doc=pymupdf.open(pdf_path) # opening the pdf

    # pages list for saving individual page texts as a list of dicts
    pages=[]

    # try for executing extraction logic
    try:
        # enumerate -> iterates through pages and gives two things; page_number and page(actual object)
        for page_number, page in enumerate(doc, start=1): # start=1 because the indexing usually starts with 0 but for page number, it should start with 1

            # text is each page's text
            text=page.get_text("text")

            # stripping the text of any whitespaces anc newline chars
            if text.strip(): # text.strip() returns an empty string to avoid empty pages
                pages.append({
                    "page_number":page_number,
                    "text":text
                })

    # finally for closing the document after the extraction is done
    finally:
        doc.close()

    if not pages:
        raise ValueError("No extractable text found in the PDF.")

    return pages