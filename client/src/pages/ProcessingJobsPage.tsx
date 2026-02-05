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
  createdAt: string;
}

interface DataSource {
  id: string;
  name: string;
}

interface FieldMapping {
  id: string;
  name: string;
}

interface DeIdConfig {
  id: string;
  name: string;
}

export default function ProcessingJobsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<ProcessingJob[]>([]);
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [fieldMappings, setFieldMappings] = useState<FieldMapping[]>([]);
  const [deidConfigs, setDeidConfigs] = useState<DeIdConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create form state
  const [showForm, setShowForm] = useState(false);
  const [selectedDataSourceId, setSelectedDataSourceId] = useState('');
  const [selectedFieldMappingId, setSelectedFieldMappingId] = useState('');
  const [selectedDeIdConfigId, setSelectedDeIdConfigId] = useState('');
  const [outputFormat, setOutputFormat] = useState('conversationalJsonl');
  const [creating, setCreating] = useState(false);

  const fetchData = async () => {
    try {
      const [jobsData, sourcesData, mappingsData, configsData] = await Promise.all([
        apiGet(`/api/projects/${projectId}/processing-jobs`),
        apiGet(`/api/projects/${projectId}/data-sources`),
        apiGet(`/api/projects/${projectId}/field-mappings`),
        apiGet(`/api/projects/${projectId}/deid-configs`),
      ]);
      setJobs(Array.isArray(jobsData) ? jobsData : jobsData.processingJobs || jobsData.jobs || jobsData.data || []);
      setDataSources(Array.isArray(sourcesData) ? sourcesData : sourcesData.dataSources || sourcesData.data || []);
      setFieldMappings(Array.isArray(mappingsData) ? mappingsData : mappingsData.fieldMappings || mappingsData.data || []);
      setDeidConfigs(Array.isArray(configsData) ? configsData : configsData.deIdConfigs || configsData.configs || configsData.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [projectId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const body: Record<string, string> = {
        dataSourceId: selectedDataSourceId,
        fieldMappingId: selectedFieldMappingId,
        outputFormat,
      };
      if (selectedDeIdConfigId) {
        body.deIdentificationConfigId = selectedDeIdConfigId;
      }
      await apiPost(`/api/projects/${projectId}/processing-jobs`, body);
      setSelectedDataSourceId('');
      setSelectedFieldMappingId('');
      setSelectedDeIdConfigId('');
      setOutputFormat('conversationalJsonl');
      setShowForm(false);
      await fetchData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create processing job');
    } finally {
      setCreating(false);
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

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 space-x-4">
            <Link to="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>
            <span className="text-gray-300">/</span>
            <Link to={`/projects/${projectId}`} className="text-gray-600 hover:text-gray-900">Project</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">Processing Jobs</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="mb-6 flex justify-between items-center">
          <h2 className="text-lg font-medium text-gray-900">Processing Jobs</h2>
          <button
            onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            {showForm ? 'Cancel' : 'New Job'}
          </button>
        </div>

        {showForm && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create Processing Job</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Data Source</label>
                <select
                  required
                  value={selectedDataSourceId}
                  onChange={(e) => setSelectedDataSourceId(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">Select a data source</option>
                  {dataSources.map((ds) => (
                    <option key={ds.id} value={ds.id}>{ds.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Field Mapping</label>
                <select
                  required
                  value={selectedFieldMappingId}
                  onChange={(e) => setSelectedFieldMappingId(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">Select a field mapping</option>
                  {fieldMappings.map((fm) => (
                    <option key={fm.id} value={fm.id}>{fm.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  De-Identification Config (optional)
                </label>
                <select
                  value={selectedDeIdConfigId}
                  onChange={(e) => setSelectedDeIdConfigId(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="">None</option>
                  {deidConfigs.map((dc) => (
                    <option key={dc.id} value={dc.id}>{dc.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Output Format</label>
                <select
                  required
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  <option value="conversationalJsonl">Conversational JSONL</option>
                  <option value="qaPairs">QA Pairs</option>
                  <option value="structuredJson">Structured JSON</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Start Job'}
              </button>
            </form>
          </div>
        )}

        {loading && (
          <div className="text-center py-12 text-gray-500">Loading processing jobs...</div>
        )}

        {!loading && jobs.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No processing jobs yet. Create one to start transforming your data.
          </div>
        )}

        {!loading && jobs.length > 0 && (
          <div className="bg-white shadow overflow-hidden rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Output Format</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        to={`/projects/${projectId}/processing/${job.id}`}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                      >
                        {job.id.slice(0, 8)}...
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge(job.status)}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {job.outputFormat}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(job.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
