
from app.services.research_library.revision_notes_service import (
    generate_revision_notes
)

# Sample extracted PDF pages
pages = [
    {
        "page_number": 1,
        "text": """
        Machine Learning is a subset of Artificial Intelligence.
        It enables systems to learn patterns from data without
        being explicitly programmed.
        """
    },
    {
        "page_number": 2,
        "text": """
        Supervised learning uses labelled datasets.
        Common algorithms include Linear Regression,
        Logistic Regression and Decision Trees.
        """
    }
]

try:
    notes = generate_revision_notes(pages)

    print("\nREVISION NOTES GENERATED SUCCESSFULLY\n")

    for index, note in enumerate(notes, start=1):
        print(f"\n{index}. {note['heading']}")
        print("Page:", note["page_number"])
        print("Content:", note["content"])

except Exception as e:
    print("ERROR:", str(e))
