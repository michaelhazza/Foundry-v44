import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPost, apiPatch, apiDelete } from '../lib/api';

interface Dataset {
  id: string;
  name: string;
  format: string;
  recordCount?: number;
  fileSize?: number;
  status: string;
  processingJobId?: string;
  createdAt: string;
  updatedAt: string;
}

export default function DatasetDetailPage() {
  const { projectId, datasetId } = useParams<{ projectId: string; datasetId: string }>();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDataset = async () => {
      try {
        const data = await apiGet(`/api/projects/${projectId}/datasets/${datasetId}`);
        setDataset(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load dataset');
      } finally {
        setLoading(false);
      }
    };
    fetchDataset();
  }, [projectId, datasetId]);

  const handleDownload = () => {
    window.open(`/api/projects/${projectId}/datasets/${datasetId}/download`, '_blank');
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this dataset? This action cannot be undone.')) {
      return;
    }
    try {
      await apiDelete(`/api/projects/${projectId}/datasets/${datasetId}`);
      navigate(`/projects/${projectId}/datasets`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete dataset');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading dataset...</p>
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Dataset not found'}</p>
          <Link to={`/projects/${projectId}/datasets`} className="text-indigo-600 hover:text-indigo-500">
            Back to Datasets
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
            <Link to={`/projects/${projectId}/datasets`} className="text-gray-600 hover:text-gray-900">Datasets</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">{dataset.name || dataset.id.slice(0, 8)}</h1>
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
              <h2 className="text-2xl font-bold text-gray-900">{dataset.name || 'Dataset'}</h2>
              <div className="mt-2 flex items-center space-x-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 uppercase">
                  {dataset.format}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    dataset.status === 'ready'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {dataset.status}
                </span>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={handleDownload}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Download
              </button>
              <button
                onClick={handleDelete}
                className="inline-flex items-center px-3 py-1.5 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Dataset ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono">{dataset.id}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Format</dt>
                <dd className="mt-1 text-sm text-gray-900 uppercase">{dataset.format}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1 text-sm text-gray-900">{dataset.status}</dd>
              </div>
              {dataset.recordCount !== undefined && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Record Count</dt>
                  <dd className="mt-1 text-sm text-gray-900">{dataset.recordCount.toLocaleString()}</dd>
                </div>
              )}
              {dataset.fileSize !== undefined && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">File Size</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {dataset.fileSize > 1048576
                      ? `${(dataset.fileSize / 1048576).toFixed(1)} MB`
                      : `${(dataset.fileSize / 1024).toFixed(1)} KB`}
                  </dd>
                </div>
              )}
              {dataset.processingJobId && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Processing Job</dt>
                  <dd className="mt-1 text-sm">
                    <Link
                      to={`/projects/${projectId}/processing/${dataset.processingJobId}`}
                      className="text-indigo-600 hover:text-indigo-500"
                    >
                      {dataset.processingJobId.slice(0, 8)}...
                    </Link>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(dataset.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(dataset.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>
          </div>
        </div>
      </main>
    </div>
  );
}
