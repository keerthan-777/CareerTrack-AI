from app.services.resume_analyzer import (
    normalize_skill,
    extract_skills,
    analyze_resume_skills
)

print("TEST 1: Capitalization")

print(normalize_skill("PYTHON"))
print(normalize_skill("PyThOn"))
print(normalize_skill("python"))


print("\nTEST 2: Skill extraction")

text = """
I have experience in PYTHON, SQL, Pandas,
NumPy, LLM, RAG and NLP.
"""

print(extract_skills(text))


print("\nTEST 3: Complete resume text")

resume_text = """
Developed AI applications using Python and FastAPI.
Built a chatbot using LangChain and RAG.
Worked with machine learning, Pandas and NumPy.
"""

print(extract_skills(resume_text))


print("\nTEST 4: ATS analysis")

job_description = """
We require Python, SQL, Machine Learning,
Large Language Models, Retrieval-Augmented Generation,
FastAPI, Docker and AWS.
"""

user_skills = [
    "PYTHON",
    "sql",
    "ML",
    "llm",
    "RAG",
    "fastapi"
]

result = analyze_resume_skills(
    job_description,
    user_skills
)

print(result)