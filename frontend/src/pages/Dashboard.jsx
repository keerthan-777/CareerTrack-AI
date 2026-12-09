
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
} from "lucide-react";

import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError("");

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
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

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
      title: "Selected",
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
        <h2>CareerTrack</h2>

        <div className="user-area">
          <span>{user?.full_name || user?.email || "User"}</span>

          <button onClick={handleLogout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <h1>Dashboard</h1>
            <p className="dashboard-subtitle">
              Track your job search and stay organized.
            </p>
          </div>

          <Link to="/jobs" className="primary-button">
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

        {!loading && !error && summary?.total_applications === 0 && (
          <section className="dashboard-empty">
            <Briefcase size={34} />
            <h2>No applications yet</h2>
            <p>
              Start tracking your job search by adding your first job
              application.
            </p>
            <Link to="/jobs" className="primary-button">
              <Plus size={18} />
              Add Your First Application
            </Link>
          </section>
        )}

        <section className="welcome-card">
          <h2>Welcome to CareerTrack! 👋</h2>

          <p>
            Your job search journey starts here. Manage applications,
            track interviews, monitor deadlines and improve your resume.
          </p>

          <Link to="/jobs" className="primary-button jobs-navigation">
            <Briefcase size={18} />
            Manage Job Applications
          </Link>
        </section>

        <section className="quick-actions">
          <h2>Quick Actions</h2>

          <div className="quick-actions-grid">
            <Link to="/jobs" className="quick-action-card">
              <Briefcase size={24} />
              <h3>Job Applications</h3>
              <p>Add, edit and track your applications.</p>
            </Link>

            <Link to="/jobs" className="quick-action-card">
              <Bell size={24} />
              <h3>Application Tracking</h3>
              <p>Review your application statuses.</p>
            </Link>

            <Link to="/resume" className="quick-action-card">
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
