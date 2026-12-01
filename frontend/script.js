const API_URL = "http://127.0.0.1:8000";

// =========================================================
// GET HTML ELEMENTS
// =========================================================

const fileInput = document.getElementById("fileInput");
const uploadArea = document.getElementById("uploadArea");
const uploadBtn = document.getElementById("uploadBtn");
const deleteBtn = document.getElementById("deleteBtn");
const fileInfo = document.getElementById("fileInfo");
const uploadMessage = document.getElementById("uploadMessage");

const questionInput = document.getElementById("questionInput");
const askBtn = document.getElementById("askBtn");
const chatBox = document.getElementById("chatBox");

let selectedFile = null;
let documentUploaded = false;


// =========================================================
// FILE SELECTION
// =========================================================

if (uploadArea && fileInput) {
    uploadArea.addEventListener("click", () => {
        fileInput.click();
    });
}

if (fileInput) {
    fileInput.addEventListener("change", () => {
        if (fileInput.files.length > 0) {
            handleSelectedFile(fileInput.files[0]);
        }
    });
}


// =========================================================
// HANDLE SELECTED FILE
// =========================================================

function handleSelectedFile(file) {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        showUploadMessage("❌ Please select a PDF file.", "red");
        return;
    }

    selectedFile = file;

    if (fileInfo) {
        fileInfo.innerHTML =
            `📄 Selected: <strong>${escapeHTML(file.name)}</strong>`;
    }

    if (uploadBtn) {
        uploadBtn.disabled = false;
        uploadBtn.textContent = "Upload & Process";
    }

    showUploadMessage("", "");
}


// =========================================================
// DRAG AND DROP
// =========================================================

if (uploadArea) {

    uploadArea.addEventListener("dragover", (event) => {
        event.preventDefault();
        uploadArea.classList.add("dragging");
    });

    uploadArea.addEventListener("dragleave", () => {
        uploadArea.classList.remove("dragging");
    });

    uploadArea.addEventListener("drop", (event) => {
        event.preventDefault();
        uploadArea.classList.remove("dragging");

        const files = event.dataTransfer.files;

        if (files.length > 0) {
            handleSelectedFile(files[0]);
        }
    });
}


// =========================================================
// UPLOAD DOCUMENT
// =========================================================

if (uploadBtn) {
    uploadBtn.addEventListener("click", uploadDocument);
}

async function uploadDocument() {

    if (!selectedFile) {
        showUploadMessage(
            "❌ Please select a PDF document first.",
            "red"
        );
        return;
    }

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";

    showUploadMessage(
        "⏳ Uploading document...",
        "#38bdf8"
    );

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {

        const response = await fetch(
            `${API_URL}/upload`,
            {
                method: "POST",
                body: formData
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Upload failed."
            );
        }

        documentUploaded = true;

        // Show uploaded filename
        if (fileInfo) {
            fileInfo.innerHTML =
                `📄 Active Document: <strong>${escapeHTML(data.filename)}</strong>`;
        }

        showUploadMessage(
            "✅ Uploaded successfully! Your document is ready for AI analysis.",
            "#22c55e"
        );

        uploadBtn.textContent = "Uploaded Successfully";

        if (deleteBtn) {
            deleteBtn.style.display = "block";
        }

        addMessage(
            `📄 ${data.filename} has been uploaded successfully. You can now ask questions about it.`,
            "bot"
        );

    } catch (error) {

        documentUploaded = false;

        showUploadMessage(
            `❌ ${getFriendlyError(error)}`,
            "#ef4444"
        );

        uploadBtn.textContent = "Upload & Process";
        uploadBtn.disabled = false;
    }
}


// =========================================================
// DELETE DOCUMENT
// =========================================================

if (deleteBtn) {
    deleteBtn.addEventListener("click", deleteDocument);
}

async function deleteDocument() {

    const confirmed = confirm(
        "Do you want to delete the current document?"
    );

    if (!confirmed) return;

    deleteBtn.disabled = true;
    deleteBtn.textContent = "Deleting...";

    try {

        const response = await fetch(
            `${API_URL}/delete-document`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Failed to delete document."
            );
        }

        selectedFile = null;
        documentUploaded = false;

        if (fileInput) {
            fileInput.value = "";
        }

        if (fileInfo) {
            fileInfo.textContent = "No document uploaded";
        }

        showUploadMessage(
            "🗑️ Document deleted successfully. You can upload a new PDF.",
            "#22c55e"
        );

        if (uploadBtn) {
            uploadBtn.textContent = "Upload & Process";
            uploadBtn.disabled = true;
        }

        if (deleteBtn) {
            deleteBtn.style.display = "none";
        }

        addMessage(
            "🗑️ The previous document has been deleted. Please upload a new document.",
            "bot"
        );

    } catch (error) {

        showUploadMessage(
            `❌ ${getFriendlyError(error)}`,
            "#ef4444"
        );

    } finally {

        deleteBtn.disabled = false;
        deleteBtn.textContent = "Delete Document";
    }
}


// =========================================================
// ADD CHAT MESSAGE
// =========================================================

function addMessage(text, sender) {

    if (!chatBox) return null;

    const messageRow = document.createElement("div");

    messageRow.className =
        sender === "user"
            ? "message-row user-row"
            : "message-row bot-row";

    const avatar = document.createElement("div");

    avatar.className = "avatar";

    avatar.textContent =
        sender === "user" ? "YOU" : "AI";

    const message = document.createElement("div");

    message.className =
        sender === "user"
            ? "chat-message user-message"
            : "chat-message bot-message";

    message.textContent = text;

    messageRow.appendChild(avatar);
    messageRow.appendChild(message);

    chatBox.appendChild(messageRow);

    scrollChatToBottom();

    return message;
}


// =========================================================
// ASK QUESTION
// =========================================================

if (askBtn) {
    askBtn.addEventListener("click", askQuestion);
}

async function askQuestion() {

    const question = questionInput.value.trim();

    if (!question) return;

    if (!documentUploaded) {
        addMessage(
            "⚠️ Please upload a document first.",
            "bot"
        );
        return;
    }

    addMessage(question, "user");

    questionInput.value = "";
    questionInput.disabled = true;
    askBtn.disabled = true;
    askBtn.textContent = "Thinking...";

    const loadingMessage = addMessage(
        "🤖 SteelSentinel AI is analyzing your document...",
        "bot"
    );

    try {

        const response = await fetch(
            `${API_URL}/ask`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    question: question
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "Unable to get an answer."
            );
        }

        loadingMessage.textContent =
            typeof data.answer === "string"
                ? data.answer
                : JSON.stringify(data.answer);

    } catch (error) {

        loadingMessage.textContent =
            `❌ ${getFriendlyError(error)}`;

    } finally {

        questionInput.disabled = false;
        askBtn.disabled = false;
        askBtn.textContent = "Ask AI";

        questionInput.focus();

        scrollChatToBottom();
    }
}


// =========================================================
// ENTER KEY
// =========================================================

if (questionInput) {

    questionInput.addEventListener(
        "keydown",
        (event) => {

            if (
                event.key === "Enter" &&
                !event.shiftKey
            ) {
                event.preventDefault();
                askQuestion();
            }
        }
    );
}


// =========================================================
// SHOW UPLOAD MESSAGE
// =========================================================

function showUploadMessage(message, color) {

    if (!uploadMessage) return;

    uploadMessage.textContent = message;

    if (color) {
        uploadMessage.style.color = color;
    }
}


// =========================================================
// SCROLL CHAT
// =========================================================

function scrollChatToBottom() {

    if (chatBox) {
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}


// =========================================================
// ERROR HANDLER
// =========================================================

function getFriendlyError(error) {

    const errorMessage =
        error.message || String(error);

    if (errorMessage.includes("Failed to fetch")) {
        return "Cannot connect to backend. Make sure the FastAPI server is running.";
    }

    if (
        errorMessage.includes("429") ||
        errorMessage.includes("RESOURCE_EXHAUSTED")
    ) {
        return "AI service is temporarily busy. Please wait and try again.";
    }

    return errorMessage;
}


// =========================================================
// ESCAPE HTML
// =========================================================

function escapeHTML(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}


// =========================================================
// LOAD CURRENT DOCUMENT ON PAGE OPEN
// =========================================================

async function loadCurrentDocument() {

    try {

        const response = await fetch(
            `${API_URL}/document`
        );

        const data = await response.json();

        if (data.uploaded) {

            documentUploaded = true;

            if (fileInfo) {
                fileInfo.innerHTML =
                    `📄 Active Document: <strong>${escapeHTML(data.filename)}</strong>`;
            }

            showUploadMessage(
                "✅ Document is uploaded and ready.",
                "#22c55e"
            );

            if (uploadBtn) {
                uploadBtn.textContent = "Document Uploaded";
            }

            if (deleteBtn) {
                deleteBtn.style.display = "block";
            }

        } else {

            documentUploaded = false;

            if (fileInfo) {
                fileInfo.textContent = "No document uploaded";
            }

            if (uploadBtn) {
                uploadBtn.disabled = true;
            }

            if (deleteBtn) {
                deleteBtn.style.display = "none";
            }
        }

    } catch (error) {

        console.log(
            "Could not check document status:",
            error
        );
    }
}


// =========================================================
// INITIALIZE
// =========================================================

function initializeApp() {

    if (uploadBtn) {
        uploadBtn.disabled = true;
    }

    if (deleteBtn) {
        deleteBtn.style.display = "none";
    }

    loadCurrentDocument();

    console.log(
        "SteelSentinel AI initialized successfully!"
    );
}

initializeApp();