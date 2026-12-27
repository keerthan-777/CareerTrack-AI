
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Briefcase,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  FileText,
  Bell,
  LogOut,
  RefreshCw,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useDemoApplications } from "../context/DemoContextValue";

const EMPTY_APPLICATIONS = [];

export default function Dashboard({ demoMode = false }) {
  const { user, logout } = useAuth();
  const demoContext = useDemoApplications();
  const demoApplications = demoContext?.applications ?? EMPTY_APPLICATIONS;
  const navigate = useNavigate();
  const [todayKey] = useState(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });

  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError("");

    if (demoMode) {
      const countStatus = (status) =>
        demoApplications.filter((job) => job.status === status).length;
      setSummary({
        total_applications: demoApplications.length,
        applied: countStatus("Applied"),
        interview: countStatus("Interview"),
        assessment: countStatus("Assessment"),
        selected:
          countStatus("Selected") + countStatus("Offer"),
        rejected: countStatus("Rejected"),
        recent_applications: [...demoApplications]
          .sort((a, b) =>
            b.application_date.localeCompare(a.application_date)
          )
          .slice(0, 5),
      });
      setLoading(false);
      return;
    }

    try {
      const response = await api.get("/dashboard/summary");
      setSummary(response.data);
    } catch (err) {
      setError(
        typeof err.response?.data?.detail === "string"
          ? err.response.data.detail
          : "Unable to load dashboard statistics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [demoMode, demoApplications]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleLogout = () => {
    if (demoMode) {
      navigate("/");
      return;
    }
    logout();
    navigate("/login");
  };

  const route = (path) => demoMode ? `/demo${path}` : path;
  const upcomingInterviews = demoApplications
    .filter((job) =>
      job.status === "Interview" &&
      job.interview_date >= todayKey
    )
    .sort((a, b) => a.interview_date.localeCompare(b.interview_date));
  const statusBreakdown = [
    { label: "Applied", count: summary?.applied || 0, color: "applied" },
    { label: "Interview", count: summary?.interview || 0, color: "interview" },
    { label: "Assessment", count: summary?.assessment || 0, color: "assessment" },
    { label: "Offer", count: demoApplications.filter((job) => job.status === "Offer").length, color: "offer" },
    { label: "Rejected", count: summary?.rejected || 0, color: "rejected" },
  ];

  const stats = [
    {
      title: "Total Applications",
      value: summary?.total_applications ?? 0,
      icon: Briefcase,
      color: "blue",
    },
    {
      title: "Applied",
      value: summary?.applied ?? 0,
      icon: Clock,
      color: "orange",
    },
    {
      title: demoMode ? "Offers & Selected" : "Selected",
      value: summary?.selected ?? 0,
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "Rejected",
      value: summary?.rejected ?? 0,
      icon: XCircle,
      color: "red",
    },
  ];

  return (
    <div className="dashboard">
      <header className="topbar">
        <Link to={demoMode ? "/demo/dashboard" : "/dashboard"} className="dashboard-brand">
          CareerTrack
        </Link>

        <div className="user-area">
          <span>{demoMode ? "Recruiter preview" : user?.full_name || user?.email || "User"}</span>

          <button onClick={handleLogout}>
            <LogOut size={16} />
            {demoMode ? "Exit Demo" : "Logout"}
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <h1>Dashboard</h1>
            <p className="dashboard-subtitle">
              {demoMode
                ? "Explore a sample job-search workspace and its core tools."
                : "Track your job search and stay organized."}
            </p>
          </div>

          <Link to={route("/jobs")} className="primary-button">
            <Plus size={18} />
            Add Application
          </Link>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            <p>{error}</p>
            <button onClick={fetchSummary} disabled={loading}>
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        )}

        <section className="stats-grid" aria-label="Application statistics">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div className="stat-card" key={stat.title}>
                <div className={`stat-icon stat-${stat.color}`}>
                  <Icon size={22} />
                </div>

                <p>{stat.title}</p>

                <h2>
                  {loading ? (
                    <span className="stat-loading">Loading...</span>
                  ) : (
                    stat.value
                  )}
                </h2>
              </div>
            );
          })}
        </section>

        {demoMode && (
          <>
            <section className="demo-insights-grid" aria-label="Demo insights">
              <article className="demo-panel demo-pipeline">
                <div className="demo-panel-heading">
                  <div>
                    <h2>Pipeline overview</h2>
                    <p>Applications by current status</p>
                  </div>
                  <span title="Counts update as you edit demo applications.">
                    <ArrowUpRight size={19} />
                  </span>
                </div>
                <div className="pipeline-bars">
                  {statusBreakdown.map((item) => (
                    <div className="pipeline-row" key={item.label}>
                      <span>{item.label}</span>
                      <div className="pipeline-track" aria-label={`${item.count} ${item.label} applications`}>
                        <span
                          className={`pipeline-fill pipeline-${item.color}`}
                          style={{
                            width: `${summary?.total_applications
                              ? (item.count / summary.total_applications) * 100
                              : 0}%`,
                          }}
                        />
                      </div>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </article>

              <article className="demo-panel demo-reminders">
                <div className="demo-panel-heading">
                  <div>
                    <h2>Upcoming interviews</h2>
                    <p>Sample reminders from your pipeline</p>
                  </div>
                  <CalendarDays size={20} />
                </div>
                {upcomingInterviews.length ? (
                  <ul className="interview-list">
                    {upcomingInterviews.map((job) => (
                      <li key={job.id}>
                        <span className="interview-date">
                          {new Date(`${job.interview_date}T12:00:00`).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" }
                          )}
                        </span>
                        <span>
                          <strong>{job.company_name}</strong>
                          <small>{job.job_title}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="demo-no-reminders">No upcoming interview reminders.</p>
                )}
              </article>
            </section>

            <section className="demo-panel demo-recent">
              <div className="demo-panel-heading">
                <div>
                  <h2>Recent application activity</h2>
                  <p>Latest updates in this sample workspace</p>
                </div>
                <Link to="/demo/jobs">View all <ArrowUpRight size={15} /></Link>
              </div>
              <div className="demo-recent-list">
                {(summary?.recent_applications || []).slice(0, 4).map((job) => (
                  <div className="demo-recent-item" key={job.id}>
                    <span className="recent-company-icon">{job.company_name.slice(0, 1)}</span>
                    <span className="recent-company">
                      <strong>{job.company_name}</strong>
                      <small>{job.job_title}</small>
                    </span>
                    <span className={`status-badge status-${job.status.toLowerCase()}`}>
                      {job.status}
                    </span>
                    <time>{job.application_date}</time>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {!loading && !error && summary?.total_applications === 0 && (
          <section className="dashboard-empty">
            <Briefcase size={34} />
            <h2>No applications yet</h2>
            <p>
              Start tracking your job search by adding your first job
              application.
            </p>
            <Link to={route("/jobs")} className="primary-button">
              <Plus size={18} />
              Add Your First Application
            </Link>
          </section>
        )}

        <section className="welcome-card">
          <h2>{demoMode ? "A clearer view of your job search" : "Welcome to CareerTrack!"}</h2>

          <p>
            Your job search journey starts here. Manage applications,
            track interviews, monitor deadlines and improve your resume.
          </p>

          <Link to={route("/jobs")} className="primary-button jobs-navigation">
            <Briefcase size={18} />
            Manage Job Applications
          </Link>
        </section>

        <section className="quick-actions">
          <h2>Quick Actions</h2>

          <div className="quick-actions-grid">
            <Link to={route("/jobs")} className="quick-action-card">
              <Briefcase size={24} />
              <h3>Job Applications</h3>
              <p>Add, edit and track your applications.</p>
            </Link>

            <Link to={route("/jobs")} className="quick-action-card">
              <Bell size={24} />
              <h3>Application Tracking</h3>
              <p>Review your application statuses.</p>
            </Link>

            <Link to={route("/resume")} className="quick-action-card">
              <FileText size={24} />
              <h3>ATS Resume Builder</h3>
              <p>Analyze skills and generate an ATS-friendly resume.</p>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
