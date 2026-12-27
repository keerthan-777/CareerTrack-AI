from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, LargeZipFile, ZipFile

from docx import Document
from docx.opc.exceptions import PackageNotFoundError
from lxml.etree import XMLSyntaxError
from pypdf import PdfReader
from pypdf.errors import PdfReadError


MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_DOCX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024
MAX_DOCX_PARTS = 1000


class ResumeParseError(ValueError):
    pass


def _extract_pdf_text(content):
    if b"%PDF-" not in content[:1024]:
        raise ResumeParseError("The selected file is not a valid PDF.")

    try:
        reader = PdfReader(BytesIO(content))
        if reader.is_encrypted:
            raise ResumeParseError(
                "Password-protected PDFs are not supported. Upload an unlocked PDF."
            )
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
    except (PdfReadError, EOFError, OSError, ValueError) as error:
        if isinstance(error, ResumeParseError):
            raise
        raise ResumeParseError(
            "The PDF could not be read. Try exporting it as a text-based PDF."
        ) from error

    if not text.strip():
        raise ResumeParseError(
            "No selectable text was found. Scanned or image-only PDFs are unsupported because OCR is not enabled."
        )

    return text


def _extract_docx_text(content):
    try:
        with ZipFile(BytesIO(content)) as package:
            parts = package.infolist()
            if len(parts) > MAX_DOCX_PARTS or sum(
                part.file_size for part in parts
            ) > MAX_DOCX_UNCOMPRESSED_BYTES:
                raise ResumeParseError(
                    "The DOCX document expands beyond the supported size."
                )
            if "word/document.xml" not in package.namelist():
                raise ResumeParseError("The selected file is not a valid DOCX.")

        document = Document(BytesIO(content))
    except ResumeParseError:
        raise
    except (
        BadZipFile,
        LargeZipFile,
        PackageNotFoundError,
        XMLSyntaxError,
        KeyError,
        OSError,
        ValueError,
    ) as error:
        raise ResumeParseError(
            "The DOCX file could not be read. Try saving it again as a .docx document."
        ) from error

    text_parts = [
        paragraph.text
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    for table in document.tables:
        for row in table.rows:
            for cell in row.cells:
                text_parts.extend(
                    paragraph.text
                    for paragraph in cell.paragraphs
                    if paragraph.text.strip()
                )

    for section in document.sections:
        for part in (section.header, section.footer):
            text_parts.extend(
                paragraph.text
                for paragraph in part.paragraphs
                if paragraph.text.strip()
            )

    text = "\n".join(text_parts)
    if not text.strip():
        raise ResumeParseError("No readable text was found in this DOCX file.")

    return text


def extract_resume_text(filename, content):
    if not filename:
        raise ResumeParseError("Choose a PDF or DOCX resume file.")
    if not content:
        raise ResumeParseError("The selected resume file is empty.")

    extension = Path(filename).suffix.lower()
    if extension not in {".pdf", ".docx"}:
        raise ResumeParseError("Unsupported file type. Upload a PDF or DOCX file.")

    if extension == ".pdf":
        return _extract_pdf_text(content)

    return _extract_docx_text(content)
