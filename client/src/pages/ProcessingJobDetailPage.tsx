import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPost, apiPatch, apiDelete } from '../lib/api';

interface ProcessingJob {
  id: string;
  status: string;
  outputFormat: string;
  dataSourceId: string;
  fieldMappingId: string;
  deIdentificationConfigId?: string;
  errorMessage?: string;
  recordsProcessed?: number;
  totalRecords?: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export default function ProcessingJobDetailPage() {
  const { projectId, jobId } = useParams<{ projectId: string; jobId: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<ProcessingJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchJob = async () => {
    try {
      const data = await apiGet(`/api/projects/${projectId}/processing-jobs/${jobId}`);
      setJob(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load job');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
  }, [projectId, jobId]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this processing job?')) {
      return;
    }
    setCancelling(true);
    try {
      const updated = await apiPost(`/api/projects/${projectId}/processing-jobs/${jobId}/cancel`);
      setJob(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to cancel job');
    } finally {
      setCancelling(false);
    }
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const canCancel = job?.status === 'pending' || job?.status === 'processing';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Job not found'}</p>
          <Link to={`/projects/${projectId}/processing`} className="text-indigo-600 hover:text-indigo-500">
            Back to Processing Jobs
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
            <Link to={`/projects/${projectId}/processing`} className="text-gray-600 hover:text-gray-900">Jobs</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">Job {job.id.slice(0, 8)}...</h1>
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
              <h2 className="text-2xl font-bold text-gray-900">Processing Job</h2>
              <div className="mt-2">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusBadge(job.status)}`}>
                  {job.status}
                </span>
              </div>
            </div>
            {canCancel && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="inline-flex items-center px-4 py-2 border border-red-300 text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Job'}
              </button>
            )}
          </div>

          {job.errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
              <span className="font-medium">Error:</span> {job.errorMessage}
            </div>
          )}

          <div className="border-t border-gray-200 pt-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Job ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono">{job.id}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1 text-sm text-gray-900">{job.status}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Output Format</dt>
                <dd className="mt-1 text-sm text-gray-900">{job.outputFormat}</dd>
              </div>
              {job.recordsProcessed !== undefined && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Records Processed</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {job.recordsProcessed.toLocaleString()}
                    {job.totalRecords ? ` / ${job.totalRecords.toLocaleString()}` : ''}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-gray-500">Data Source ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono text-xs">{job.dataSourceId}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Field Mapping ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono text-xs">{job.fieldMappingId}</dd>
              </div>
              {job.deIdentificationConfigId && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">De-ID Config ID</dt>
                  <dd className="mt-1 text-sm text-gray-900 font-mono text-xs">{job.deIdentificationConfigId}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(job.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(job.updatedAt).toLocaleString()}</dd>
              </div>
              {job.completedAt && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Completed</dt>
                  <dd className="mt-1 text-sm text-gray-900">{new Date(job.completedAt).toLocaleString()}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-6 flex space-x-3">
            <button
              onClick={fetchJob}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              Refresh Status
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
