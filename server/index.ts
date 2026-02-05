import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { corsMiddleware } from './middleware/cors.js';
import { config } from './lib/config.js';

import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import organisationRoutes from './routes/organisation.routes.js';
import usersRoutes from './routes/users.routes.js';
import projectsRoutes from './routes/projects.routes.js';
import dataSourcesRoutes from './routes/dataSources.routes.js';
import canonicalSchemasRoutes from './routes/canonicalSchemas.routes.js';
import fieldMappingsRoutes from './routes/fieldMappings.routes.js';
import deIdentificationConfigsRoutes from './routes/deIdentificationConfigs.routes.js';
import processingJobsRoutes from './routes/processingJobs.routes.js';
import datasetsRoutes from './routes/datasets.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(corsMiddleware);
app.use(express.json());
app.use(cookieParser());

// Ensure req.body is an object for JSON requests (reject arrays, null, etc.)
app.use((req, res, next) => {
  if (['POST', 'PATCH', 'PUT'].includes(req.method) && req.body !== undefined) {
    if (req.body === null || Array.isArray(req.body) || typeof req.body !== 'object') {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }
  }
  next();
});

// Routes
app.use(healthRoutes);
app.use(authRoutes);
app.use(organisationRoutes);
app.use(usersRoutes);
app.use(projectsRoutes);
app.use(dataSourcesRoutes);
app.use(canonicalSchemasRoutes);
app.use(fieldMappingsRoutes);
app.use(deIdentificationConfigsRoutes);
app.use(processingJobsRoutes);
app.use(datasetsRoutes);

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

// Serve static files in production
if (config.isProduction) {
  const publicDir = path.resolve(__dirname, '../dist/public');
  app.use(express.static(publicDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });
}

const host = config.isProduction ? '0.0.0.0' : '127.0.0.1';
const port = config.apiPort;

app.listen(port, host, () => {
  console.log(`Server running on http://${host}:${port}`);
});

export default app;
