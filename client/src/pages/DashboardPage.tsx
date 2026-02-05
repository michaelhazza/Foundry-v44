import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiGet } from '../lib/api';
import { useAuth } from '../hooks/useAuth';

interface Project {
  id: string;
  name: string;
  status: string;
  createdAt: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const data = await apiGet('/api/projects');
        setProjects(Array.isArray(data) ? data : data.projects || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load projects');
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-bold text-gray-900">Data Transformation Platform</h1>
            <div className="flex items-center space-x-4">
              <Link to="/projects" className="text-gray-600 hover:text-gray-900">Projects</Link>
              <Link to="/schemas" className="text-gray-600 hover:text-gray-900">Schemas</Link>
              <Link to="/settings" className="text-gray-600 hover:text-gray-900">Settings</Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome back{user?.email ? `, ${user.email}` : ''}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Role: {user?.role || 'N/A'} | Organisation: {user?.organisationId || 'N/A'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Link
            to="/projects"
            className="bg-white overflow-hidden shadow rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <h3 className="text-lg font-medium text-gray-900">Projects</h3>
            <p className="mt-1 text-sm text-gray-500">Manage your data transformation projects</p>
          </Link>
          <Link
            to="/schemas"
            className="bg-white overflow-hidden shadow rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <h3 className="text-lg font-medium text-gray-900">Canonical Schemas</h3>
            <p className="mt-1 text-sm text-gray-500">View and manage target data schemas</p>
          </Link>
          <Link
            to="/settings"
            className="bg-white overflow-hidden shadow rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <h3 className="text-lg font-medium text-gray-900">Settings</h3>
            <p className="mt-1 text-sm text-gray-500">Account, organisation, and user management</p>
          </Link>
        </div>

        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">Recent Projects</h3>
            <Link
              to="/projects/new"
              className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              New Project
            </Link>
          </div>

          {loading && (
            <div className="p-6 text-center text-gray-500">Loading projects...</div>
          )}

          {error && (
            <div className="p-6 text-center text-red-600">{error}</div>
          )}

          {!loading && !error && projects.length === 0 && (
            <div className="p-6 text-center text-gray-500">
              No projects yet.{' '}
              <Link to="/projects/new" className="text-indigo-600 hover:text-indigo-500">
                Create your first project
              </Link>
            </div>
          )}

          {!loading && !error && projects.length > 0 && (
            <ul className="divide-y divide-gray-200">
              {projects.slice(0, 10).map((project) => (
                <li key={project.id}>
                  <Link
                    to={`/projects/${project.id}`}
                    className="block px-6 py-4 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-indigo-600">{project.name}</p>
                        <p className="text-sm text-gray-500">
                          Created: {new Date(project.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          project.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : project.status === 'archived'
                            ? 'bg-gray-100 text-gray-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
