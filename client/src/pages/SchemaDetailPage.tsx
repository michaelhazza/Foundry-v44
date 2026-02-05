import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPost, apiPatch, apiDelete } from '../lib/api';

interface CanonicalSchema {
  id: string;
  name: string;
  version?: string;
  description?: string;
  schemaDefinition?: Record<string, unknown>;
  fields?: Array<{ name: string; type: string; required?: boolean; description?: string }>;
  createdAt: string;
  updatedAt: string;
}

export default function SchemaDetailPage() {
  const { schemaId } = useParams<{ schemaId: string }>();
  const navigate = useNavigate();
  const [schema, setSchema] = useState<CanonicalSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSchemaDefinition, setEditSchemaDefinition] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSchema = async () => {
      try {
        const data = await apiGet(`/api/canonical-schemas/${schemaId}`);
        setSchema(data);
        setEditName(data.name);
        setEditSchemaDefinition(
          JSON.stringify(data.schemaDefinition || data.fields || {}, null, 2)
        );
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load schema');
      } finally {
        setLoading(false);
      }
    };
    fetchSchema();
  }, [schemaId]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(editSchemaDefinition);
      } catch {
        setError('Invalid JSON in schema definition');
        setSaving(false);
        return;
      }
      const updated = await apiPatch(`/api/canonical-schemas/${schemaId}`, {
        name: editName,
        schemaDefinition: parsed,
      });
      setSchema(updated);
      setEditing(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update schema');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this schema? This action cannot be undone.')) {
      return;
    }
    try {
      await apiDelete(`/api/canonical-schemas/${schemaId}`);
      navigate('/schemas');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete schema');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading schema...</p>
      </div>
    );
  }

  if (!schema) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Schema not found'}</p>
          <Link to="/schemas" className="text-indigo-600 hover:text-indigo-500">
            Back to Schemas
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
            <Link to="/schemas" className="text-gray-600 hover:text-gray-900">Schemas</Link>
            <span className="text-gray-300">/</span>
            <h1 className="text-xl font-bold text-gray-900">{schema.name}</h1>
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
              <h2 className="text-2xl font-bold text-gray-900">{schema.name}</h2>
              {schema.version && (
                <p className="mt-1 text-sm text-gray-500">Version {schema.version}</p>
              )}
              {schema.description && (
                <p className="mt-2 text-sm text-gray-600">{schema.description}</p>
              )}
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
                <label className="block text-sm font-medium text-gray-700">Schema Definition (JSON)</label>
                <textarea
                  value={editSchemaDefinition}
                  onChange={(e) => setEditSchemaDefinition(e.target.value)}
                  rows={12}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-mono"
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
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <dt className="text-sm font-medium text-gray-500">Schema ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono text-xs">{schema.id}</dd>
              </div>
              {schema.version && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Version</dt>
                  <dd className="mt-1 text-sm text-gray-900">{schema.version}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm font-medium text-gray-500">Created</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(schema.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated</dt>
                <dd className="mt-1 text-sm text-gray-900">{new Date(schema.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>

            {schema.schemaDefinition && (
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-500 mb-2">Schema Definition</h3>
                <pre className="bg-gray-50 rounded-md p-4 text-sm text-gray-800 overflow-x-auto">
                  {JSON.stringify(schema.schemaDefinition, null, 2)}
                </pre>
              </div>
            )}

            {schema.fields && schema.fields.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-3">
                  Fields ({schema.fields.length})
                </h3>
                <div className="bg-gray-50 rounded-md overflow-hidden">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left font-medium text-gray-700 px-4 py-2">Name</th>
                        <th className="text-left font-medium text-gray-700 px-4 py-2">Type</th>
                        <th className="text-left font-medium text-gray-700 px-4 py-2">Required</th>
                        <th className="text-left font-medium text-gray-700 px-4 py-2">Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schema.fields.map((field, index) => (
                        <tr key={index} className="border-b border-gray-100">
                          <td className="px-4 py-2 font-mono text-gray-900">{field.name}</td>
                          <td className="px-4 py-2 text-gray-600">{field.type}</td>
                          <td className="px-4 py-2 text-gray-600">{field.required ? 'Yes' : 'No'}</td>
                          <td className="px-4 py-2 text-gray-500">{field.description || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!schema.schemaDefinition && (!schema.fields || schema.fields.length === 0) && (
              <p className="text-sm text-gray-500">No schema definition or fields defined.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
