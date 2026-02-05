import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { apiGet, apiPost, apiPatch, apiDelete } from '../lib/api';

interface CanonicalSchema {
  id: string;
  name: string;
  version?: string;
  schemaDefinition?: Record<string, unknown>;
  description?: string;
  fields?: Array<{ name: string; type: string }>;
  createdAt: string;
  updatedAt?: string;
}

export default function SchemasPage() {
  const navigate = useNavigate();
  const [schemas, setSchemas] = useState<CanonicalSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSchemaDefinition, setNewSchemaDefinition] = useState('{}');
  const [creating, setCreating] = useState(false);

  const fetchSchemas = async () => {
    try {
      const data = await apiGet('/api/canonical-schemas');
      setSchemas(Array.isArray(data) ? data : data.schemas || data.data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load schemas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchemas();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(newSchemaDefinition);
      } catch {
        setError('Invalid JSON in schema definition');
        setCreating(false);
        return;
      }
      await apiPost('/api/canonical-schemas', {
        name: newName,
        schemaDefinition: parsed,
      });
      setNewName('');
      setNewSchemaDefinition('{}');
      setShowForm(false);
      await fetchSchemas();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create schema');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard" className="text-gray-600 hover:text-gray-900">Dashboard</Link>
              <span className="text-gray-300">/</span>
              <h1 className="text-xl font-bold text-gray-900">Canonical Schemas</h1>
            </div>
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              {showForm ? 'Cancel' : 'New Schema'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {showForm && (
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create Canonical Schema</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Schema Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="e.g., Patient Record Schema"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Schema Definition (JSON)</label>
                <textarea
                  required
                  value={newSchemaDefinition}
                  onChange={(e) => setNewSchemaDefinition(e.target.value)}
                  rows={8}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-mono"
                  placeholder='{"fields": [{"name": "id", "type": "string"}]}'
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create Schema'}
              </button>
            </form>
          </div>
        )}

        {loading && (
          <div className="text-center py-12 text-gray-500">Loading schemas...</div>
        )}

        {!loading && schemas.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            No canonical schemas found. Create one to get started.
          </div>
        )}

        {!loading && schemas.length > 0 && (
          <div className="bg-white shadow overflow-hidden rounded-lg">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Version</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {schemas.map((schema) => (
                  <tr key={schema.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        to={`/schemas/${schema.id}`}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                      >
                        {schema.name}
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {schema.version ? `v${schema.version}` : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(schema.createdAt).toLocaleDateString()}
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
