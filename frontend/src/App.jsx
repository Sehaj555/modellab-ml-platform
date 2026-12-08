import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { MiloProvider } from './context/MiloContext';

const AppLayout = lazy(() => import('./layouts/AppLayout').then((m) => ({ default: m.AppLayout })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const ProjectWorkspace = lazy(() => import('./pages/ProjectWorkspace').then((m) => ({ default: m.ProjectWorkspace })));
const DatasetsPage = lazy(() => import('./pages/DatasetsPage').then((m) => ({ default: m.DatasetsPage })));
const ExperimentsPage = lazy(() => import('./pages/ExperimentsPage').then((m) => ({ default: m.ExperimentsPage })));
const RunsPage = lazy(() => import('./pages/RunsPage').then((m) => ({ default: m.RunsPage })));
const ModelVersionsPage = lazy(() => import('./pages/ModelVersionsPage').then((m) => ({ default: m.ModelVersionsPage })));
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const FeaturesPage = lazy(() => import('./pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const BenchmarkingPage = lazy(() => import('./pages/BenchmarkingPage').then((m) => ({ default: m.BenchmarkingPage })));
const DocumentationPage = lazy(() => import('./pages/DocumentationPage').then((m) => ({ default: m.DocumentationPage })));
const ResearchLibraryPage = lazy(() => import('./pages/ResearchLibraryPage').then((m) => ({ default: m.ResearchLibraryPage })));
const PaperReaderPage = lazy(() => import('./pages/PaperReaderPage').then((m) => ({ default: m.PaperReaderPage })));
const IntelligencePage = lazy(() => import('./pages/IntelligencePage').then((m) => ({ default: m.IntelligencePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const RunDetailsPage = lazy(() => import('./pages/RunDetailsPage').then((m) => ({ default: m.RunDetailsPage })));

const CosmicRouteLoader = () => (
  <div
    style={{
      minHeight: '100vh',
      backgroundColor: '#0A0B12',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#A78BFA',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.82rem',
      letterSpacing: '0.06em',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: '50%',
          background: '#B7FF4A',
          boxShadow: '0 0 12px #B7FF4A',
        }}
      />
      <span>INITIALIZING MODELLAB…</span>
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => children;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <MiloProvider>
            <Suspense fallback={<CosmicRouteLoader />}>
              <Routes>
                {/* Public Auth & Landing Pages */}
                <Route
                  path="/login"
                  element={
                    <PublicRoute>
                      <Login />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/features"
                  element={
                    <PublicRoute>
                      <FeaturesPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/benchmarking"
                  element={
                    <PublicRoute>
                      <BenchmarkingPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/docs"
                  element={
                    <PublicRoute>
                      <DocumentationPage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/documentation"
                  element={
                    <PublicRoute>
                      <DocumentationPage />
                    </PublicRoute>
                  }
                />

                {/* Distraction-Free Full-Viewport Paper Reader */}
                <Route
                  path="/research-library/:documentId/read"
                  element={
                    <ProtectedRoute>
                      <PaperReaderPage />
                    </ProtectedRoute>
                  }
                />

                {/* Authenticated Workspace */}
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="projects" element={<ProjectWorkspace />} />
                  <Route path="projects/:projectId" element={<ProjectWorkspace />} />
                  <Route
                    path="projects/:projectId/experiments/:experimentId/runs/:runId"
                    element={<RunDetailsPage />}
                  />
                  <Route path="datasets" element={<DatasetsPage />} />
                  <Route path="experiments" element={<ExperimentsPage />} />
                  <Route path="runs" element={<RunsPage />} />
                  <Route path="model-versions" element={<ModelVersionsPage />} />
                  <Route path="compare" element={<ComparePage />} />
                  <Route path="research-library" element={<ResearchLibraryPage />} />
                  <Route path="intelligence" element={<IntelligencePage />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </MiloProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
