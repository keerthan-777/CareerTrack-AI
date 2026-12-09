
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    HRFlowable,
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
        f'<link href="{href}" color="#2563EB">'
        f"<u>{safe_text(label)}</u>"
        "</link>"
    )


def generate_resume_pdf(resume_data):
    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
    )

    styles = getSampleStyleSheet()

    # Name
    styles.add(
        ParagraphStyle(
            name="ResumeName",
            parent=styles["Title"],
            fontSize=21,
            alignment=TA_CENTER,
            spaceAfter=5,
        )
    )

    # Contact details and profile links
    styles.add(
        ParagraphStyle(
            name="Contact",
            parent=styles["Normal"],
            fontSize=8.5,
            leading=12,
            alignment=TA_CENTER,
            spaceAfter=10,
        )
    )

    # Section headings
    styles.add(
        ParagraphStyle(
            name="Section",
            parent=styles["Heading2"],
            fontSize=12,
            textColor=colors.HexColor("#1F3A5F"),
            spaceBefore=10,
            spaceAfter=5,
        )
    )

    # Main body
    styles.add(
        ParagraphStyle(
            name="Body",
            parent=styles["Normal"],
            fontSize=9.5,
            leading=13,
            spaceAfter=4,
        )
    )

    story = []

    # --------------------------------------------------
    # PERSONAL DETAILS
    # --------------------------------------------------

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

    story.append(
        HRFlowable(
            width="100%",
            thickness=1,
            color=colors.HexColor("#1F3A5F"),
        )
    )

    # --------------------------------------------------
    # PROFESSIONAL SUMMARY
    # --------------------------------------------------

    story.append(
        Paragraph(
            "PROFESSIONAL SUMMARY",
            styles["Section"],
        )
    )

    story.append(
        Paragraph(
            safe_text(resume_data.professional_summary),
            styles["Body"],
        )
    )

    # --------------------------------------------------
    # TECHNICAL SKILLS
    # Prioritize skills recognized in the job description.
    # --------------------------------------------------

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

    story.append(
        Paragraph(
            "TECHNICAL SKILLS",
            styles["Section"],
        )
    )

    story.append(
        Paragraph(
            safe_text(", ".join(ordered_skills)),
            styles["Body"],
        )
    )

    # --------------------------------------------------
    # EDUCATION
    # --------------------------------------------------

    story.append(
        Paragraph(
            "EDUCATION",
            styles["Section"],
        )
    )

    for education in resume_data.education:
        story.append(
            Paragraph(
                f"<b>{safe_text(education.degree)}</b>",
                styles["Body"],
            )
        )

        details = (
            f"{safe_text(education.institution)} | "
            f"{safe_text(education.year)}"
        )

        if education.score:
            details += (
                f" | {safe_text(education.score)}"
            )

        story.append(
            Paragraph(
                details,
                styles["Body"],
            )
        )

    # --------------------------------------------------
    # PROJECTS
    # --------------------------------------------------

    story.append(
        Paragraph(
            "PROJECTS",
            styles["Section"],
        )
    )

    for project in resume_data.projects:
        # Project title
        story.append(
            Paragraph(
                f"<b>{safe_text(project.title)}</b>",
                styles["Body"],
            )
        )

        # Project description
        story.append(
            Paragraph(
                safe_text(project.description),
                styles["Body"],
            )
        )

        # Technologies
        if project.technologies:
            technologies = ", ".join(
                project.technologies
            )

            story.append(
                Paragraph(
                    f"<b>Technologies:</b> "
                    f"{safe_text(technologies)}",
                    styles["Body"],
                )
            )

        # Optional project GitHub repository
        project_github = make_link(
            "GitHub Repository",
            getattr(project, "github_url", None),
        )

        if project_github:
            story.append(
                Paragraph(
                    project_github,
                    styles["Body"],
                )
            )

    # --------------------------------------------------
    # WORK EXPERIENCE
    # --------------------------------------------------

    if resume_data.experience:
        story.append(
            Paragraph(
                "EXPERIENCE",
                styles["Section"],
            )
        )

        for experience in resume_data.experience:
            story.append(
                Paragraph(
                    f"<b>{safe_text(experience.role)}</b> - "
                    f"{safe_text(experience.company)}",
                    styles["Body"],
                )
            )

            story.append(
                Paragraph(
                    safe_text(experience.duration),
                    styles["Body"],
                )
            )

            story.append(
                Paragraph(
                    safe_text(experience.description),
                    styles["Body"],
                )
            )

    # Build PDF
    document.build(story)

    buffer.seek(0)

    return buffer
