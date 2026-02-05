import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPatch, apiDelete } from '../lib/api';

interface DataSource {
  id: string;
  name: string;
  type: string;
  status: string;
  connectionUrl?: string;
  originalFilename?: string;
  fileSize?: number;
  createdAt: string;
  updatedAt: string;
}

export default function DataSourceDetailPage() {
  const { projectId, dataSourceId } = useParams<{ projectId: string; dataSourceId: string }>();
  const navigate = useNavigate();
  const [source, setSource] = useState<DataSource | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSource = async () => {
      try {
        const data = await apiGet(`/api/projects/${projectId}/data-sources/${dataSourceId}`);
        setSource(data);
        setEditName(data.name);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load data source');
      } finally {
        setLoading(false);
      }
    };
    fetchSource();
  }, [projectId, dataSourceId]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const updated = await apiPatch(`/api/projects/${projectId}/data-sources/${dataSourceId}`, {
        name: editName,
      });
      setSource(updated);
      setEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update data source');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this data source? This action cannot be undone.')) {
      return;
    }
    try {
      await apiDelete(`/api/projects/${projectId}/data-sources/${dataSourceId}`);
      navigate(`/projects/${projectId}/sources`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete data source');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading data source...</p>
      </div>
    );
  }

  if (!source) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Data source not found'}</p>
          <Link to={`/projects/${projectId}/sources`} className="text-indigo-600 hover:text-indigo-500">
            Back to Data Sources
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 space-x-4">
            <Link to="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>
            <span className="text-gray-300">/</span>
            <Link to={`/projects/${projectId}`} className="text-gray-600 hover:text-gray-900">Project</Link>
            <span className="text-gray-300">/</span>
            <Link to={`/projects/${projectId}/sources`} className="text-gray-600 hover:text-gray-900">Sources</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">{source.name}</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{source.name}</h2>
              <div className="mt-2 flex items-center space-x-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {source.type}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  {source.status}
                </span>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setEditing(!editing)}
                className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                {editing ? 'Cancel' : 'Edit'}
              </button>
              <button
                onClick={handleDelete}
                className="inline-flex items-center px-3 py-1.5 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>

          {editing && (
            <div className="border-t border-gray-200 pt-4 mb-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}

          <div className="border-t border-gray-200 pt-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Type</dt>
                <dd className="mt-1 text-sm text-gray-900">{source.type}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1 text-sm text-gray-900">{source.status}</dd>
              </div>
              {source.originalFilename && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Original Filename</dt>
                  <dd className="mt-1 text-sm text-gray-900">{source.originalFilename}</dd>
                </div>
              )}
              {source.fileSize !== undefined && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">File Size</dt>
                  <dd className="mt-1 text-sm text-gray-900">{(source.fileSize / 1024).toFixed(1)} KB</dd>
                </div>
              )}
              {source.connectionUrl && (
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-gray-500">Connection URL</dt>
                  <dd className="mt-1 text-sm text-gray-900 break-all">{source.connectionUrl}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(source.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(source.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </main>
    </div>
  );
}
