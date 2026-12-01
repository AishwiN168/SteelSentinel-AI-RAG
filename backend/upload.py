from pathlib import Path
import shutil

UPLOAD_DIR = Path("data/raw")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def process_document(file_path: str):
    """
    Process an uploaded document.
    Currently saves the document and returns basic information.
    RAG processing will be connected here later.
    """

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(f"File not found: {file_path}")

    file_size = path.stat().st_size

    return {
        "status": "processed",
        "filename": path.name,
        "size": file_size,
        "message": "Document is ready for RAG processing."
    }