from pathlib import Path
from io import BytesIO


def read_txt(file_path: Path) -> str:
    """Read plain text content from a TXT file."""
    return file_path.read_text(encoding="utf-8")


def read_pdf(file_path: Path) -> str:
    """Read text content from a PDF file."""
    import fitz

    with fitz.open(file_path) as pdf:
        return "\n".join(page.get_text("text") for page in pdf)


def read_docx(file_path: Path) -> str:
    """Read text content from a DOCX file."""
    from docx import Document

    document = Document(file_path)
    return "\n".join(paragraph.text for paragraph in document.paragraphs)


def extract_text_from_file_bytes(filename: str, file_bytes: bytes) -> str:
    """Detect file type and extract text from raw bytes."""
    suffix = Path(filename).suffix.lower()

    if suffix == ".txt":
        return file_bytes.decode("utf-8", errors="ignore")

    if suffix == ".pdf":
        import fitz

        with fitz.open(stream=file_bytes, filetype="pdf") as pdf:
            return "\n".join(page.get_text("text") for page in pdf)

    if suffix == ".docx":
        from docx import Document

        document = Document(BytesIO(file_bytes))
        return "\n".join(paragraph.text for paragraph in document.paragraphs)

    raise ValueError(f"Unsupported file type: {suffix or 'unknown'}")
