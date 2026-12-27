# CareerTrack AI – Smart Job Application Tracker

CareerTrack AI is a full-stack web application designed to help job seekers manage job applications, track progress, organize reminders, analyze resume skills, and generate ATS-friendly resumes.

## Features

- **User Authentication:** Secure registration and login using JWT authentication.
- **Job Application Management:** Add, view, update, and manage job applications.
- **Dashboard:** Monitor application statistics and summaries.
- **Reminders:** Track upcoming job application reminders.
- **Resume Skill Analyzer:** Compare candidate skills against job descriptions, identify matching and missing skills, and calculate a skill-match percentage.
- **ATS-Friendly Resume Generator:** Generate structured, professional resumes designed to be readable by Applicant Tracking Systems (ATS).
- **Try Demo:** Explore a guest dashboard and resume tools with fictional sample data, without creating an account.
- **Docker Support:** Run the frontend, backend, and MySQL database using Docker Compose.

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS
- Axios

### Backend
- Python
- FastAPI
- SQLAlchemy
- JWT Authentication
- Pydantic

### Database
- MySQL 8

### DevOps
- Docker
- Docker Compose
- Nginx

## Resume Skill Analyzer

The analyzer uses Python-based rule-driven skill extraction and matching.

Features:
- Regular-expression-based skill recognition.
- Skill aliases and canonical skill names.
- Text normalization and case-insensitive matching.
- Matched and missing skill identification.
- Percentage-based skill matching.
- Improvement suggestions.
- Optional PDF and DOCX resume text extraction; uploads are processed in memory, limited to 5 MB, and not saved.
- Scanned/image-only PDFs are unsupported because OCR is not enabled.

Only the selected input method (resume upload or manual skills) is used for each analysis.

Note: The current analyzer uses predefined skill patterns and does not use an LLM or generative AI.

## Try Demo

Select **Try Demo** on the landing page or visit `http://localhost:5173/demo/dashboard`.
The demo is available without an account and uses fictional sample applications and resume details.

- Demo application changes are saved only in this browser under `careertrack-demo-applications`; they are not sent to or stored in the application database.
- Demo dashboard and application-management pages use local sample state and do not call protected user endpoints.
- The sample skill analyzer uses the stateless analyzer endpoints and can compare manually entered skills or an optional PDF/DOCX resume against a job description. Uploaded files are parsed in memory, are limited to 5 MB, and are not stored.
- The demo resume builder renders a local preview. Use **Print / Save as PDF** to save it through the browser; the authenticated PDF endpoint is not made public.
- No demo-specific environment variables or backend authorization changes are required. The analyzer needs the existing backend service to be running.

## ATS-Friendly Resume Generator

CareerTrack AI includes a resume generation feature that helps users create structured, professional resumes.

The goal is to:
- Organize personal and professional information.
- Present education, skills, projects, and experience clearly.
- Generate an ATS-friendly resume format.
- Help job seekers prepare resumes for job applications.

## Project Architecture

```text
CareerTrack-AI/
|
|-- backend/
|   |-- app/
|   |   |-- core/
|   |   |-- database/
|   |   |-- models/
|   |   |-- routes/
|   |   |-- schemas/
|   |   |-- services/
|   |   |-- main.py
|   |-- Dockerfile
|   |-- requirements.txt
|
|-- frontend/
|   |-- public/
|   |-- src/
|   |-- Dockerfile
|   |-- nginx.conf
|   |-- package.json
|
|-- docker-compose.yml
|-- .gitignore
|-- README.md
```

## Run with Docker

### Prerequisites
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/keerthan-777/CareerTrack-AI.git
cd CareerTrack-AI
```

### 2. Create the root `.env` file

```env
MYSQL_ROOT_PASSWORD=your_secure_root_password
MYSQL_DATABASE=careertrack_db
MYSQL_USER=careertrack_user
MYSQL_PASSWORD=your_secure_database_password

SECRET_KEY=your_secure_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

Replace the placeholder values with your own secure credentials. Never commit the actual `.env` file.

### 3. Build and start the application

```bash
docker compose up -d --build
```

### 4. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| Swagger API Docs | http://localhost:8000/docs |

### 5. Stop the application

```bash
docker compose down
```

The named MySQL volume preserves database data when containers are stopped and removed. Avoid `docker compose down -v` unless you intend to delete the database volume.

## Useful Docker Commands

```bash
docker compose ps
docker compose logs
docker compose logs backend
docker compose restart
docker compose build
docker compose down
```

## Future Enhancements

- LLM-powered semantic resume analysis.
- Intelligent job recommendations.
- Job portal integrations.
- Advanced application analytics.
- Cloud deployment.

## Author

**Keerthan S**

GitHub: https://github.com/keerthan-777

Repository: https://github.com/keerthan-777/CareerTrack-AI
