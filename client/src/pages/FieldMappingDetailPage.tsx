import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPatch, apiDelete } from '../lib/api';

interface FieldMapping {
  id: string;
  name: string;
  canonicalSchemaId: string;
  mappings?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

interface CanonicalSchema {
  id: string;
  name: string;
  version: string;
  fields?: Array<{ name: string; type: string }>;
}

export default function FieldMappingDetailPage() {
  const { projectId, mappingId } = useParams<{ projectId: string; mappingId: string }>();
  const navigate = useNavigate();
  const [mapping, setMapping] = useState<FieldMapping | null>(null);
  const [schemas, setSchemas] = useState<CanonicalSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSchemaId, setEditSchemaId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mappingData, schemasData] = await Promise.all([
          apiGet(`/api/projects/${projectId}/field-mappings/${mappingId}`),
          apiGet('/api/canonical-schemas'),
        ]);
        setMapping(mappingData);
        setEditName(mappingData.name);
        setEditSchemaId(mappingData.canonicalSchemaId);
        setSchemas(Array.isArray(schemasData) ? schemasData : schemasData.schemas || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load mapping');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId, mappingId]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const updated = await apiPatch(`/api/projects/${projectId}/field-mappings/${mappingId}`, {
        name: editName,
        canonicalSchemaId: editSchemaId,
      });
      setMapping(updated);
      setEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update mapping');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this field mapping?')) {
      return;
    }
    try {
      await apiDelete(`/api/projects/${projectId}/field-mappings/${mappingId}`);
      navigate(`/projects/${projectId}/mappings`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete mapping');
    }
  };

  const getSchemaName = (schemaId: string) => {
    const schema = schemas.find((s) => s.id === schemaId);
    return schema ? `${schema.name} (v${schema.version})` : schemaId;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading field mapping...</p>
      </div>
    );
  }

  if (!mapping) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Field mapping not found'}</p>
          <Link to={`/projects/${projectId}/mappings`} className="text-indigo-600 hover:text-indigo-500">
            Back to Field Mappings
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
            <Link to={`/projects/${projectId}/mappings`} className="text-gray-600 hover:text-gray-900">Mappings</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">{mapping.name}</h1>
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
              <h2 className="text-2xl font-bold text-gray-900">{mapping.name}</h2>
              <p className="mt-1 text-sm text-gray-500">
                Schema: {getSchemaName(mapping.canonicalSchemaId)}
              </p>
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
              <div>
                <label className="block text-sm font-medium text-gray-700">Canonical Schema</label>
                <select
                  value={editSchemaId}
                  onChange={(e) => setEditSchemaId(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                >
                  {schemas.map((schema) => (
                    <option key={schema.id} value={schema.id}>
                      {schema.name} (v{schema.version})
                    </option>
                  ))}
                </select>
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
                <dt className="text-sm font-medium text-gray-500">Canonical Schema</dt>
                <dd className="mt-1 text-sm text-gray-900">{getSchemaName(mapping.canonicalSchemaId)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(mapping.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(mapping.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>

            {mapping.mappings && Object.keys(mapping.mappings).length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Field Mappings</h3>
                <div className="bg-gray-50 rounded-md p-4">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left font-medium text-gray-700 pb-2">Source Field</th>
                        <th className="text-left font-medium text-gray-700 pb-2">Target Field</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(mapping.mappings).map(([source, target]) => (
                        <tr key={source}>
                          <td className="py-1 text-gray-900">{source}</td>
                          <td className="py-1 text-gray-900">{target}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
