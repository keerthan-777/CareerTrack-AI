import { Link, Outlet } from "react-router-dom";

export default function DemoLayout() {
  return (
    <>
      <aside className="demo-banner">
        <div className="demo-banner-copy">
          <span className="demo-badge">DEMO MODE</span>
          <span>You are exploring CareerTrack AI using sample data.</span>
        </div>
        <nav className="demo-banner-links" aria-label="Demo navigation">
          <Link to="/demo/dashboard">Dashboard</Link>
          <Link to="/demo/jobs">Applications</Link>
          <Link to="/demo/resume">Resume tools</Link>
          <Link to="/">Back to Home</Link>
          <Link to="/login" className="demo-login-link">Login / Create Account</Link>
        </nav>
      </aside>
      <Outlet />
    </>
  );
}
