
import re
import unicodedata


# Canonical skill names and their alternative spellings.
# Every alias maps to one standard skill name.

SKILL_ALIASES = {
    "python": [
        "python",
        "python programming",
    ],
    "java": [
        "java",
        "java programming",
    ],
    "javascript": [
        "javascript",
        "java script",
        "js",
    ],
    "typescript": [
        "typescript",
        "type script",
    ],
    "c++": [
        "c++",
        "cpp",
    ],
    "c#": [
        "c#",
        "c sharp",
    ],
    "sql": [
        "sql",
        "structured query language",
    ],
    "mysql": [
        "mysql",
        "my sql",
    ],
    "postgresql": [
        "postgresql",
        "postgres",
        "postgre sql",
    ],
    "mongodb": [
        "mongodb",
        "mongo db",
    ],
    "fastapi": [
        "fastapi",
        "fast api",
    ],
    "flask": [
        "flask",
    ],
    "django": [
        "django",
    ],
    "react": [
        "react",
        "reactjs",
        "react js",
    ],
    "node.js": [
        "node.js",
        "node js",
        "nodejs",
    ],
    "html": [
        "html",
        "html5",
    ],
    "css": [
        "css",
        "css3",
    ],
    "rest api": [
        "rest api",
        "rest apis",
        "restful api",
        "restful apis",
        "rest api development",
    ],
    "git": [
        "git",
        "version control",
    ],
    "github": [
        "github",
        "git hub",
    ],
    "docker": [
        "docker",
        "containerization",
    ],
    "kubernetes": [
        "kubernetes",
        "k8s",
    ],
    "aws": [
        "aws",
        "amazon web services",
    ],
    "azure": [
        "azure",
        "microsoft azure",
    ],
    "machine learning": [
        "machine learning",
        "ml",
    ],
    "deep learning": [
        "deep learning",
        "dl",
    ],
    "natural language processing": [
        "natural language processing",
        "nlp",
        "natural language understanding",
    ],
    "artificial intelligence": [
        "artificial intelligence",
        "ai technology",
    ],
    "data science": [
        "data science",
        "data scientist",
    ],
    "data analysis": [
        "data analysis",
        "data analytics",
        "data analyst",
    ],
    "pandas": [
        "pandas",
        "python pandas",
    ],
    "numpy": [
        "numpy",
        "num py",
    ],
    "scikit-learn": [
        "scikit-learn",
        "scikit learn",
        "sklearn",
    ],
    "tensorflow": [
        "tensorflow",
        "tensor flow",
    ],
    "pytorch": [
        "pytorch",
        "py torch",
    ],
    "power bi": [
        "power bi",
        "powerbi",
    ],
    "tableau": [
        "tableau",
    ],
    "excel": [
        "excel",
        "microsoft excel",
    ],
    "statistics": [
        "statistics",
        "statistical analysis",
    ],
    "data visualization": [
        "data visualization",
        "data visualisation",
    ],
    "generative ai": [
        "generative ai",
        "gen ai",
        "genai",
    ],
    "large language models": [
        "large language models",
        "large language model",
        "llm",
        "llms",
    ],
    "langchain": [
        "langchain",
    ],
    "langgraph": [
        "langgraph",
        "lang graph",
    ],
    "retrieval augmented generation": [
        "retrieval augmented generation",
        "retrieval-augmented generation",
        "rag",
    ],
    "vector databases": [
        "vector databases",
        "vector database",
        "vector db",
        "vector dbs",
    ],
    "faiss": [
        "faiss",
    ],
    "prompt engineering": [
        "prompt engineering",
        "prompt design",
    ],
    "communication": [
        "communication",
        "communication skills",
    ],
    "problem solving": [
        "problem solving",
        "problem-solving",
        "problem solving skills",
    ],
    "agile": [
        "agile",
        "agile methodology",
    ],
    "linux": [
        "linux",
    ],
}


# Keep a list of canonical skill names for compatibility.
SKILL_DATABASE = list(SKILL_ALIASES.keys())


def normalize_text(text: str) -> str:
    """
    Normalize text for consistent skill matching.

    Handles:
    - Uppercase and lowercase
    - Mixed capitalization
    - Caps Lock
    - Extra spaces
    - Hyphens and underscores
    - Unicode variations
    - Common punctuation differences
    """

    if not text:
        return ""

    # Standardize Unicode characters
    text = unicodedata.normalize("NFKC", str(text))

    # Case-insensitive normalization
    text = text.casefold()

    # Standardize hyphens and underscores
    text = re.sub(r"[-_/]+", " ", text)

    # Preserve letters, numbers, C++, C#, and common dots
    text = re.sub(r"[^a-z0-9+#.]+", " ", text)

    # Normalize whitespace
    text = re.sub(r"\s+", " ", text).strip()

    return text


def normalize_skill(skill: str) -> str:
    """
    Normalize an individual skill name.
    """

    return normalize_text(skill)


def build_skill_patterns():
    """
    Build regex patterns for all canonical skills and aliases.

    Word boundaries prevent incorrect matches such as
    'java' being extracted from 'javascript'.
    """

    patterns = []

    for canonical_skill, aliases in SKILL_ALIASES.items():

        for alias in aliases:

            normalized_alias = normalize_skill(alias)

            if not normalized_alias:
                continue

            # Allow flexible spaces between words
            escaped_alias = re.escape(normalized_alias)
            escaped_alias = escaped_alias.replace(r"\ ", r"\s+")

            pattern = re.compile(
                rf"(?<![a-z0-9]){escaped_alias}(?![a-z0-9])",
                re.IGNORECASE
            )

            patterns.append({
                "canonical": canonical_skill,
                "pattern": pattern,
                "length": len(normalized_alias),
            })

    # Prefer longer aliases when overlapping matches exist
    patterns.sort(
        key=lambda item: item["length"],
        reverse=True
    )

    return patterns


SKILL_PATTERNS = build_skill_patterns()


def extract_skills(text: str) -> list[str]:
    """
    Extract recognized skills from any text.

    Supports:
    - Comma-separated skills
    - Space-separated skills
    - Pipe-separated skills
    - Semicolon-separated skills
    - Newline-separated skills
    - Complete pasted resumes
    - Complete pasted job descriptions
    - Abbreviations and aliases
    - Different capitalization styles

    Returns unique canonical skill names.
    """

    if not text:
        return []

    normalized_text = normalize_text(text)

    found_skills = set()

    for item in SKILL_PATTERNS:

        if item["pattern"].search(normalized_text):
            found_skills.add(item["canonical"])

    return sorted(found_skills)


def analyze_resume_skills(
    job_description: str,
    user_skills: list[str]
) -> dict:
    """
    Compare job requirements with the user's actual skills.

    The matching process:
    1. Extract skills from the job description.
    2. Extract skills from user input.
    3. Normalize capitalization and aliases.
    4. Remove duplicate skills.
    5. Calculate the match percentage.
    6. Generate improvement suggestions.

    """

    # Extract required skills from job description
    required_skills = extract_skills(job_description)

    # Support both a list of skills and pasted resume text
    user_text = " ".join(
        str(skill) for skill in user_skills if skill
    )

    actual_skills = set(extract_skills(user_text))

    # Find matched skills
    matched_skills = [
        skill for skill in required_skills
        if skill in actual_skills
    ]

    # Find missing skills
    missing_skills = [
        skill for skill in required_skills
        if skill not in actual_skills
    ]

    # Calculate match percentage
    total_required = len(required_skills)

    match_percentage = (
        round(
            len(matched_skills) / total_required * 100,
            2
        )
        if total_required > 0
        else 0
    )

    # Generate suggestions
    suggestions = []

    if missing_skills:
        suggestions.append(
            "Review the following job-related skills: "
            + ", ".join(missing_skills)
            + ". Include them only if you genuinely have those skills."
        )

        suggestions.append(
            "Highlight relevant projects and practical experience "
            "that demonstrate your matched skills."
        )

    if not required_skills:
        suggestions.append(
            "No recognized technical skills were found in the job "
            "description. Try providing a more detailed description."
        )

    if not actual_skills:
        suggestions.append(
            "No recognized skills were found in your input. "
            "Try entering your skills or pasting your resume text."
        )

    if not missing_skills and required_skills:
        suggestions.append(
            "Great! All recognized required skills are matched. "
            "Make sure your resume demonstrates these skills "
            "through projects or experience."
        )

    return {
        "required_skills": required_skills,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "match_percentage": match_percentage,
        "total_required_skills": total_required,
        "total_matched_skills": len(matched_skills),
        "suggestions": suggestions
    }
