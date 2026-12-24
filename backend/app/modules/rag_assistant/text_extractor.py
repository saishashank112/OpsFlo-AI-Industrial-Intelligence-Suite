"""Document validation, sanitization, hashing, and PDF/TXT text extraction."""

import hashlib
import io
import re
from pathlib import Path
from typing import List, Tuple

from fastapi import status

from app.core.exceptions import AppException
from app.modules.rag_assistant.schemas import DocumentFileType, ExtractedPage

ALLOWED_EXTENSIONS = {".pdf": DocumentFileType.PDF, ".txt": DocumentFileType.TXT}
PDF_MAGIC_BYTES = b"%PDF-"
MIN_MEANINGFUL_TEXT_CHARS = 10


def sanitize_filename(raw_filename: str) -> str:
    """Strip directory paths and unsafe characters while keeping a readable filename."""
    # Guard against both POSIX and Windows path separators (no path traversal)
    base = raw_filename.replace("\\", "/").split("/")[-1].strip()
    if not base:
        return "document"
    cleaned = re.sub(r"[^A-Za-z0-9._\- ]+", "_", base)
    cleaned = re.sub(r"[\s_]+", "_", cleaned).strip("._")
    return cleaned[:150] or "document"


def compute_sha256(content: bytes) -> str:
    """Compute SHA-256 hex digest of raw uploaded bytes for duplicate detection."""
    return hashlib.sha256(content).hexdigest()


def normalize_text(text: str) -> str:
    """Normalize line endings, remove control characters (except newlines/tabs), and trim."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # Remove non-printable ASCII control chars except \t (0x09) and \n (0x0a)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def validate_upload(
    filename: str,
    content: bytes,
    max_size_bytes: int,
) -> Tuple[str, str, DocumentFileType]:
    """Validate file size, extension, and actual byte content (never trust filename alone)."""
    if not filename or not filename.strip():
        raise AppException(
            "Uploaded file must have a valid filename.",
            code="INVALID_FILENAME",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    safe_name = sanitize_filename(filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise AppException(
            "Unsupported file type. Only PDF (.pdf) and plain text (.txt) files are accepted.",
            code="UNSUPPORTED_FILE_TYPE",
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        )

    if len(content) == 0:
        raise AppException(
            "Uploaded file is empty.",
            code="EMPTY_DOCUMENT",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if len(content) > max_size_bytes:
        max_mb = max_size_bytes / (1024 * 1024)
        raise AppException(
            f"Uploaded file exceeds the maximum allowed size of {max_mb:.0f} MB.",
            code="FILE_TOO_LARGE",
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
        )

    file_type = ALLOWED_EXTENSIONS[ext]
    if file_type == DocumentFileType.PDF:
        if not content.startswith(PDF_MAGIC_BYTES):
            raise AppException(
                "File content does not match a valid PDF document header.",
                code="INVALID_FILE_CONTENT",
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            )
    else:
        if b"\x00" in content:
            raise AppException(
                "File content contains binary null bytes and is not a valid UTF-8 text file.",
                code="INVALID_FILE_CONTENT",
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            )

    original_display = filename.replace("\\", "/").split("/")[-1].strip() or safe_name
    return original_display[:200], safe_name, file_type


def extract_txt_pages(content: bytes) -> List[ExtractedPage]:
    """Decode UTF-8 text strictly and reject empty or invalid-encoding content."""
    try:
        decoded = content.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise AppException(
            "TXT file could not be decoded as valid UTF-8 text.",
            code="INVALID_ENCODING",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        ) from exc

    cleaned = normalize_text(decoded)
    if len(cleaned) < MIN_MEANINGFUL_TEXT_CHARS:
        raise AppException(
            "Document contains insufficient extractable text.",
            code="EMPTY_DOCUMENT",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        )
    return [ExtractedPage(page_number=None, text=cleaned)]


def extract_pdf_pages(content: bytes) -> Tuple[List[ExtractedPage], int]:
    """Extract PDF text page by page using pypdf, preserving page numbers."""
    try:
        from pypdf import PdfReader
        from pypdf.errors import PdfReadError
    except ImportError as exc:
        raise AppException(
            "PDF extraction library (pypdf) is not installed.",
            code="DEPENDENCY_MISSING",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        ) from exc

    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            raise AppException(
                "Encrypted or password-protected PDF files are not supported.",
                code="ENCRYPTED_PDF",
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            )
        total_pages = len(reader.pages)
    except AppException:
        raise
    except (PdfReadError, Exception) as exc:
        raise AppException(
            "PDF file is corrupted or unreadable.",
            code="CORRUPTED_PDF",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        ) from exc

    if total_pages == 0:
        raise AppException(
            "PDF document contains no pages.",
            code="EMPTY_DOCUMENT",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        )

    pages: List[ExtractedPage] = []
    total_chars = 0
    for idx, page in enumerate(reader.pages, start=1):
        try:
            raw_text = page.extract_text() or ""
        except Exception as exc:
            raise AppException(
                f"Failed to extract text from PDF page {idx}.",
                code="PDF_EXTRACTION_ERROR",
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            ) from exc
        cleaned = normalize_text(raw_text)
        if cleaned:
            total_chars += len(cleaned)
            pages.append(ExtractedPage(page_number=idx, text=cleaned))

    if total_chars < MIN_MEANINGFUL_TEXT_CHARS:
        raise AppException(
            "No extractable text found in PDF. Image-only scanned PDFs require OCR, "
            "which is not supported in Phase 6.",
            code="OCR_NOT_SUPPORTED",
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        )

    return pages, total_pages


def extract_document_pages(
    content: bytes, file_type: DocumentFileType
) -> Tuple[List[ExtractedPage], int]:
    """Dispatch extraction by validated file type. Returns (pages, total_pages)."""
    if file_type == DocumentFileType.PDF:
        return extract_pdf_pages(content)
    pages = extract_txt_pages(content)
    return pages, 1
