import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppLayout } from './layouts/AppLayout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Projects } from './pages/Projects';
import { ProjectWorkspace } from './pages/ProjectWorkspace';
import { DatasetsPage } from './pages/DatasetsPage';
import { ExperimentsPage } from './pages/ExperimentsPage';
import { RunsPage } from './pages/RunsPage';
import { ModelVersionsPage } from './pages/ModelVersionsPage';
import { ComparePage } from './pages/ComparePage';
import { FeaturesPage } from './pages/FeaturesPage';
import { BenchmarkingPage } from './pages/BenchmarkingPage';
import { DocumentationPage } from './pages/DocumentationPage';
import { ResearchLibraryPage } from './pages/ResearchLibraryPage';

// Protected Route Guard
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Public Route Guard (allows direct access to /login anytime)
const PublicRoute = ({ children }) => {
  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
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
              <Route path="projects" element={<Projects />} />
              <Route path="projects/:projectId" element={<ProjectWorkspace />} />
              <Route path="datasets" element={<DatasetsPage />} />
              <Route path="experiments" element={<ExperimentsPage />} />
              <Route path="runs" element={<RunsPage />} />
              <Route path="model-versions" element={<ModelVersionsPage />} />
              <Route path="compare" element={<ComparePage />} />
              <Route path="research-library" element={<ResearchLibraryPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
