
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    HRFlowable,
    KeepTogether,
    Table,
    TableStyle,
)

from app.services.resume_analyzer import extract_skills


def safe_text(value):
    """
    Escape text before inserting it into ReportLab Paragraph markup.
    Preserve line breaks.
    """
    if value is None:
        return ""

    return escape(str(value)).replace("\n", "<br/>")


def safe_url(value):
    """
    Convert URL objects or strings into safely escaped href values.
    """
    if not value:
        return None

    url = str(value).strip()

    if not url:
        return None

    # Only allow normal web links.
    if not url.startswith(("https://", "http://")):
        return None

    return escape(
        url,
        {
            '"': "&quot;",
            "'": "&#x27;",
        },
    )


def make_link(label, url):
    """
    Create a clickable PDF hyperlink.
    Return None when the URL is missing or invalid.
    """
    href = safe_url(url)

    if not href:
        return None

    return (
        f'<link href="{href}" color="#333333">'
        f"<u>{safe_text(label)}</u>"
        "</link>"
    )


def generate_resume_pdf(resume_data):
    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15.5 * mm,
        leftMargin=15.5 * mm,
        topMargin=15.5 * mm,
        bottomMargin=15.5 * mm,
    )

    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ResumeName",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=18,
            leading=21,
            textColor=colors.HexColor("#171717"),
            alignment=TA_CENTER,
            spaceAfter=3,
        )
    )

    styles.add(
        ParagraphStyle(
            name="Contact",
            parent=styles["Normal"],
            fontSize=8.5,
            leading=10.5,
            textColor=colors.HexColor("#333333"),
            alignment=TA_CENTER,
            spaceAfter=8,
        )
    )

    styles.add(
        ParagraphStyle(
            name="Section",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=13,
            textColor=colors.HexColor("#222222"),
            spaceBefore=7,
            spaceAfter=2,
            keepWithNext=1,
        )
    )

    styles.add(
        ParagraphStyle(
            name="Body",
            parent=styles["Normal"],
            fontSize=9.5,
            leading=12.2,
            textColor=colors.HexColor("#333333"),
            spaceAfter=3,
        )
    )

    styles.add(
        ParagraphStyle(
            name="ResumeBullet",
            parent=styles["Body"],
            leftIndent=12,
            firstLineIndent=0,
            bulletIndent=0,
            bulletFontName="Helvetica",
            bulletFontSize=8,
            spaceAfter=2,
        )
    )

    styles.add(
        ParagraphStyle(
            name="EntryHeading",
            parent=styles["Body"],
            fontSize=9.5,
            leading=12,
            spaceAfter=0,
        )
    )

    styles.add(
        ParagraphStyle(
            name="EntryDate",
            parent=styles["Body"],
            fontSize=8.5,
            leading=11,
            alignment=TA_RIGHT,
            spaceAfter=0,
        )
    )

    styles.add(
        ParagraphStyle(
            name="EntryDetail",
            parent=styles["Body"],
            fontSize=9,
            leading=11.5,
            textColor=colors.HexColor("#444444"),
            spaceAfter=3,
        )
    )

    story = []
    divider_color = colors.HexColor("#777777")

    def add_section_heading(title):
        story.append(
            KeepTogether(
                [
                    Paragraph(title, styles["Section"]),
                    HRFlowable(
                        width="100%",
                        thickness=0.6,
                        color=divider_color,
                        spaceBefore=0,
                        spaceAfter=5,
                    ),
                ]
            )
        )

    def add_bullets(text):
        for line in str(text or "").splitlines() or [str(text or "")]:
            line = line.strip()
            if not line:
                continue
            if line.startswith(("- ", "* ", "• ", "– ", "— ")):
                line = line[2:].strip()
            story.append(
                Paragraph(
                    safe_text(line),
                    styles["ResumeBullet"],
                    bulletText="•",
                )
            )

    def add_aligned_entry(title, detail, date):
        title_text = safe_text(title)
        detail_text = safe_text(detail)
        date_text = safe_text(date)
        left_content = (
            f"<b>{title_text}</b>"
            + (f" <font color='#444444'>| {detail_text}</font>" if detail_text else "")
        )
        story.append(
            Table(
                [[
                    Paragraph(left_content, styles["EntryHeading"]),
                    Paragraph(date_text, styles["EntryDate"]),
                ]],
                colWidths=[document.width * 0.74, document.width * 0.26],
                style=TableStyle(
                    [
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("ALIGN", (1, 0), (1, 0), "RIGHT"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 0),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                        ("TOPPADDING", (0, 0), (-1, -1), 0),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                    ]
                ),
            )
        )

    story.append(
        Paragraph(
            safe_text(resume_data.full_name),
            styles["ResumeName"],
        )
    )

    # Basic contact information
    contact_parts = [
        safe_text(resume_data.email),
        safe_text(resume_data.phone),
        safe_text(resume_data.location),
    ]

    contact = " | ".join(
        part for part in contact_parts if part
    )

    # Optional profile links
    profile_links = []

    linkedin_link = make_link(
        "LinkedIn",
        getattr(resume_data, "linkedin_url", None),
    )

    github_link = make_link(
        "GitHub",
        getattr(resume_data, "github_url", None),
    )

    coding_platform_name = (
        getattr(resume_data, "coding_platform_name", None)
        or "Coding Profile"
    )

    coding_platform_link = make_link(
        coding_platform_name,
        getattr(resume_data, "coding_platform_url", None),
    )

    for link in (
        linkedin_link,
        github_link,
        coding_platform_link,
    ):
        if link:
            profile_links.append(link)

    # Add only links that were actually provided.
    if profile_links:
        contact += "<br/>" + " | ".join(profile_links)

    story.append(
        Paragraph(
            contact,
            styles["Contact"],
        )
    )

    add_section_heading("PROFESSIONAL SUMMARY")

    story.append(
        Paragraph(
            safe_text(resume_data.professional_summary),
            styles["Body"],
        )
    )

    required_skills = extract_skills(
        resume_data.job_description
    )

    actual_skills = list(
        dict.fromkeys(
            skill.strip()
            for skill in resume_data.skills
            if skill and skill.strip()
        )
    )

    skill_lookup = {
        skill.lower(): skill
        for skill in actual_skills
    }

    matching_skills = [
        skill_lookup[skill.lower()]
        for skill in required_skills
        if skill.lower() in skill_lookup
    ]

    matching_lower = {
        skill.lower()
        for skill in matching_skills
    }

    other_skills = [
        skill
        for skill in actual_skills
        if skill.lower() not in matching_lower
    ]

    ordered_skills = matching_skills + other_skills

    add_section_heading("TECHNICAL SKILLS")

    story.append(
        Paragraph(
            safe_text(", ".join(ordered_skills)),
            styles["Body"],
        )
    )

    if resume_data.experience:
        add_section_heading("EXPERIENCE")

        for experience in resume_data.experience:
            add_aligned_entry(
                experience.role,
                experience.company,
                experience.duration,
            )
            add_bullets(experience.description)

    add_section_heading("PROJECTS")

    for project in resume_data.projects:
        add_aligned_entry(project.title, "", "")
        add_bullets(project.description)

        if project.technologies:
            technologies = ", ".join(project.technologies)
            story.append(
                Paragraph(
                    f"<b>Technologies:</b> {safe_text(technologies)}",
                    styles["EntryDetail"],
                )
            )

        project_github = make_link(
            "GitHub Repository",
            getattr(project, "github_url", None),
        )
        if project_github:
            story.append(
                Paragraph(project_github, styles["EntryDetail"])
            )

    add_section_heading("EDUCATION")

    for education in resume_data.education:
        add_aligned_entry(
            education.degree,
            education.institution,
            education.year,
        )
        if education.score:
            story.append(
                Paragraph(
                    safe_text(education.score),
                    styles["EntryDetail"],
                )
            )

    document.build(story)

    buffer.seek(0)

    return buffer
