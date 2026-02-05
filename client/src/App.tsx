import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ErrorBoundary } from './lib/ErrorBoundary.js';
import { useAuth } from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.js';
import RegisterPage from './pages/RegisterPage.js';
import DashboardPage from './pages/DashboardPage.js';
import ProjectsListPage from './pages/ProjectsListPage.js';
import NewProjectPage from './pages/NewProjectPage.js';
import ProjectDetailPage from './pages/ProjectDetailPage.js';
import ProjectSourcesPage from './pages/ProjectSourcesPage.js';
import DataSourceDetailPage from './pages/DataSourceDetailPage.js';
import FieldMappingsPage from './pages/FieldMappingsPage.js';
import FieldMappingDetailPage from './pages/FieldMappingDetailPage.js';
import DeIdConfigsPage from './pages/DeIdConfigsPage.js';
import DeIdConfigDetailPage from './pages/DeIdConfigDetailPage.js';
import ProcessingJobsPage from './pages/ProcessingJobsPage.js';
import ProcessingJobDetailPage from './pages/ProcessingJobDetailPage.js';
import DatasetsPage from './pages/DatasetsPage.js';
import DatasetDetailPage from './pages/DatasetDetailPage.js';
import SettingsPage from './pages/SettingsPage.js';
import UsersManagementPage from './pages/UsersManagementPage.js';
import UserDetailPage from './pages/UserDetailPage.js';
import SchemasPage from './pages/SchemasPage.js';
import SchemaDetailPage from './pages/SchemaDetailPage.js';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute><ProjectsListPage /></ProtectedRoute>} />
          <Route path="/projects/new" element={<ProtectedRoute><NewProjectPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId" element={<ProtectedRoute><ProjectDetailPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/sources" element={<ProtectedRoute><ProjectSourcesPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/sources/:dataSourceId" element={<ProtectedRoute><DataSourceDetailPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/mappings" element={<ProtectedRoute><FieldMappingsPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/mappings/:mappingId" element={<ProtectedRoute><FieldMappingDetailPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/deid-configs" element={<ProtectedRoute><DeIdConfigsPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/deid-configs/:configId" element={<ProtectedRoute><DeIdConfigDetailPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/processing" element={<ProtectedRoute><ProcessingJobsPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/processing/:jobId" element={<ProtectedRoute><ProcessingJobDetailPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/datasets" element={<ProtectedRoute><DatasetsPage /></ProtectedRoute>} />
          <Route path="/projects/:projectId/datasets/:datasetId" element={<ProtectedRoute><DatasetDetailPage /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
          <Route path="/settings/users" element={<ProtectedRoute><UsersManagementPage /></ProtectedRoute>} />
          <Route path="/settings/users/:userId" element={<ProtectedRoute><UserDetailPage /></ProtectedRoute>} />
          <Route path="/schemas" element={<ProtectedRoute><SchemasPage /></ProtectedRoute>} />
          <Route path="/schemas/:schemaId" element={<ProtectedRoute><SchemaDetailPage /></ProtectedRoute>} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
