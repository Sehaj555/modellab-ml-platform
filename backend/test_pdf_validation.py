import os
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

# Set MODELLAB_TEST_TOKEN in your environment (never commit real JWTs)
TOKEN = os.getenv("MODELLAB_TEST_TOKEN", "")

headers = {
    "Authorization": f"Bearer {TOKEN}"
}

url = "/api/v1/research-library/upload"


def test_upload(name, filename, content):
    response = client.post(
        url,
        headers=headers,
        data={"title": "Validation Test"},
        files={
            "file": (filename, content, "application/pdf")
        }
    )

    print(f"\n--- {name} ---")
    print("Status:", response.status_code)
    print("Response:", response.json())


# 1. Wrong file extension
test_upload(
    "Wrong Extension",
    "document.txt",
    b"Some text"
)

# 2. Invalid PDF signature
test_upload(
    "Invalid PDF Signature",
    "document.pdf",
    b"This is not a PDF"
)

# 3. File exceeding 25 MB
test_upload(
    "File Exceeds 25 MB",
    "large.pdf",
    b"%PDF-" + b"A" * (25 * 1024 * 1024)
)

# 4. Empty file
test_upload(
    "Empty File",
    "empty.pdf",
    b""
)