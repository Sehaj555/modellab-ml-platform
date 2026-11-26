from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

# Replace this with a valid JWT access token
TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI5IiwiZXhwIjoxNzk1NjQ3ODY0fQ.ybpiPqVvuWwwa3m6So7baDOXhJ8Rp0W-iI_36WPivmQ"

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