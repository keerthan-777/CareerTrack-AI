import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  FileCheck2,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import interviewSuccess from "../assets/interview-success.jpg";

const features = [
  {
    icon: BriefcaseBusiness,
    title: "Every application, organized",
    description:
      "Keep roles, companies, deadlines, and follow-ups together in one clear workspace.",
  },
  {
    icon: BarChart3,
    title: "See your progress",
    description:
      "Understand your pipeline at a glance and stay on top of upcoming interviews.",
  },
  {
    icon: FileCheck2,
    title: "Put your resume to work",
    description:
      "Compare skills against a role and build a clean, ATS-friendly resume.",
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link className="landing-brand" to="/">
          <span className="landing-brand-mark">C</span>
          CareerTrack <span>AI</span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <Link to="/login">Login</Link>
          <Link to="/register" className="landing-register">Register</Link>
          <Link to="/demo/dashboard" className="landing-demo-button">
            Try Demo <ArrowRight size={16} />
          </Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-content">
            <span className="landing-eyebrow">
              <ShieldCheck size={16} /> Your job search, in focus
            </span>
            <h1>Take Control of Your Career Journey</h1>
            <p>
              Track job applications, prepare for interviews, analyze your
              resume and move closer to your dream career with CareerTrack AI.
            </p>
            <div className="landing-hero-actions">
              <Link to="/demo/dashboard" className="landing-demo-button">
                Try Demo <ArrowRight size={18} />
              </Link>
              <Link to={user ? "/dashboard" : "/register"} className="landing-secondary-button">
                {user ? "Open my dashboard" : "Get Started"}
              </Link>
            </div>
            <p className="landing-privacy-note">
              No sign-up needed to explore. Demo uses fictional sample data.
            </p>
          </div>

          <div className="landing-illustration-wrap">
            <img
              className="landing-illustration"
              src={interviewSuccess}
              alt="Two professionals celebrating a successful interview"
              width="736"
              height="736"
            />
          </div>
        </section>

        <section className="landing-features">
          <div className="landing-section-heading">
            <span>BUILT FOR YOUR NEXT STEP</span>
            <h2>Everything you need to stay moving</h2>
          </div>
          <div className="landing-feature-grid">
            {features.map(({ icon: Icon, title, description }) => (
              <article className="landing-feature-card" key={title}>
                <span className="landing-feature-icon"><Icon size={21} /></span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <Link className="landing-brand" to="/">
          <span className="landing-brand-mark">C</span> CareerTrack <span>AI</span>
        </Link>
        <span>Designed to make your job search feel more manageable.</span>
      </footer>
    </div>
  );
}
