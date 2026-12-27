import unittest
from io import BytesIO

from docx import Document
from reportlab.pdfgen import canvas

from app.services.resume_parser import (
    ResumeParseError,
    extract_resume_text,
)


def create_pdf(text=None):
    buffer = BytesIO()
    document = canvas.Canvas(buffer)
    if text:
        document.drawString(72, 760, text)
    document.showPage()
    document.save()
    return buffer.getvalue()


def create_docx():
    buffer = BytesIO()
    document = Document()
    document.add_paragraph("Python and SQL experience")
    table = document.add_table(rows=1, cols=1)
    table.cell(0, 0).text = "FastAPI and React projects"
    document.save(buffer)
    return buffer.getvalue()


class ResumeParserTests(unittest.TestCase):
    def test_extracts_selectable_pdf_text(self):
        text = extract_resume_text(
            "resume.pdf",
            create_pdf("Python SQL FastAPI React"),
        )

        self.assertIn("Python SQL FastAPI React", text)

    def test_extracts_docx_paragraphs_and_table_text(self):
        text = extract_resume_text("resume.docx", create_docx())

        self.assertIn("Python and SQL experience", text)
        self.assertIn("FastAPI and React projects", text)

    def test_rejects_unsupported_file_type(self):
        with self.assertRaisesRegex(ResumeParseError, "PDF or DOCX"):
            extract_resume_text("resume.txt", b"Python")

    def test_identifies_pdf_without_selectable_text(self):
        with self.assertRaisesRegex(ResumeParseError, "OCR is not enabled"):
            extract_resume_text("scanned.pdf", create_pdf())


if __name__ == "__main__":
    unittest.main()
