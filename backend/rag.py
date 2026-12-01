import os
import shutil
from pathlib import Path

from dotenv import load_dotenv
from pypdf import PdfReader

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_google_genai import (
    GoogleGenerativeAIEmbeddings,
    ChatGoogleGenerativeAI
)


# =========================================================
# ENVIRONMENT
# =========================================================

BASE_DIR = Path(__file__).resolve().parent

# Load backend/.env specifically
load_dotenv(BASE_DIR / ".env")

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

if not GOOGLE_API_KEY:
    raise ValueError(
        "GOOGLE_API_KEY is missing. Check your backend .env file."
    )


# =========================================================
# PATHS
# =========================================================

RAW_DIR = BASE_DIR / "data" / "raw"
VECTOR_DIR = BASE_DIR / "data" / "chroma"

RAW_DIR.mkdir(parents=True, exist_ok=True)
VECTOR_DIR.mkdir(parents=True, exist_ok=True)


# =========================================================
# GLOBAL VECTOR STORE
# =========================================================

vectorstore = None


# =========================================================
# RESET VECTOR DATABASE
# =========================================================

def reset_vector_database():

    global vectorstore

    print("Resetting vector database...")

    vectorstore = None

    if VECTOR_DIR.exists():

        shutil.rmtree(
            VECTOR_DIR,
            ignore_errors=True
        )

    VECTOR_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    print("Vector database reset successfully!")


# =========================================================
# LOAD PDF WITH PAGE METADATA
# =========================================================

def load_documents():

    documents = []

    pdf_files = list(
        RAW_DIR.glob("*.pdf")
    )

    if not pdf_files:

        return []


    for pdf_file in pdf_files:

        print(
            f"Reading document: {pdf_file.name}"
        )

        try:

            reader = PdfReader(
                str(pdf_file)
            )


            for page_number, page in enumerate(
                reader.pages,
                start=1
            ):

                page_text = page.extract_text()


                if page_text and page_text.strip():

                    documents.append(
                        {
                            "text": page_text,
                            "source": pdf_file.name,
                            "page": page_number
                        }
                    )


        except Exception as error:

            print(
                f"Error reading {pdf_file.name}: {error}"
            )


    return documents


# =========================================================
# CREATE VECTOR DATABASE
# =========================================================

def create_vector_database():

    global vectorstore


    if vectorstore is not None:

        return vectorstore


    print("Creating vector database...")


    documents = load_documents()


    if not documents:

        return None


    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1200,
        chunk_overlap=250
    )


    texts = []
    metadatas = []


    for document in documents:

        chunks = text_splitter.split_text(
            document["text"]
        )


        for chunk in chunks:

            texts.append(chunk)

            metadatas.append(
                {
                    "source": document["source"],
                    "page": document["page"]
                }
            )


    if not texts:

        return None


    print(
        f"Creating embeddings for {len(texts)} chunks..."
    )


    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001",
        google_api_key=GOOGLE_API_KEY
    )


    vectorstore = Chroma.from_texts(
        texts=texts,
        embedding=embeddings,
        metadatas=metadatas,
        persist_directory=str(VECTOR_DIR)
    )


    print(
        "Vector database created successfully!"
    )


    return vectorstore


# =========================================================
# ASK RAG
# =========================================================

def ask_rag(question: str):

    try:

        vector_db = create_vector_database()


        if vector_db is None:

            return {
                "answer": (
                    "No document has been uploaded yet. "
                    "Please upload a PDF first."
                ),
                "sources": []
            }


        print(
            f"Searching for: {question}"
        )


        results = vector_db.similarity_search(
            question,
            k=10
        )


        if not results:

            return {
                "answer": (
                    "I could not find this information "
                    "in the uploaded document."
                ),
                "sources": []
            }


        context_parts = []
        sources = []


        for index, result in enumerate(
            results,
            start=1
        ):

            source = result.metadata.get(
                "source",
                "Unknown document"
            )

            page = result.metadata.get(
                "page",
                "Unknown"
            )


            source_data = {
                "source": source,
                "page": page
            }


            if source_data not in sources:

                sources.append(
                    source_data
                )


            context_parts.append(
                f"""
--- EXCERPT {index} ---
SOURCE: {source}
PAGE: {page}

{result.page_content}
"""
            )


        context = "\n".join(
            context_parts
        )


        llm = ChatGoogleGenerativeAI(
            model="gemini-3.6-flash",
            google_api_key=GOOGLE_API_KEY,
            temperature=0.2
        )


        prompt = f"""
You are SteelSentinel AI, an AI assistant for the
steel industry and industrial safety documents.

Answer ONLY using the provided document excerpts.

RULES:
- Combine information from multiple excerpts when needed.
- Do not invent information.
- If the information is genuinely unavailable, say exactly:
"I could not find this information in the uploaded document."
- Give direct, clear and well-structured answers.
- Use headings and bullet points when useful.

DOCUMENT EXCERPTS:
{context}

USER QUESTION:
{question}
"""


        response = llm.invoke(prompt)


        if isinstance(
            response.content,
            str
        ):

            answer = response.content


        elif isinstance(
            response.content,
            list
        ):

            answer_parts = []


            for item in response.content:

                if (
                    isinstance(item, dict)
                    and item.get("type") == "text"
                ):

                    text = item.get(
                        "text",
                        ""
                    )

                    if text:

                        answer_parts.append(
                            text
                        )


            answer = "\n".join(
                answer_parts
            )


        else:

            answer = str(
                response.content
            )


        return {
            "answer": answer,
            "sources": sources
        }


    except Exception as error:

        print(
            f"RAG ERROR: {error}"
        )

        raise Exception(
            f"RAG error: {str(error)}"
        )