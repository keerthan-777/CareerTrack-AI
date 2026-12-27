import Resume from "./pages/Resume";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Jobs from "./pages/Jobs";
import Landing from "./pages/Landing";
import DemoLayout from "./components/DemoLayout";
import { DemoProvider } from "./context/DemoContext";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/demo"
            element={
              <DemoProvider>
                <DemoLayout />
              </DemoProvider>
            }
          >
            <Route path="dashboard" element={<Dashboard demoMode />} />
            <Route path="jobs" element={<Jobs demoMode />} />
            <Route path="resume" element={<Resume demoMode />} />
            <Route index element={<Navigate to="dashboard" replace />} />
          </Route>

          {/* Protected Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/resume" element={<Resume />} />
          </Route>

          {/* Unknown Routes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
