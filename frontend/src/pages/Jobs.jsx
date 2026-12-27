
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  RotateCcw,
  Briefcase,
  Eye,
} from "lucide-react";

import api from "../api/axios";
import { useDemoApplications } from "../context/DemoContextValue";

// --------------------------------------------------
// HELPER FUNCTIONS
// --------------------------------------------------

const getLocalDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const createInitialForm = () => ({
  company_name: "",
  job_title: "",
  job_description: "",
  location: "",
  job_type: "Full-time",
  status: "Applied",
  application_date: getLocalDate(),
  deadline: "",
  recruiter_name: "",
  recruiter_email: "",
  notes: "",
});

const getErrorMessage = (err, fallback) => {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item.msg || "Invalid input")
      .join(", ");
  }

  return fallback;
};

const filterDemoApplications = (applications, filters) => {
  const keyword = (filters.search || "").toLowerCase();
  const location = (filters.location || "").toLowerCase();

  return applications
    .filter((job) =>
      `${job.company_name} ${job.job_title}`.toLowerCase().includes(keyword)
    )
    .filter((job) => (job.location || "").toLowerCase().includes(location))
    .filter((job) => !filters.status || job.status === filters.status)
    .filter((job) => !filters.jobType || job.job_type === filters.jobType)
    .sort((a, b) => {
      if (filters.sortOrder === "status") {
        return a.status.localeCompare(b.status) ||
          b.application_date.localeCompare(a.application_date);
      }
      return filters.sortOrder === "oldest"
        ? a.application_date.localeCompare(b.application_date)
        : b.application_date.localeCompare(a.application_date);
    });
};

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const statuses = [
  "Applied",
  "Assessment",
  "Interview",
  "Selected",
  "Rejected",
];

const jobTypes = [
  "Full-time",
  "Part-time",
  "Internship",
  "Remote",
  "Contract",
];

const EMPTY_APPLICATIONS = [];

// --------------------------------------------------
// JOBS COMPONENT
// --------------------------------------------------

export default function Jobs({ demoMode = false }) {
  const demoContext = useDemoApplications();
  const demoApplications = demoContext?.applications ?? EMPTY_APPLICATIONS;
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState(createInitialForm);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Search and filter states
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  const [error, setError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);

  // --------------------------------------------------
  // FETCH JOB APPLICATIONS
  // --------------------------------------------------

  const fetchJobs = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      setError("");

      if (demoMode) {
        setJobs(filterDemoApplications(demoApplications, filters));
        return;
      }

      const response = await api.get("/jobs/search", {
        params: {
          keyword: filters.search || "",
          location: filters.location || "",
          job_status: filters.status || "",
          job_type: filters.jobType || "",
          sort_order: filters.sortOrder || "newest",
        },
      });

      setJobs(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to load applications.")
      );
    } finally {
      setLoading(false);
    }
  }, [demoMode, demoApplications]);

  // Initial fetch
  useEffect(() => {
    fetchJobs({
      search: "",
      location: "",
      status: "",
      jobType: "",
      sortOrder: "newest",
    });
  }, [fetchJobs]);

  // --------------------------------------------------
  // HANDLE FORM INPUT CHANGES
  // --------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // OPEN ADD FORM
  // --------------------------------------------------

  const openAddForm = () => {
    setForm(createInitialForm());
    setEditingId(null);
    setShowForm(true);
    setError("");
  };

  // --------------------------------------------------
  // OPEN EDIT FORM
  // --------------------------------------------------

  const openEditForm = (job) => {
    setForm({
      company_name: job.company_name || "",
      job_title: job.job_title || "",
      job_description: job.job_description || "",
      location: job.location || "",
      job_type: job.job_type || "Full-time",
      status: job.status || "Applied",
      application_date: job.application_date?.slice(0, 10) || "",
      deadline: job.deadline?.slice(0, 10) || "",
      recruiter_name: job.recruiter_name || "",
      recruiter_email: job.recruiter_email || "",
      notes: job.notes || "",
    });

    setEditingId(job.id);
    setShowForm(true);
    setError("");
  };

  // --------------------------------------------------
  // GET CURRENT FILTERS
  // --------------------------------------------------

  const getCurrentFilters = () => ({
    search,
    location: locationFilter,
    status: statusFilter,
    jobType: jobTypeFilter,
    sortOrder,
  });

  // --------------------------------------------------
  // ADD OR UPDATE APPLICATION
  // --------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      deadline: form.deadline || null,
      recruiter_name: form.recruiter_name.trim() || null,
      recruiter_email: form.recruiter_email.trim() || null,
      notes: form.notes.trim() || null,
      location: form.location.trim() || null,
    };

    try {
      if (demoMode) {
        const timestamp = new Date().toISOString();
        const nextApplications = editingId !== null
          ? demoApplications.map((job) =>
              job.id === editingId
                ? { ...job, ...payload, updated_at: timestamp }
                : job
            )
          : [
              {
                ...payload,
                id: Math.max(0, ...demoApplications.map((job) => job.id)) + 1,
                created_at: timestamp,
                updated_at: timestamp,
              },
              ...demoApplications,
            ];
        demoContext.setApplications(nextApplications);
        setJobs(filterDemoApplications(nextApplications, getCurrentFilters()));
      } else {
        if (editingId !== null) {
          await api.put(`/jobs/${editingId}`, payload);
        } else {
          await api.post("/jobs/", payload);
        }
      }

      setShowForm(false);
      setForm(createInitialForm());
      setEditingId(null);

      if (!demoMode) await fetchJobs(getCurrentFilters());
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to save this application.")
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE APPLICATION
  // --------------------------------------------------

  const handleDelete = async (id) => {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");

    try {
      if (demoMode) {
        const nextApplications = demoApplications.filter((job) => job.id !== id);
        demoContext.setApplications(nextApplications);
        setJobs(filterDemoApplications(nextApplications, getCurrentFilters()));
      } else {
        await api.delete(`/jobs/${id}`);
        await fetchJobs(getCurrentFilters());
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to delete application.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  // --------------------------------------------------
  // SEARCH APPLICATIONS
  // --------------------------------------------------

  const handleSearch = () => {
    fetchJobs(getCurrentFilters());
  };

  // --------------------------------------------------
  // CLEAR FILTERS
  // --------------------------------------------------

  const clearFilters = () => {
    setSearch("");
    setLocationFilter("");
    setStatusFilter("");
    setJobTypeFilter("");
    setSortOrder("newest");

    fetchJobs({
      search: "",
      location: "",
      status: "",
      jobType: "",
      sortOrder: "newest",
    });
  };

  // --------------------------------------------------
  // REFRESH APPLICATIONS
  // --------------------------------------------------

  const refreshJobs = () => {
    fetchJobs(getCurrentFilters());
  };

  const hasActiveFilters = Boolean(
    search || locationFilter || statusFilter || jobTypeFilter
  );
  const formStatuses = demoMode ? [...statuses, "Offer"] : statuses;
  const route = (path) => demoMode ? `/demo${path}` : path;

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="jobs-page">

      {/* HEADER */}

      <header className="jobs-header">
        <div className="jobs-brand">
          <Link to={route("/dashboard")} className="back-link">
            <ArrowLeft size={18} />
          </Link>

          <h2>CareerTrack{demoMode ? " Demo" : ""}</h2>
        </div>

        <Link to={route("/dashboard")} className="dashboard-link">
          Dashboard
        </Link>
      </header>

      <main className="jobs-content">

        {/* PAGE HEADING */}

        <div className="jobs-heading">
          <div>
            <h1>Job Applications</h1>
            <p>{demoMode
              ? "Browse, filter, and safely edit the sample application pipeline."
              : "Manage and track all your job applications."}</p>
          </div>

          <button
            type="button"
            className="primary-button"
            onClick={openAddForm}
          >
            <Plus size={18} />
            Add Application
          </button>
        </div>

        {/* SEARCH AND FILTERS */}

        <section className="job-filters">

          <input
            className="job-search"
            type="search"
            placeholder="Search company or job title..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
          />

          <input
            className="job-search"
            type="search"
            placeholder="Filter by location..."
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>

            {formStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={jobTypeFilter}
            onChange={(e) => setJobTypeFilter(e.target.value)}
          >
            <option value="">All Job Types</option>

            {jobTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            {demoMode && <option value="status">Sort by Status</option>}
          </select>

          <button
            type="button"
            className="primary-button"
            onClick={handleSearch}
            disabled={loading}
          >
            <Search size={16} />
            Search
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={clearFilters}
            disabled={loading && !hasActiveFilters}
          >
            <RotateCcw size={16} />
            Clear
          </button>

        </section>

        {/* ERROR MESSAGE */}

        {error && (
          <div className="error-message" role="alert">
            <p>{error}</p>

            {!showForm && (
              <button
                type="button"
                className="secondary-button"
                onClick={refreshJobs}
                disabled={loading}
              >
                <RotateCcw size={15} />
                Retry
              </button>
            )}
          </div>
        )}

        {/* ADD / EDIT FORM */}

        {showForm && (
          <section className="job-form-card">

            <div className="form-heading">
              <h2>
                {editingId !== null
                  ? "Edit Application"
                  : "Add New Application"}
              </h2>

              <button
                type="button"
                className="close-button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="job-form">

              <label>
                Company Name *
                <input
                  name="company_name"
                  value={form.company_name}
                  onChange={handleChange}
                  placeholder="e.g. Infosys"
                  required
                />
              </label>

              <label>
                Job Title *
                <input
                  name="job_title"
                  value={form.job_title}
                  onChange={handleChange}
                  placeholder="e.g. Python Developer"
                  required
                />
              </label>

              <label>
                Location
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="e.g. Bengaluru"
                />
              </label>

              <label>
                Job Type
                <select
                  name="job_type"
                  value={form.job_type}
                  onChange={handleChange}
                >
                  {jobTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Application Status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  {formStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Application Date
                <input
                  type="date"
                  name="application_date"
                  value={form.application_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Deadline
                <input
                  type="date"
                  name="deadline"
                  value={form.deadline}
                  onChange={handleChange}
                />
              </label>

              <label>
                Recruiter Name
                <input
                  name="recruiter_name"
                  value={form.recruiter_name}
                  onChange={handleChange}
                  placeholder="Recruiter name"
                />
              </label>

              <label>
                Recruiter Email
                <input
                  type="email"
                  name="recruiter_email"
                  value={form.recruiter_email}
                  onChange={handleChange}
                  placeholder="recruiter@example.com"
                />
              </label>

              <label className="full-width">
                Job Description *
                <textarea
                  name="job_description"
                  value={form.job_description}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Enter the job description..."
                  required
                />
              </label>

              <label className="full-width">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Interview details, follow-up notes..."
                />
              </label>

              <div className="form-actions full-width">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Update Application"
                    : "Save Application"}
                </button>

              </div>
            </form>
          </section>
        )}

        {/* APPLICATIONS TABLE */}

        <section className="jobs-table-card">

          <div className="table-heading">
            <h2>Your Applications</h2>

            <div className="table-heading-actions">
              <span>
                {jobs.length} applications
              </span>

              <button
                type="button"
                className="refresh-button"
                onClick={refreshJobs}
                disabled={loading}
                title="Refresh applications"
                aria-label="Refresh applications"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {/* LOADING STATE */}

          {loading ? (
            <div className="empty-state">
              <p>Loading applications...</p>
            </div>

          ) : jobs.length === 0 ? (

            /* EMPTY STATE */

            <div className="empty-state">

              <Briefcase size={34} />

              <h3>
                {hasActiveFilters
                  ? "No matching applications"
                  : "No applications yet"}
              </h3>

              <p>
                {hasActiveFilters
                  ? "Try changing your search or filters."
                  : "Start organizing your job search by adding your first application."}
              </p>

              {!hasActiveFilters && (
                <button
                  type="button"
                  className="primary-button"
                  onClick={openAddForm}
                >
                  <Plus size={18} />
                  Add Your First Application
                </button>
              )}

            </div>

          ) : (

            /* APPLICATIONS DATA */

            <div className="table-scroll">

              <table className="jobs-table">

                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Job Title</th>
                    <th>Location</th>
                    <th>Job Type</th>
                    <th>Status</th>
                    <th>Applied Date</th>
                    {demoMode && <th>Details</th>}
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {jobs.map((job) => (

                    <tr key={job.id}>

                      <td>{job.company_name}</td>

                      <td>{job.job_title}</td>

                      <td>{job.location || "—"}</td>

                      <td>{job.job_type || "—"}</td>

                      <td>
                        <span
                          className={`status-badge status-${job.status?.toLowerCase()}`}
                        >
                          {job.status}
                        </span>
                      </td>

                      <td>
                        {job.application_date?.slice(0, 10) || "—"}
                      </td>

                      {demoMode && (
                        <td>
                          <button
                            type="button"
                            className="edit-button"
                            title="View application details"
                            aria-label={`View details for ${job.company_name}`}
                            onClick={() => setSelectedJob(job)}
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      )}

                      <td>
                        <div className="action-buttons">

                          <button
                            type="button"
                            className="edit-button"
                            title="Edit application"
                            aria-label={`Edit ${job.company_name}`}
                            onClick={() => openEditForm(job)}
                            disabled={saving || deletingId !== null}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            title="Delete application"
                            aria-label={`Delete ${job.company_name}`}
                            onClick={() => handleDelete(job.id)}
                            disabled={deletingId !== null || saving}
                          >
                            {deletingId === job.id
                              ? "..."
                              : <Trash2 size={16} />}
                          </button>

                        </div>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </section>

      </main>

      {selectedJob && (
        <div
          className="demo-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedJob(null);
          }}
        >
          <section
            className="demo-job-details"
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-job-title"
          >
            <div className="form-heading">
              <div>
                <h2 id="demo-job-title">{selectedJob.job_title}</h2>
                <p>{selectedJob.company_name} · {selectedJob.location || "Location not specified"}</p>
              </div>
              <button
                type="button"
                className="close-button"
                aria-label="Close application details"
                onClick={() => setSelectedJob(null)}
              >
                <X size={18} />
              </button>
            </div>
            <dl className="demo-job-detail-grid">
              <div><dt>Status</dt><dd>{selectedJob.status}</dd></div>
              <div><dt>Job type</dt><dd>{selectedJob.job_type || "—"}</dd></div>
              <div><dt>Applied</dt><dd>{selectedJob.application_date}</dd></div>
              <div><dt>Recruiter</dt><dd>{selectedJob.recruiter_name || "—"}</dd></div>
              <div className="demo-detail-full"><dt>Job description</dt><dd>{selectedJob.job_description || "No description provided."}</dd></div>
              <div className="demo-detail-full"><dt>Notes</dt><dd>{selectedJob.notes || "No notes yet."}</dd></div>
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
