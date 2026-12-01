import shutil
from pathlib import Path

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException
)

from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from rag import (
    ask_rag,
    reset_vector_database,
    RAW_DIR
)


# =========================================================
# APP
# =========================================================

app = FastAPI(
    title="SteelSentinel AI",
    description=(
        "AI-powered document intelligence "
        "for steel industry and occupational safety"
    ),
    version="1.0.0"
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

# =========================================================
# MODELS
# =========================================================

class QuestionRequest(BaseModel):

    question: str


# =========================================================
# HEALTH CHECK
# =========================================================

@app.get("/")
async def home():

    return {
        "success": True,
        "message": "SteelSentinel AI backend is running!"
    }


# =========================================================
# DOCUMENT STATUS
# =========================================================

@app.get("/document")
async def get_current_document():

    pdf_files = list(
        RAW_DIR.glob("*.pdf")
    )


    if not pdf_files:

        return {
            "uploaded": False,
            "filename": None
        }


    latest_file = max(
        pdf_files,
        key=lambda file: file.stat().st_mtime
    )


    return {
        "uploaded": True,
        "filename": latest_file.name
    }


# =========================================================
# UPLOAD DOCUMENT
# =========================================================

@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):

    if not file.filename:

        raise HTTPException(
            status_code=400,
            detail="No file selected."
        )


    if not file.filename.lower().endswith(
        ".pdf"
    ):

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )


    try:

        # Delete old PDFs
        for old_file in RAW_DIR.glob(
            "*.pdf"
        ):

            old_file.unlink()


        # Reset old vector database
        reset_vector_database()


        # Save new PDF
        file_path = (
            RAW_DIR / file.filename
        )


        with open(
            file_path,
            "wb"
        ) as buffer:

            shutil.copyfileobj(
                file.file,
                buffer
            )


        return {
            "success": True,
            "message": (
                "Document uploaded successfully!"
            ),
            "filename": file.filename
        }


    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# DELETE DOCUMENT
# =========================================================

@app.delete("/delete-document")
async def delete_document():

    try:

        files_deleted = 0


        for pdf_file in RAW_DIR.glob(
            "*.pdf"
        ):

            pdf_file.unlink()

            files_deleted += 1


        reset_vector_database()


        return {
            "success": True,
            "message": (
                "Document deleted successfully."
            ),
            "files_deleted": files_deleted
        }


    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )


# =========================================================
# ASK QUESTION
# =========================================================

@app.post("/ask")
async def ask_question(
    request: QuestionRequest
):

    try:

        question = request.question.strip()


        if not question:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Please enter a question."
                )
            )


        result = ask_rag(
            question
        )


        return {
            "success": True,
            "question": question,
            "answer": result["answer"],
            "sources": result["sources"]
        }


    except HTTPException:

        raise


    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=str(error)
        )