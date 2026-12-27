
import { useEffect, useRef, useState } from "react";
import api from "../api/axios";
import {
  FileText,
  Download,
  Search,
  Plus,
  Trash2,
  Loader2,
  FileUp,
  X,
} from "lucide-react";

const MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024;

const createSampleResume = () => ({
  full_name: "Jordan Lee",
  email: "jordan.lee@example.com",
  phone: "+1 (555) 010-2048",
  location: "Austin, TX",
  linkedin_url: "https://www.linkedin.com/in/jordan-lee-demo",
  github_url: "https://github.com/jordan-lee-demo",
  coding_platform_name: "CodeSignal",
  coding_platform_url: "https://codesignal.com",
  professional_summary:
    "Frontend engineer focused on accessible, data-rich web products. Experienced in building reusable React interfaces and partnering with design and backend teams to ship reliable customer experiences.",
  skills: "React, TypeScript, JavaScript, CSS, REST APIs, Git, Node.js, SQL",
  job_description:
    "We are looking for an engineer with React, TypeScript, CSS, REST APIs, Git, and Docker experience. The role partners with product and design teams to build accessible web applications.",
  education: [
    {
      degree: "B.S. Computer Science",
      institution: "Lakeside University",
      year: "2022",
      score: "3.8 GPA",
    },
  ],
  projects: [
    {
      title: "Trailhead — Trip Planning",
      description:
        "Built a responsive trip-planning experience with reusable components, map filters, and accessible keyboard navigation.",
      technologies: "React, TypeScript, CSS",
      github_url: "https://github.com/jordan-lee-demo/trailhead",
    },
  ],
  experience: [
    {
      role: "Frontend Engineer",
      company: "Fieldnote Studio",
      duration: "2022 – Present",
      description:
        "Delivered customer-facing React features, improved shared UI components, and collaborated with product and QA on releases.",
    },
  ],
});

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createResumeFilename(fullName) {
  const safeName = fullName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return `${safeName || "Resume"}_Resume.pdf`;
}

// Convert FastAPI/Pydantic errors into plain text before rendering in React.
function getReadableError(detail, fallback) {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (Array.isArray(detail)) {
    const messages = detail.map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object") {
        return item.msg || item.message || JSON.stringify(item);
      }
      return String(item);
    });
    return messages.filter(Boolean).join(", ") || fallback;
  }

  if (detail && typeof detail === "object") {
    return detail.msg || detail.message || JSON.stringify(detail);
  }

  return fallback;
}

export default function Resume({ demoMode = false }) {
  const [activeTab, setActiveTab] = useState("analyzer");
  const resumePreviewRef = useRef(null);
  const [previewScrollRequest, setPreviewScrollRequest] = useState(0);

  useEffect(() => {
    if (demoMode && previewScrollRequest > 0) {
      resumePreviewRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [demoMode, previewScrollRequest]);

  // ATS Analyzer states
  const [jobDescription, setJobDescription] = useState(
    demoMode ? createSampleResume().job_description : ""
  );
  const [userSkills, setUserSkills] = useState(
    demoMode ? "React, TypeScript, CSS, REST APIs, Git, Node.js" : ""
  );
  const [analysisInputMode, setAnalysisInputMode] = useState("manual");
  const [resumeFile, setResumeFile] = useState(null);
  const [isDraggingResume, setIsDraggingResume] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzerError, setAnalyzerError] = useState("");
  const resumeFileInputRef = useRef(null);

  // Resume states
  const [resume, setResume] = useState(() => demoMode ? createSampleResume() : ({
    full_name: "",
    email: "",
    phone: "",
    location: "",

    // Optional profile links
    linkedin_url: "",
    github_url: "",
    coding_platform_name: "",
    coding_platform_url: "",

    professional_summary: "",
    skills: "",
    job_description: "",

    education: [
      { degree: "", institution: "", year: "", score: "" },
    ],

    projects: [
      {
        title: "",
        description: "",
        technologies: "",
        github_url: "",
      },
    ],

    experience: [],
  }));

  const [generating, setGenerating] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [showResumePreview, setShowResumePreview] = useState(false);

  const selectResumeFile = (file) => {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();
    if (file.size === 0) {
      setResumeFile(null);
      setAnalyzerError("The selected file is empty.");
    } else if (file.size > MAX_RESUME_UPLOAD_BYTES) {
      setResumeFile(null);
      setAnalyzerError("Resume files must be 5 MB or smaller.");
    } else if (!["pdf", "docx"].includes(extension)) {
      setResumeFile(null);
      setAnalyzerError("Unsupported file type. Choose a PDF or DOCX file.");
    } else {
      setResumeFile(file);
      setAnalyzerError("");
    }

    setAnalysis(null);
  };

  const handleResumeFileChange = (e) => {
    selectResumeFile(e.target.files?.[0]);
    e.target.value = "";
  };

  // ATS Resume Analysis
  const analyzeResume = async (e) => {
    e.preventDefault();
    setAnalyzerError("");
    setAnalysis(null);

    const jobDescriptionText = jobDescription.trim();
    if (jobDescriptionText.length < 30) {
      setAnalyzerError("Enter a job description with at least 30 characters.");
      return;
    }

    const skills = userSkills
      .split(/[,;\n]+/)
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (analysisInputMode === "manual" && skills.length === 0) {
      setAnalyzerError("Enter at least one skill to compare with the job description.");
      return;
    }

    if (analysisInputMode === "upload" && !resumeFile) {
      setAnalyzerError("Upload a PDF or DOCX resume before analyzing.");
      return;
    }

    setAnalyzing(true);
    try {
      let response;
      if (analysisInputMode === "upload") {
        const formData = new FormData();
        formData.append("resume_file", resumeFile);
        formData.append("job_description", jobDescriptionText);
        response = await api.post("/resume/analyze-upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          skipAuth: demoMode,
        });
      } else {
        response = await api.post(
          "/resume/analyze",
          {
            job_description: jobDescriptionText,
            user_skills: skills,
          },
          { skipAuth: demoMode }
        );
      }

      setAnalysis(response.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setAnalyzerError(
        getReadableError(
          detail,
          err.response
            ? `Analysis failed with status ${err.response.status}.`
            : err.message || "Unable to analyze resume."
        )
      );
    } finally {
      setAnalyzing(false);
    }
  };

  // Update personal resume fields
  const updateField = (field, value) => {
    setResume((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Update education, project, and experience fields
  const updateListItem = (section, index, field, value) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = (section, item) => {
    setResume((prev) => ({
      ...prev,
      [section]: [...prev[section], item],
    }));
  };

  const removeItem = (section, index) => {
    setResume((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== index),
    }));
  };

  const downloadResumePdf = async () => {
    setDownloadingPdf(true);
    setResumeError("");

    try {
      const payload = {
        ...resume,

        // Convert comma/newline-separated skills into an array
        skills: resume.skills
          .split(/[,;\n]+/)
          .map((skill) => skill.trim())
          .filter(Boolean),

        // Optional profile links
        linkedin_url: resume.linkedin_url.trim() || null,
        github_url: resume.github_url.trim() || null,
        coding_platform_name:
          resume.coding_platform_name.trim() || null,
        coding_platform_url:
          resume.coding_platform_url.trim() || null,

        education: resume.education.map((item) => ({
          ...item,
          score: item.score.trim() || null,
        })),

        projects: resume.projects.map((item) => ({
          title: item.title,
          description: item.description,
          technologies: item.technologies
            .split(/[,;\n]+/)
            .map((tech) => tech.trim())
            .filter(Boolean),
          github_url: item.github_url.trim() || null,
        })),

        experience: resume.experience,
      };

      const response = await api.post(
        "/resume/generate",
        payload,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data], {
          type: "application/pdf",
        })
      );

      const link = document.createElement("a");
      link.href = url;
      link.download = createResumeFilename(resume.full_name);

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err) {
      let message = "Unable to generate resume.";

      if (err.response?.data instanceof Blob) {
        try {
          const errorData = JSON.parse(
            await err.response.data.text()
          );

          message = demoMode && [401, 403].includes(err.response.status)
            ? "Sign in to download a generated resume PDF."
            : getReadableError(
                errorData.detail,
                "Resume generation failed. Check your input."
              );
        } catch {
          message = "Resume generation failed. Check your input.";
        }
      } else {
        message = getReadableError(
          err.response?.data?.detail,
          err.message || "Unable to generate resume. Check your inputs and try again."
        );
      }

      setResumeError(message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Generate a sample preview in demo mode; otherwise download the PDF.
  const generateResume = async (e) => {
    e.preventDefault();

    if (demoMode) {
      setResumeError("");
      setShowResumePreview(true);
      setPreviewScrollRequest((request) => request + 1);
      return;
    }

    setGenerating(true);
    try {
      await downloadResumePdf();
    } finally {
      setGenerating(false);
    }
  };

  const inputClass =
    "resume-input w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none";

  const labelClass =
    "mb-1 block text-sm font-medium text-gray-700";

  const resumeProfileLinks = [
    resume.linkedin_url,
    resume.github_url,
    resume.coding_platform_url,
  ].filter(Boolean);

  return (
    <div className={`resume-center-page min-h-screen p-4 md:p-8${demoMode ? " demo-resume-page" : ""}`}>
      <div className="mx-auto max-w-6xl">

        {/* Page Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Resume Center
          </h1>
          <p className="mt-2 text-gray-500">
            Analyze your skills and generate ATS-friendly resumes.
          </p>
          {demoMode && (
            <p className="resume-demo-note mt-2 text-sm">
              Sample resume data is prefilled. Analyzer input is processed without an account; preview data stays in this browser.
            </p>
          )}
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("analyzer")}
            className={`rounded-lg px-5 py-3 font-medium ${
              activeTab === "analyzer"
                ? "resume-tab-active"
                : "border bg-white text-gray-600"
            }`}
          >
            <Search className="mr-2 inline" size={18} />
            ATS Analyzer
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("builder")}
            className={`rounded-lg px-5 py-3 font-medium ${
              activeTab === "builder"
                ? "resume-tab-active"
                : "border bg-white text-gray-600"
            }`}
          >
            <FileText className="mr-2 inline" size={18} />
            Resume Builder
          </button>
        </div>

        {/* ATS ANALYZER */}
        {activeTab === "analyzer" && (
          <div className="ats-analyzer-panel rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-xl font-semibold">
              ATS Resume Analyzer
            </h2>

            <p className="ats-analyzer-intro mb-6 text-sm text-gray-500">
              Estimate how well your resume or listed skills cover a job description.
              {demoMode && " Sample resume and job details are preloaded so you can try it immediately."}
            </p>

            <form
              onSubmit={analyzeResume}
              className="ats-analyzer-form space-y-5"
              noValidate
            >
              <section className="ats-input-section">
                <h3>Resume Input</h3>
                <div className="ats-input-methods" role="group" aria-label="Resume input method">
                  <button
                    type="button"
                    aria-pressed={analysisInputMode === "upload"}
                    className={analysisInputMode === "upload" ? "is-active" : ""}
                    onClick={() => {
                      setAnalysisInputMode("upload");
                      setAnalysis(null);
                      setAnalyzerError("");
                    }}
                  >
                    <FileUp size={17} />
                    Upload Resume
                  </button>
                  <button
                    type="button"
                    aria-pressed={analysisInputMode === "manual"}
                    className={analysisInputMode === "manual" ? "is-active" : ""}
                    onClick={() => {
                      setAnalysisInputMode("manual");
                      setAnalysis(null);
                      setAnalyzerError("");
                    }}
                  >
                    <FileText size={17} />
                    Enter Skills Manually
                  </button>
                </div>
                <p className="ats-input-hint">
                  Only the selected input method is analyzed. Other saved inputs are ignored.
                </p>

                {analysisInputMode === "upload" ? (
                  <div
                    className={`ats-upload-dropzone${isDraggingResume ? " is-dragging" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingResume(true);
                    }}
                    onDragLeave={() => setIsDraggingResume(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingResume(false);
                      selectResumeFile(e.dataTransfer.files?.[0]);
                    }}
                  >
                    <input
                      ref={resumeFileInputRef}
                      className="ats-file-input"
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleResumeFileChange}
                      aria-label="Choose a PDF or DOCX resume"
                    />
                    {resumeFile ? (
                      <div className="ats-selected-file">
                        <FileText size={22} aria-hidden="true" />
                        <div className="ats-selected-file-details">
                          <strong>{resumeFile.name}</strong>
                          <span>{formatFileSize(resumeFile.size)}</span>
                        </div>
                        <button
                          type="button"
                          className="ats-file-action"
                          onClick={() => resumeFileInputRef.current?.click()}
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          className="ats-file-remove"
                          onClick={() => {
                            setResumeFile(null);
                            setAnalyzerError("");
                            setAnalysis(null);
                          }}
                          aria-label="Remove uploaded resume"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <FileUp className="ats-upload-icon" size={30} aria-hidden="true" />
                        <p>Drag and drop your resume here</p>
                        <span>PDF or DOCX, up to 5 MB</span>
                        <button
                          type="button"
                          className="ats-file-action"
                          onClick={() => resumeFileInputRef.current?.click()}
                        >
                          Browse Files
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="ats-manual-skills">
                    <label className={labelClass} htmlFor="ats-user-skills">
                      Your Skills
                    </label>
                    <textarea
                      id="ats-user-skills"
                      className={inputClass}
                      rows="3"
                      placeholder={"Python, SQL, FastAPI\nReact, Machine Learning"}
                      value={userSkills}
                      onChange={(e) => {
                        setUserSkills(e.target.value);
                        setAnalyzerError("");
                      }}
                    />
                    <span>Separate skills with commas, semicolons, or new lines.</span>
                  </div>
                )}
              </section>

              <section className="ats-input-section">
                <label className={labelClass} htmlFor="ats-job-description">
                  Job Description
                </label>
                <textarea
                  id="ats-job-description"
                  className={inputClass}
                  rows="8"
                  placeholder="Paste the complete job description here, including responsibilities and required qualifications..."
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    setAnalyzerError("");
                  }}
                />
                <div className="ats-character-count">
                  {jobDescription.length.toLocaleString()} characters (minimum 30)
                </div>
              </section>

              {analyzerError && (
                <p className="ats-analyzer-error" role="alert">
                  {analyzerError}
                </p>
              )}

              <div className="ats-analyze-actions">
                <button
                  type="submit"
                  disabled={analyzing}
                  className="resume-primary-button rounded-lg px-6 py-3 font-medium text-white disabled:opacity-60"
                >
                  {analyzing ? (
                    <>
                      <Loader2
                        className="mr-2 inline animate-spin"
                        size={18}
                      />
                      Analyzing...
                    </>
                  ) : (
                    analysisInputMode === "upload" ? "Analyze Resume" : "Analyze Skills"
                  )}
                </button>
                <span>Results are estimated from recognized skills and keywords.</span>
              </div>
            </form>

            {/* Analysis Results */}
            {analysis && (
              <div className="ats-analysis-results">
                <h3 className="mb-5 text-xl font-semibold">
                  Analysis Results
                </h3>

                <div className="ats-score-card">
                  <div>
                    <p>Estimated ATS keyword coverage</p>
                    <span>{analysis.total_matched_skills} of {analysis.total_required_skills} recognized JD skills matched</span>
                  </div>
                  <strong>{analysis.match_percentage}%</strong>
                  <div className="ats-score-track">
                    <div
                      className="ats-score-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, analysis.match_percentage)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="ats-results-grid">
                  <div className="ats-result-card">
                    <h4>
                      Matched Skills
                    </h4>

                    {analysis.matched_skills.length ? (
                      analysis.matched_skills.map((skill) => (
                        <span
                          key={skill}
                          className="ats-skill-chip is-matched"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">
                        No matched skills found.
                      </p>
                    )}
                  </div>

                  <div className="ats-result-card">
                    <h4>
                      Missing Skills
                    </h4>

                    {analysis.missing_skills.length ? (
                      analysis.missing_skills.map((skill) => (
                        <span
                          key={skill}
                          className="ats-skill-chip is-missing"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">
                        No missing skills found.
                      </p>
                    )}
                  </div>

                  <div className="ats-result-card">
                    <h4>Relevant JD Keywords</h4>
                    {analysis.required_skills.length ? (
                      analysis.required_skills.map((keyword) => (
                        <span className="ats-skill-chip" key={keyword}>
                          {keyword}
                        </span>
                      ))
                    ) : (
                      <p>No recognized keywords were found in the job description.</p>
                    )}
                  </div>
                </div>

                <div className="ats-result-card ats-suggestions-card">
                  <h4>
                    Improvement Suggestions
                  </h4>

                  {analysis.suggestions.length ? (
                    <ul>
                      {analysis.suggestions.map((suggestion, index) => (
                        <li key={index}>{suggestion}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No additional suggestions at this time.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESUME BUILDER */}
        {activeTab === "builder" && (
          <form
            onSubmit={generateResume}
            className="resume-builder-form space-y-6 rounded-xl border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">
              ATS Resume Builder
            </h2>
            {demoMode && (
              <p className="text-sm text-gray-500">
                This fictional sample is for preview only. No resume is saved to an account.
              </p>
            )}

            {/* Personal Information */}
            <section className="resume-form-section space-y-4">
              <h3 className="border-b pb-2 font-semibold">
                Personal Information
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["full_name", "Full Name"],
                  ["email", "Email Address"],
                  ["phone", "Phone Number"],
                  ["location", "Location"],
                ].map(([field, label]) => (
                  <div key={field}>
                    <label className={labelClass}>
                      {label}
                    </label>

                    <input
                      className={inputClass}
                      value={resume[field]}
                      onChange={(e) =>
                        updateField(field, e.target.value)
                      }
                      required
                      type={field === "email" ? "email" : "text"}
                    />
                  </div>
                ))}
              </div>

              {/* Optional Profile Links */}
              <div className="border-t pt-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-800">
                  Professional & Coding Profiles (Optional)
                </h4>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      LinkedIn Profile URL
                    </label>
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://www.linkedin.com/in/your-profile"
                      value={resume.linkedin_url}
                      onChange={(e) =>
                        updateField("linkedin_url", e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      GitHub Profile URL
                    </label>
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://github.com/your-username"
                      value={resume.github_url}
                      onChange={(e) =>
                        updateField("github_url", e.target.value)
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Coding Platform Name
                    </label>
                    <input
                      className={inputClass}
                      placeholder="LeetCode, HackerRank, GeeksforGeeks..."
                      value={resume.coding_platform_name}
                      onChange={(e) =>
                        updateField(
                          "coding_platform_name",
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Coding Platform URL
                    </label>
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://..."
                      value={resume.coding_platform_url}
                      onChange={(e) =>
                        updateField(
                          "coding_platform_url",
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <p className="mt-2 text-xs text-gray-500">
                  Add only the profiles you want to display on your resume.
                </p>
              </div>

              {/* Professional Summary */}
              <div>
                <label className={labelClass}>
                  Professional Summary
                </label>

                <textarea
                  className={inputClass}
                  rows="3"
                  minLength={10}
                  value={resume.professional_summary}
                  onChange={(e) =>
                    updateField("professional_summary", e.target.value)
                  }
                  required
                />
              </div>

              {/* Skills */}
              <div>
                <label className={labelClass}>
                  Skills (comma or newline separated)
                </label>

                <textarea
                  className={inputClass}
                  rows="3"
                  placeholder={"Python, SQL, FastAPI\nReact, Machine Learning"}
                  value={resume.skills}
                  onChange={(e) =>
                    updateField("skills", e.target.value)
                  }
                  required
                />
              </div>
            </section>

            {/* Education */}
            <section className="resume-form-section space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-semibold">Education</h3>

                <button
                  type="button"
                  onClick={() =>
                    addItem("education", {
                      degree: "",
                      institution: "",
                      year: "",
                      score: "",
                    })
                  }
                  className="resume-add-item text-sm"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Education
                </button>
              </div>

              {resume.education.map((item, index) => (
                <div key={index} className="resume-form-item rounded-lg border p-4">
                  <div className="mb-3 flex justify-end">
                    {resume.education.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          removeItem("education", index)
                        }
                        className="text-red-500"
                        aria-label="Remove education"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {[
                      ["degree", "Degree"],
                      ["institution", "Institution"],
                      ["year", "Year"],
                      ["score", "CGPA / Percentage"],
                    ].map(([field, label]) => (
                      <div key={field}>
                        <label className={labelClass}>
                          {label}
                        </label>

                        <input
                          className={inputClass}
                          value={item[field]}
                          onChange={(e) =>
                            updateListItem(
                              "education",
                              index,
                              field,
                              e.target.value
                            )
                          }
                          required={field !== "score"}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            {/* Projects */}
            <section className="resume-form-section space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-semibold">Projects</h3>

                <button
                  type="button"
                  onClick={() =>
                    addItem("projects", {
                      title: "",
                      description: "",
                      technologies: "",
                      github_url: "",
                    })
                  }
                  className="resume-add-item text-sm"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Project
                </button>
              </div>

              {resume.projects.map((item, index) => (
                <div
                  key={index}
                  className="resume-form-item space-y-3 rounded-lg border p-4"
                >
                  <div className="flex justify-end">
                    {resume.projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          removeItem("projects", index)
                        }
                        className="text-red-500"
                        aria-label="Remove project"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <div>
                    <label className={labelClass}>
                      Project Title
                    </label>

                    <input
                      className={inputClass}
                      value={item.title}
                      onChange={(e) =>
                        updateListItem(
                          "projects",
                          index,
                          "title",
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Description
                    </label>

                    <textarea
                      className={inputClass}
                      rows="3"
                      value={item.description}
                      onChange={(e) =>
                        updateListItem(
                          "projects",
                          index,
                          "description",
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Technologies (comma separated)
                    </label>

                    <input
                      className={inputClass}
                      value={item.technologies}
                      onChange={(e) =>
                        updateListItem(
                          "projects",
                          index,
                          "technologies",
                          e.target.value
                        )
                      }
                    />
                  </div>

                  {/* Optional Project GitHub Link */}
                  <div>
                    <label className={labelClass}>
                      GitHub Repository URL (Optional)
                    </label>

                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://github.com/username/project"
                      value={item.github_url}
                      onChange={(e) =>
                        updateListItem(
                          "projects",
                          index,
                          "github_url",
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </section>

            {/* Experience */}
            <section className="resume-form-section space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-semibold">
                  Experience (Optional)
                </h3>

                <button
                  type="button"
                  onClick={() =>
                    addItem("experience", {
                      role: "",
                      company: "",
                      duration: "",
                      description: "",
                    })
                  }
                  className="resume-add-item text-sm"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Experience
                </button>
              </div>

              {resume.experience.map((item, index) => (
                <div
                  key={index}
                  className="resume-form-item space-y-3 rounded-lg border p-4"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        removeItem("experience", index)
                      }
                      className="text-red-500"
                      aria-label="Remove experience"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {[
                    ["role", "Role"],
                    ["company", "Company"],
                    ["duration", "Duration"],
                  ].map(([field, label]) => (
                    <div key={field}>
                      <label className={labelClass}>
                        {label}
                      </label>

                      <input
                        className={inputClass}
                        value={item[field]}
                        onChange={(e) =>
                          updateListItem(
                            "experience",
                            index,
                            field,
                            e.target.value
                          )
                        }
                        required
                      />
                    </div>
                  ))}

                  <div>
                    <label className={labelClass}>
                      Description
                    </label>

                    <textarea
                      className={inputClass}
                      rows="3"
                      value={item.description}
                      onChange={(e) =>
                        updateListItem(
                          "experience",
                          index,
                          "description",
                          e.target.value
                        )
                      }
                      required
                    />
                  </div>
                </div>
              ))}
            </section>

            {/* Target Job Description */}
            <section className="resume-form-section">
              <label className={labelClass}>
                Target Job Description
              </label>

              <textarea
                className={inputClass}
                rows="6"
                minLength={30}
                placeholder="Paste the target job description..."
                value={resume.job_description}
                onChange={(e) =>
                  updateField("job_description", e.target.value)
                }
                required
              />
            </section>

            {resumeError && !demoMode && (
              <p className="text-sm text-red-600">
                {resumeError}
              </p>
            )}

            <button
              type="submit"
              disabled={generating}
              className={`resume-primary-button rounded-lg px-6 py-3 font-medium text-white disabled:opacity-60${
                demoMode ? " preview-sample-button" : ""
              }`}
            >
              {generating ? (
                <>
                  <Loader2
                    className="mr-2 inline animate-spin"
                    size={18}
                  />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 inline" size={18} />
                  {demoMode ? "Preview Sample Resume" : "Generate & Download Resume"}
                </>
              )}
            </button>
          </form>
        )}

        {demoMode && activeTab === "builder" && showResumePreview && (
          <section
            id="sample-resume-preview"
            className="resume-print-preview"
          >
            <div className="resume-preview-actions" ref={resumePreviewRef}>
              <p>Sample resume preview</p>
              <button
                type="button"
                className="primary-button"
                onClick={downloadResumePdf}
                disabled={downloadingPdf}
                aria-busy={downloadingPdf}
              >
                {downloadingPdf ? (
                  <>
                    <Loader2 className="mr-2 inline animate-spin" size={17} />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download size={17} />
                    Download PDF
                  </>
                )}
              </button>
              {resumeError && (
                <p className="text-sm text-red-600" role="alert">
                  {resumeError}
                </p>
              )}
            </div>
            <article className="resume-preview-paper">
              <h1>{resume.full_name}</h1>
              <p className="resume-preview-contact">
                {resume.email} · {resume.phone} · {resume.location}
              </p>
              {resumeProfileLinks.length > 0 && (
                <p className="resume-preview-contact">
                  {resumeProfileLinks.join(" · ")}
                </p>
              )}
              <section className="resume-preview-section">
                <h2>Professional Summary</h2>
                <p>{resume.professional_summary}</p>
              </section>
              <section className="resume-preview-section">
                <h2>Technical Skills</h2>
                <p>{resume.skills}</p>
              </section>
              {resume.experience.length > 0 && (
                <section className="resume-preview-section">
                  <h2>Experience</h2>
                  {resume.experience.map((item, index) => (
                    <div
                      className="resume-preview-entry"
                      key={`${item.company}-${index}`}
                    >
                      <div className="resume-preview-entry-heading">
                        <h3>
                          {item.role} <span>· {item.company}</span>
                        </h3>
                        <p>{item.duration}</p>
                      </div>
                      <ul>
                        <li>{item.description}</li>
                      </ul>
                    </div>
                  ))}
                </section>
              )}
              {resume.projects.length > 0 && (
                <section className="resume-preview-section">
                  <h2>Projects</h2>
                  {resume.projects.map((item, index) => (
                    <div
                      className="resume-preview-entry"
                      key={`${item.title}-${index}`}
                    >
                      <h3>{item.title}</h3>
                      <ul>
                        <li>{item.description}</li>
                      </ul>
                      {item.technologies && (
                        <p className="resume-preview-detail">
                          <strong>Technologies:</strong> {item.technologies}
                        </p>
                      )}
                      {item.github_url && (
                        <p className="resume-preview-detail">
                          {item.github_url}
                        </p>
                      )}
                    </div>
                  ))}
                </section>
              )}
              {resume.education.length > 0 && (
                <section className="resume-preview-section">
                  <h2>Education</h2>
                  {resume.education.map((item, index) => (
                    <div
                      className="resume-preview-entry"
                      key={`${item.institution}-${index}`}
                    >
                      <div className="resume-preview-entry-heading">
                        <h3>{item.degree}</h3>
                        <p>{item.year}</p>
                      </div>
                      <p>
                        {item.institution}
                        {item.score ? ` · ${item.score}` : ""}
                      </p>
                    </div>
                  ))}
                </section>
              )}
            </article>
          </section>
        )}
      </div>
    </div>
  );
}
