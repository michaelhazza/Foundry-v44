# System Architecture

## Version Reference
- **This Document**: 02-ARCHITECTURE.md v1.0
- **Linked Documents**:
  - env-manifest.json

## Document Purpose

This document provides architectural decisions, directory structure templates, and configuration guidance for the AI-Ready Data Transformation Platform. It is a reference document for Claude Code implementation - not a required build artifact.

---

## ADR-001: Server Binding and Port Configuration

**Status:** Accepted

**Context:** The application needs clear port configuration for both development and production environments to avoid conflicts and confusion.

**Decision:**

| Environment | Process | Port | Purpose |
|-------------|---------|------|---------|
| **Production** | Express | 5000 | Serves SPA static files + API endpoints |
| **Development** | Vite dev server | 5000 | Serves React with HMR, proxies /api to Express |
| **Development** | Express API | 3001 | API-only server, receives proxied requests from Vite |

**Consequences:**
- Production deployments expose only port 5000
- Development requires both processes running
- Vite config must proxy `/api/*` requests to `http://localhost:3001`
- Express binds to `0.0.0.0` in production for container compatibility
- Express binds to `127.0.0.1` in development for security

**Enforcement:** Enforced by Agent 6 generated server startup logic and Vite configuration during implementation phase.

---

## ADR-002: Database and ORM

**Status:** Accepted

**Context:** Multi-tenant SaaS application requiring reliable relational database with strong typing.

**Decision:**
- PostgreSQL as primary database
- Drizzle ORM for type-safe database operations
- Connection pooling via `pg` driver
- All queries must include `organisationId` filter for tenant isolation (enforced at service layer)

**Consequences:**
- Strong TypeScript integration with database schema
- Migration-based schema management
- Service functions must accept `organisationId` parameter

---

## ADR-003: Authentication Strategy

**Status:** Accepted

**Context:** Secure authentication for multi-tenant application with role-based access control.

**Decision:**
- JWT-based authentication with access and refresh tokens
- Access token: 15-minute expiry, stored in memory
- Refresh token: 7-day expiry, HTTP-only secure cookie
- bcrypt for password hashing (cost factor 12)
- Two roles: `admin` and `member` per scope-manifest

**Consequences:**
- Stateless authentication enables horizontal scaling
- Refresh token rotation on each use
- Password complexity: minimum 8 characters with complexity requirements

---

## ADR-004: File Upload Architecture

**Status:** Accepted

**Context:** Platform accepts CSV, Excel, and JSON file uploads up to 50MB.

**Decision:**
- Multer middleware for multipart form handling
- MIME type validation required (whitelist: `text/csv`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `application/json`)
- Magic number validation optional (defence in depth)
- Uploaded files stored in `uploads/` directory with UUID filenames
- 30-day retention with automatic purge (per scope-manifest retention policy)

**Allowed MIME Types:**
```typescript
const ALLOWED_MIME_TYPES = [
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/json'
];
```

**Consequences:**
- Files encrypted at rest when ENCRYPTION_KEY is present
- File metadata stored in `dataSources` table
- Background job handles retention purge

---

## ADR-005: CORS Configuration

**Status:** Accepted

**Context:** Production security requires explicit CORS origin - wildcard is forbidden.

**Decision:**
- CORS origin derived from `APP_URL` environment variable
- No wildcard (`*`) allowed in production
- Credentials enabled for cookie-based refresh tokens
- Preflight caching: 86400 seconds (24 hours)

**Configuration:**
```typescript
const corsOptions = {
  origin: process.env.APP_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400
};
```

**Consequences:**
- `APP_URL` must be set correctly for each environment
- Cross-origin requests from unknown origins are rejected

**Enforcement:** Enforced by Agent 6 generated `verify-no-wildcard-cors.sh` verification gate during build phase.

---

## ADR-006: Encryption Architecture

**Status:** Accepted

**Context:** GDPR compliance requires encryption at rest for source data containing PII. De-identification is a separate, irreversible process.

**Decision:**

**Two distinct concerns - do not conflate:**

1. **Encryption at rest** (reversible, key-based):
   - Applies to uploaded source files during 30-day retention window
   - Uses AES-256-GCM with ENCRYPTION_KEY
   - Enables secure storage before processing
   - Decrypted only for processing pipeline input

2. **De-identification** (irreversible, one-way):
   - Applies during processing pipeline
   - Actions: mask, hash, redact, tokenise, drop
   - Output datasets contain no recoverable PII
   - Dataset reads should NOT require decryption - PII already removed

**Key point:** Datasets are the output of de-identification. They should not contain encrypted PII that needs decryption. If a dataset field needs decryption to read, the de-identification pipeline has a bug.

**Implementation:**
```typescript
// server/lib/encryption.ts
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

export function encrypt(plaintext: Buffer, key: Buffer): Buffer {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]);
}

export function decrypt(ciphertext: Buffer, key: Buffer): Buffer {
  const iv = ciphertext.subarray(0, IV_LENGTH);
  const authTag = ciphertext.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = ciphertext.subarray(IV_LENGTH + AUTH_TAG_LENGTH);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}
```

**Consequences:**
- ENCRYPTION_KEY must be 32 bytes (64 hex characters)
- Key rotation requires re-encryption of active source files
- encryption.ts only generated when ENCRYPTION_KEY condition applies

---

## ADR-007: Health Check Endpoint

**Status:** Accepted

**Context:** Infrastructure monitoring requires health endpoint with database connectivity verification.

**Decision:**
- Endpoint: `GET /health`
- Response includes database connectivity check
- Returns 200 OK when healthy, 503 when degraded

**Response Schema:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-05T12:00:00.000Z",
  "checks": {
    "database": {
      "status": "healthy",
      "latencyMs": 5
    }
  }
}
```

**Consequences:**
- Load balancers can use `/health` for routing decisions
- Database issues surface immediately via health check

---

## Directory Structure

```
/
├── client/
│   ├── src/
│   │   ├── components/         # Shared UI components
│   │   ├── pages/              # Route-level page components
│   │   ├── lib/
│   │   │   ├── api.ts          # API client (canonical path)
│   │   │   └── ErrorBoundary.tsx
│   │   ├── hooks/              # Custom React hooks
│   │   ├── App.tsx             # Root component with routing
│   │   └── main.tsx            # Entry point
│   └── index.html
├── server/
│   ├── db/
│   │   ├── index.ts            # Database connection
│   │   ├── schema/             # Drizzle schema definitions
│   │   └── migrations/         # SQL migrations
│   ├── lib/
│   │   ├── env.ts              # Environment validation
│   │   ├── auth.ts             # JWT utilities
│   │   ├── encryption.ts       # AES-256-GCM (conditional)
│   │   └── config.ts           # Application config
│   ├── middleware/
│   │   ├── auth.ts             # Authentication middleware
│   │   ├── cors.ts             # CORS configuration
│   │   └── validate.ts         # Request validation
│   ├── routes/                 # Express route handlers
│   ├── services/               # Business logic layer
│   └── index.ts                # Server entry point
├── uploads/                    # Uploaded files (gitignored)
├── scripts/                    # Build and verification scripts
├── docs/                       # Specification artifacts
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── drizzle.config.ts
```

---

## Required Configuration Files

### vite.config.ts

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './client/src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist/public',
    emptyOutDir: true,
  },
});
```

### tailwind.config.js

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

### postcss.config.js

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": ".",
    "paths": {
      "@/*": ["./client/src/*"],
      "@server/*": ["./server/*"]
    }
  },
  "include": ["client/src/**/*", "server/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### drizzle.config.ts

```typescript
import type { Config } from 'drizzle-kit';

export default {
  schema: './server/db/schema/*',
  out: './server/db/migrations',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

---

## Environment Validation Pattern

The following pattern demonstrates correct handling of all three environment variable categories as defined in env-manifest.json.

```typescript
// server/lib/env.ts
import { z } from 'zod';

// Base schema for always-required variables
const baseSchema = z.object({
  DATABASE_URL: z.string().startsWith('postgresql://'),
  JWT_SECRET: z.string().min(32),
  APP_URL: z.string().url().refine(url => !url.endsWith('/'), 'No trailing slash'),
  PORT: z.string().default('5000'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MAX_UPLOAD_SIZE_MB: z.string().default('50'),
});

// Parse base schema first
const baseEnv = baseSchema.parse(process.env);

// Conditionally required: ENCRYPTION_KEY
// This application processes PII - encryption at rest is required.
// - Production: MUST be present (fail if missing)
// - Development/Test: SHOULD be present (warn if missing)
let ENCRYPTION_KEY: string | undefined;

if (process.env.ENCRYPTION_KEY) {
  if (process.env.ENCRYPTION_KEY.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes)');
  }
  ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
} else if (baseEnv.NODE_ENV === 'production') {
  throw new Error(
    'ENCRYPTION_KEY is required in production. ' +
    'Reason: GDPR compliance - source data containing PII must be encrypted at rest.'
  );
} else {
  console.warn(
    '[WARN] ENCRYPTION_KEY not set - source file encryption disabled. ' +
    'This is acceptable in development but MUST be set in production.'
  );
}

export const env = {
  ...baseEnv,
  ENCRYPTION_KEY,
  // Derived values
  maxUploadSizeBytes: parseInt(baseEnv.MAX_UPLOAD_SIZE_MB, 10) * 1024 * 1024,
};

export type Env = typeof env;
```

**Key implementation points:**
1. Required variables use Zod schema and fail immediately if invalid
2. Conditionally required variables are validated separately with environment-aware logic
3. Production mode enforces security requirements strictly
4. Development mode warns but allows startup for convenience
5. Warning messages explain WHY the variable matters

---

## Verification Gates

The following gates are specifications for Agent 6 to extract and generate as `scripts/verify-*.sh` files:

1. **verify-env-manifest-schema.sh** - Validates env-manifest.json has all 6 required fields per variable
2. **verify-config-files-required.sh** - Confirms required config files exist
3. **verify-health-db-connectivity.sh** - Tests health endpoint returns database check
4. **verify-no-wildcard-cors.sh** - Scans for forbidden `origin: '*'` patterns
5. **verify-encryption-binary.sh** - When ENCRYPTION_KEY condition applies, confirms encryption.ts exists and is used

---

## Downstream Handoff

**To Agent 6 (Implementation):**
- Use ADRs for implementation decisions
- Generate encryption.ts when ENCRYPTION_KEY condition applies
- Use Environment Validation Pattern for server/lib/env.ts
- Ensure port configuration matches ADR-001

---

## Document Hygiene

- [OK] Version Reference block present
- [OK] ADR port configuration explicit for dev vs prod
- [OK] Encryption-vs-deidentification boundary clearly separated
- [OK] Environment Validation Pattern with conditionallyRequired handling
- [OK] Forward-reference attribution for verification gates
