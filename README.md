# SteelSentinel AI – RAG-Based Document Intelligence

SteelSentinel AI is an AI-powered document intelligence system designed for the steel industry and occupational safety.

It uses **Retrieval-Augmented Generation (RAG)** to retrieve relevant information from uploaded PDF documents and generate context-aware answers.

## Features

- PDF document upload
- Document text extraction
- Text chunking and embedding generation
- Vector storage using ChromaDB
- Semantic search
- AI-powered question answering using Google Gemini
- Source-based responses

## Tech Stack

- Python
- FastAPI
- LangChain
- Google Gemini
- ChromaDB
- HTML
- CSS
- JavaScript

## Project Structure

```text
SteelSentinel-AI/
├── backend/
├── data/
├── docs/
├── frontend/
├── tests/
├── .gitignore
└── README.md
```

## Setup

1. Clone the repository.
2. Install the required dependencies:

```bash
pip install -r backend/requirements.txt
```

3. Create a `.env` file inside the backend folder and add your Google Gemini API key:

```text
GOOGLE_API_KEY=your_api_key
```

4. Start the backend:

```bash
cd backend
uvicorn main:app --reload
```

5. Open the frontend using VS Code Live Server.

## Project Status

Developed as a B.Tech project to explore AI-powered document retrieval and question answering for industrial safety applications.

## Author

Aishwi Nanda