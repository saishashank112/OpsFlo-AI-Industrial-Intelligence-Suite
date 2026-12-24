"""Unit tests for Task 4 extraction, chunking, metadata, sanitization, and embeddings."""

import pytest

from app.core.exceptions import AppException
from app.modules.rag_assistant.embedding_service import EmbeddingService
from app.modules.rag_assistant.metadata_builder import build_chunk_metadata
from app.modules.rag_assistant.schemas import DocumentFileType, ExtractedPage
from app.modules.rag_assistant.text_chunker import (
    chunk_document_pages,
    split_text_with_overlap,
)
from app.modules.rag_assistant.text_extractor import (
    compute_sha256,
    extract_document_pages,
    sanitize_filename,
    validate_upload,
)
from app.providers.embedding_provider import (
    EmbeddingProvider,
    EmbeddingProviderError,
)


def make_minimal_pdf(text_lines: list[str]) -> bytes:
    """Create a real, valid, minimal single-page PDF containing selectable text."""
    escaped = " Tj T* ".join(
        "(" + line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)") + ")"
        for line in text_lines
    )
    stream = f"BT /F1 12 Tf 72 720 Td 16 TL {escaped} Tj ET"
    objects = [
        "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n",
        "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
        f"5 0 obj << /Length {len(stream.encode('latin-1'))} >> stream\n{stream}\nendstream endobj\n",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(out))
        out.extend(obj.encode("latin-1"))
    xref_start = len(out)
    out.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    out.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.extend(f"{off:010d} 00000 n \n".encode("latin-1"))
    out.extend(
        f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_start}\n%%EOF\n".encode(
            "latin-1"
        )
    )
    return bytes(out)


class StubEmbeddingProvider(EmbeddingProvider):
    def __init__(self, vectors=None, error=None):
        self.vectors = vectors
        self.error = error

    def embed_texts(self, texts):
        if self.error:
            raise self.error
        return self.vectors if self.vectors is not None else [[0.1, 0.2, 0.3] for _ in texts]

    def health_check(self):
        return {"status": "configured", "message": "stub"}


def test_sanitize_filename_blocks_path_traversal() -> None:
    assert sanitize_filename("../../etc/passwd.txt") == "passwd.txt"
    assert sanitize_filename(r"C:\Windows\System32\manual (v2)!.pdf") == "manual_v2_.pdf"
    assert ".." not in sanitize_filename("..//..//secret.txt")


def test_sha256_hash_is_deterministic_for_duplicate_detection() -> None:
    assert compute_sha256(b"motor manual") == compute_sha256(b"motor manual")
    assert compute_sha256(b"motor manual") != compute_sha256(b"motor manual v2")


def test_validate_upload_rejects_bad_extensions_empty_oversize_and_spoofed_content() -> None:
    with pytest.raises(AppException) as exc:
        validate_upload("malware.exe", b"hello world", 1024)
    assert exc.value.status_code == 415

    with pytest.raises(AppException) as exc:
        validate_upload("empty.txt", b"", 1024)
    assert exc.value.status_code == 400

    with pytest.raises(AppException) as exc:
        validate_upload("big.txt", b"x" * 200, 100)
    assert exc.value.status_code == 413

    with pytest.raises(AppException) as exc:
        validate_upload("fake.pdf", b"not actually a pdf", 1024)
    assert exc.value.status_code == 415

    with pytest.raises(AppException) as exc:
        validate_upload("binary.txt", b"hello\x00world", 1024)
    assert exc.value.status_code == 415


def test_txt_extraction_and_invalid_utf8_encoding() -> None:
    pages, total_pages = extract_document_pages(
        "Motor bearing temperature check — 85°C normal limit.".encode("utf-8"),
        DocumentFileType.TXT,
    )
    assert total_pages == 1
    assert pages[0].page_number is None
    assert "85°C" in pages[0].text

    with pytest.raises(AppException) as exc:
        extract_document_pages(b"\xff\xfe\xfa\xfb", DocumentFileType.TXT)
    assert exc.value.code == "INVALID_ENCODING"


def test_pdf_extraction_corrupted_and_blank_scanned_pdf() -> None:
    valid_pdf = make_minimal_pdf(["Motor overheating inspection checklist page one."])
    pages, total = extract_document_pages(valid_pdf, DocumentFileType.PDF)
    assert total == 1
    assert pages[0].page_number == 1
    assert "overheating" in pages[0].text.lower()

    with pytest.raises(AppException) as exc:
        extract_document_pages(b"%PDF-1.4 corrupted garbage data", DocumentFileType.PDF)
    assert exc.value.code == "CORRUPTED_PDF"

    blank_pdf = make_minimal_pdf([""])
    with pytest.raises(AppException) as exc:
        extract_document_pages(blank_pdf, DocumentFileType.PDF)
    assert exc.value.code == "OCR_NOT_SUPPORTED"


def test_chunker_preserves_overlap_page_metadata_and_stable_ids() -> None:
    long_p1 = " ".join(f"Sentence {i} checks motor cooling fan airflow." for i in range(1, 18))
    long_p2 = "Page two verifies conveyor belt alignment and tension limits."
    pages = [
        ExtractedPage(page_number=1, text=long_p1),
        ExtractedPage(page_number=2, text=long_p2),
    ]

    chunks = chunk_document_pages(
        document_id="doc-123",
        filename="motor.pdf",
        source_type=DocumentFileType.PDF,
        pages=pages,
        chunk_size=260,
        chunk_overlap=50,
    )
    assert len(chunks) >= 3
    assert chunks[0].chunk_id == "doc-123_chunk_0000"
    assert all(c.text.strip() for c in chunks)
    # Page 2 must never be merged with page 1
    assert chunks[-1].page_number == 2
    assert "Page two" in chunks[-1].text

    meta = build_chunk_metadata(chunks[0])
    assert all(isinstance(v, (str, int, float, bool)) for v in meta.values())
    assert meta["page_number"] == 1


def test_chunker_rejects_overlap_greater_than_or_equal_to_size() -> None:
    with pytest.raises(ValueError):
        split_text_with_overlap("Some sample text here.", chunk_size=100, chunk_overlap=100)


def test_embedding_service_validates_count_emptiness_and_dimensions() -> None:
    ok = EmbeddingService(StubEmbeddingProvider()).embed_chunks(["a", "b"])
    assert len(ok) == 2

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(StubEmbeddingProvider(vectors=[[0.1, 0.2]])).embed_chunks(["a", "b"])

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(StubEmbeddingProvider(vectors=[[]])).embed_chunks(["a"])

    with pytest.raises(EmbeddingProviderError):
        EmbeddingService(
            StubEmbeddingProvider(vectors=[[0.1, 0.2], [0.1, 0.2, 0.3]])
        ).embed_chunks(["a", "b"])
