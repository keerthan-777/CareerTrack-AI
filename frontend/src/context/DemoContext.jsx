import { useEffect, useState } from "react";
import { DemoContext } from "./DemoContextValue";

const STORAGE_KEY = "careertrack-demo-applications";

const daysFromToday = (offset) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const createSampleApplications = () => [
  {
    id: 1,
    company_name: "Northstar Analytics",
    job_title: "Frontend Engineer",
    location: "Austin, TX",
    job_type: "Full-time",
    status: "Interview",
    application_date: daysFromToday(-12),
    interview_date: daysFromToday(2),
    job_description: "Build accessible React experiences for data teams.",
    recruiter_name: "Avery Morgan",
    recruiter_email: "avery@northstar.example.com",
    notes: "Technical interview — video call.",
  },
  {
    id: 2,
    company_name: "Verdant Labs",
    job_title: "Product Designer",
    location: "Remote",
    job_type: "Full-time",
    status: "Applied",
    application_date: daysFromToday(-2),
    job_description: "Design clear workflows for sustainability software.",
  },
  {
    id: 3,
    company_name: "Bluepeak Systems",
    job_title: "Software Engineer",
    location: "Seattle, WA",
    job_type: "Full-time",
    status: "Assessment",
    application_date: daysFromToday(-8),
    job_description: "Develop reliable APIs and services using Python.",
    deadline: daysFromToday(4),
  },
  {
    id: 4,
    company_name: "Lantern Health",
    job_title: "Data Analyst",
    location: "Chicago, IL",
    job_type: "Full-time",
    status: "Rejected",
    application_date: daysFromToday(-25),
    job_description: "Turn healthcare data into useful insights.",
  },
  {
    id: 5,
    company_name: "Orbit & Oak",
    job_title: "UX Researcher",
    location: "Remote",
    job_type: "Contract",
    status: "Interview",
    application_date: daysFromToday(-10),
    interview_date: daysFromToday(5),
    job_description: "Research customer needs for a growing product team.",
    recruiter_name: "Riley Chen",
    recruiter_email: "riley@orbit-oak.example.com",
    notes: "Portfolio discussion with the design lead.",
  },
  {
    id: 6,
    company_name: "Juniper Cloud",
    job_title: "Cloud Support Engineer",
    location: "Denver, CO",
    job_type: "Full-time",
    status: "Applied",
    application_date: daysFromToday(-1),
    job_description: "Help customers operate cloud infrastructure.",
  },
  {
    id: 7,
    company_name: "Copperline Finance",
    job_title: "Backend Developer",
    location: "Boston, MA",
    job_type: "Full-time",
    status: "Offer",
    application_date: daysFromToday(-19),
    job_description: "Build secure financial services with Java and SQL.",
    notes: "Offer received — reviewing details.",
  },
  {
    id: 8,
    company_name: "Mosaic Learning",
    job_title: "Content Strategist",
    location: "Remote",
    job_type: "Part-time",
    status: "Rejected",
    application_date: daysFromToday(-31),
    job_description: "Create learning content for adult learners.",
  },
  {
    id: 9,
    company_name: "Cedar Robotics",
    job_title: "Machine Learning Engineer",
    location: "Pittsburgh, PA",
    job_type: "Full-time",
    status: "Assessment",
    application_date: daysFromToday(-6),
    job_description: "Prototype computer vision models for robotics.",
    deadline: daysFromToday(3),
  },
  {
    id: 10,
    company_name: "Silverfern Studio",
    job_title: "Full Stack Developer",
    location: "Portland, OR",
    job_type: "Remote",
    status: "Applied",
    application_date: daysFromToday(-4),
    job_description: "Ship full-stack features with React and Node.js.",
  },
  {
    id: 11,
    company_name: "Brightwell Energy",
    job_title: "Business Analyst",
    location: "Atlanta, GA",
    job_type: "Full-time",
    status: "Offer",
    application_date: daysFromToday(-15),
    job_description: "Partner with teams to improve energy operations.",
    notes: "Offer received — response due next week.",
  },
  {
    id: 12,
    company_name: "Meridian Mobility",
    job_title: "Product Manager",
    location: "New York, NY",
    job_type: "Full-time",
    status: "Interview",
    application_date: daysFromToday(-9),
    interview_date: daysFromToday(1),
    job_description: "Lead product planning for urban mobility tools.",
    recruiter_name: "Sam Patel",
    recruiter_email: "sam@meridian.example.com",
    notes: "First-round conversation with the hiring manager.",
  },
];

function readApplications() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return createSampleApplications();

    const applications = JSON.parse(stored);
    if (Array.isArray(applications)) return applications;
  } catch (error) {
    console.warn("Unable to read saved demo applications.", error);
  }

  return createSampleApplications();
}

export function DemoProvider({ children }) {
  const [applications, setApplications] = useState(readApplications);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
    } catch (error) {
      console.error("Unable to save demo applications in this browser.", error);
    }
  }, [applications]);

  return (
    <DemoContext.Provider value={{ applications, setApplications }}>
      {children}
    </DemoContext.Provider>
  );
}