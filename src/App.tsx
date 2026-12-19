import { Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/LandingPage';
import { Editor } from './pages/Editor';
import {
  DashboardLayout,
  OverviewSection,
  ProjectsSection,
} from './pages/Dashboard';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      {/* Dashboard shell: one layout (sidebar) with a route per section, so the
          URL changes per section while the app stays a client-side SPA. */}
      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<OverviewSection />} />
        <Route path="/projects" element={<ProjectsSection />} />
      </Route>

      <Route path="/app" element={<Editor />} />
      <Route path="/app/:projectId" element={<Editor />} />

      {/* unknown paths fall back to the dashboard */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
