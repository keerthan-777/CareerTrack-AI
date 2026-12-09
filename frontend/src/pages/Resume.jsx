
import { useState } from "react";
import api from "../api/axios";
import {
  FileText,
  Download,
  Search,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";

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

export default function Resume() {
  const [activeTab, setActiveTab] = useState("analyzer");

  // ATS Analyzer states
  const [jobDescription, setJobDescription] = useState("");
  const [userSkills, setUserSkills] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzerError, setAnalyzerError] = useState("");

  // Resume states
  const [resume, setResume] = useState({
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
  });

  const [generating, setGenerating] = useState(false);
  const [resumeError, setResumeError] = useState("");

  // ATS Resume Analysis
  const analyzeResume = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    setAnalyzerError("");
    setAnalysis(null);

    try {
      const skills = userSkills
        .split(/[,;\n]+/)
        .map((skill) => skill.trim())
        .filter(Boolean);

      const response = await api.post("/resume/analyze", {
        job_description: jobDescription,
        user_skills: skills,
      });

      setAnalysis(response.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setAnalyzerError(
        getReadableError(detail, "Unable to analyze resume.")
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

  // Generate ATS Resume PDF
  const generateResume = async (e) => {
    e.preventDefault();
    setGenerating(true);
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
      link.download = "CareerTrack_ATS_Resume.pdf";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      let message = "Unable to generate resume.";

      if (err.response?.data instanceof Blob) {
        try {
          const errorData = JSON.parse(
            await err.response.data.text()
          );

          message = getReadableError(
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
      setGenerating(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass =
    "mb-1 block text-sm font-medium text-gray-700";

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Page Heading */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Resume Center
          </h1>
          <p className="mt-2 text-gray-500">
            Analyze your skills and generate ATS-friendly resumes.
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setActiveTab("analyzer")}
            className={`rounded-lg px-5 py-3 font-medium ${
              activeTab === "analyzer"
                ? "bg-blue-600 text-white"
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
                ? "bg-blue-600 text-white"
                : "border bg-white text-gray-600"
            }`}
          >
            <FileText className="mr-2 inline" size={18} />
            Resume Builder
          </button>
        </div>

        {/* ATS ANALYZER */}
        {activeTab === "analyzer" && (
          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-2 text-xl font-semibold">
              ATS Resume Analyzer
            </h2>

            <p className="mb-6 text-sm text-gray-500">
              Compare your skills with the job requirements.
            </p>

            <form onSubmit={analyzeResume} className="space-y-5">
              <div>
                <label className={labelClass}>
                  Your Skills (comma or newline separated)
                </label>

                <textarea
                  className={inputClass}
                  rows="3"
                  placeholder={"Python, SQL, FastAPI\nReact, Machine Learning"}
                  value={userSkills}
                  onChange={(e) => setUserSkills(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>
                  Job Description
                </label>

                <textarea
                  className={inputClass}
                  rows="8"
                  placeholder="Paste the complete job description here..."
                  value={jobDescription}
                  onChange={(e) =>
                    setJobDescription(e.target.value)
                  }
                  required
                  minLength={30}
                />
              </div>

              {analyzerError && (
                <p className="text-sm text-red-600">
                  {analyzerError}
                </p>
              )}

              <button
                type="submit"
                disabled={analyzing}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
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
                  "Analyze Skills"
                )}
              </button>
            </form>

            {/* Analysis Results */}
            {analysis && (
              <div className="mt-8 border-t pt-6">
                <h3 className="mb-5 text-xl font-semibold">
                  Analysis Results
                </h3>

                <div className="mb-6 rounded-xl bg-blue-50 p-6">
                  <p className="text-sm text-gray-600">
                    Skill Match Percentage
                  </p>

                  <p className="mt-2 text-4xl font-bold text-blue-700">
                    {analysis.match_percentage}%
                  </p>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, analysis.match_percentage)
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-lg border p-4">
                    <h4 className="mb-3 font-semibold text-green-700">
                      Matched Skills
                    </h4>

                    {analysis.matched_skills.length ? (
                      analysis.matched_skills.map((skill) => (
                        <span
                          key={skill}
                          className="mb-2 mr-2 inline-block rounded-full bg-green-100 px-3 py-1 text-sm text-green-800"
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

                  <div className="rounded-lg border p-4">
                    <h4 className="mb-3 font-semibold text-red-700">
                      Missing Skills
                    </h4>

                    {analysis.missing_skills.length ? (
                      analysis.missing_skills.map((skill) => (
                        <span
                          key={skill}
                          className="mb-2 mr-2 inline-block rounded-full bg-red-100 px-3 py-1 text-sm text-red-800"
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
                </div>

                <div className="mt-5 rounded-lg border p-4">
                  <h4 className="mb-3 font-semibold">
                    Improvement Suggestions
                  </h4>

                  {analysis.suggestions.map((suggestion, index) => (
                    <p
                      key={index}
                      className="mb-2 text-sm text-gray-600"
                    >
                      • {suggestion}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESUME BUILDER */}
        {activeTab === "builder" && (
          <form
            onSubmit={generateResume}
            className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
          >
            <h2 className="text-xl font-semibold">
              ATS Resume Builder
            </h2>

            {/* Personal Information */}
            <section className="space-y-4">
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
            <section className="space-y-4">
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
                  className="text-sm text-blue-600"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Education
                </button>
              </div>

              {resume.education.map((item, index) => (
                <div key={index} className="rounded-lg border p-4">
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
            <section className="space-y-4">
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
                  className="text-sm text-blue-600"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Project
                </button>
              </div>

              {resume.projects.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border p-4"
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
            <section className="space-y-4">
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
                  className="text-sm text-blue-600"
                >
                  <Plus className="mr-1 inline" size={16} />
                  Add Experience
                </button>
              </div>

              {resume.experience.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border p-4"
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
            <section>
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

            {resumeError && (
              <p className="text-sm text-red-600">
                {resumeError}
              </p>
            )}

            <button
              type="submit"
              disabled={generating}
              className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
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
                  Generate & Download Resume
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
