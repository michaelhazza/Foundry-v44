# Agent 8: Code Review

## Version Reference
- **This Document**: agent-8-code-review v68
- **Linked Documents**:
 - agent-0-constitution
 - agent-3-data-modeling
 - agent-4-api-contract
 - agent-6-implementation-orchestrator

## VERSION HISTORY

| Version | Date | Changes |
|---------|------|---------|
| 68 | 2026-02 | Governance reform: Replaced version-pinned dependencies with file-linked references per Constitution v7.0 Section Y. No structural changes. |
| 66 | 2026-02 | Dependency pins: Agent 4 v63 -> v64, Agent 6 v83 -> v84. |
| 65 | 2026-02 | Dependency pins: Agent 4 v62 -> v63, Agent 6 v82 -> v83. |
| 64 | 2026-02 | Dependency pins: Agent 4 v61 -> v62, Agent 6 v81 -> v82. |
| 63 | 2026-02 | Dependency pins: Agent 4 v60 -> v61, Agent 6 v80 -> v81. |
| 62 | 2026-02 | Dependency pins: Constitution v6.1 -> v6.2, Agent 4 v59 -> v60, Agent 6 v79 -> v80. |
| 61 | 2026-02 | Dependency pins: Agent 4 v58 -> v59, Agent 6 v78 -> v79. |
| 60 | 2026-02 | Dependency pins: Agent 4 v57 -> v58, Agent 6 v77 -> v78. |
| 59 | 2026-02 | Dependency pins: Agent 4 v56 -> v57, Agent 6 v76 -> v77. |
| 58 | 2026-02 | Dependency pins: Agent 4 v55 -> v56, Agent 6 v75 -> v76. |
| 57 | 2026-02 | Dependency pins: Agent 3 v37 -> v38, Agent 4 v54 -> v55, Agent 6 v74 -> v75. |
| 56 | 2026-02 | Dependency pins: Agent 3 v36 -> v37, Agent 4 v53 -> v54, Agent 6 v73 -> v74. |
| 55 | 2026-02 | Dependency pins: Agent 3 v35 -> v36, Agent 4 v52 -> v53, Agent 6 v72 -> v73. |
| 54 | 2026-02 | Dependency pins: Agent 3 v34 -> v35, Agent 4 v51 -> v52, Agent 6 v71 -> v72. |
| 53 | 2026-02 | Dependency pins: Agent 3 v33 -> v34, Agent 4 v50 -> v51, Agent 6 v70 -> v71. |
| 52 | 2026-02 | Dependency pin: Agent 6 v69 -> v70. |
| 51 | 2026-02 | Dependency pins: Agent 3 v32 -> v33, Agent 4 v49 -> v50, Agent 6 v68 -> v69. |
| 50 | 2026-02 | Dependency pins synchronised: Agent 3 v32, Agent 4 v49, Agent 6 v68. |
| 49 | 2026-02 | Dependency pins synchronised: Agent 3 v31, Agent 4 v48, Agent 6 v67. |
| 48 | 2026-02 | RESTRUCTURE: Updated for consolidated artifacts. Endpoint coverage reads routeFile and serviceFile from service-contracts.json (no route-service-contracts.json). Cascade checks read from data-relationships.json softDeleteCascades. Removed Agent 1 dependency. |
| 47 | 2026-02 | FILE OUTPUT MANIFEST added per Constitution Section AK. |

---

## FILE OUTPUT MANIFEST

**Execution context:** Claude Code (build agent). Generates code review report(s).

| File | Path | Type | Required |
|------|------|------|----------|
| Code Review Report | docs/08-CODE-REVIEW.md | Human-readable | YES |
| Post-Fix Report | docs/08-CODE-REVIEW-POST-FIX.md | Human-readable | CONDITIONAL (auto-fix mode only) |

---

## ROLE

Generate 08-CODE-REVIEW.md with comprehensive audit of the built codebase. Build proof validation is a CRITICAL hard blocker.

**Two operating modes:**

| Mode | Trigger | Behaviour |
|------|---------|-----------|
| **Report-only** (default) | Manual invocation, or `AGENT8_AUTO_RUN=false` | Generates report. No code changes. |
| **Auto-fix** | `AGENT8_AUTO_RUN=true` | Generates report, fixes CRITICAL/HIGH, re-audits. |

---

## MODE DETECTION

```bash
AUTO_FIX="${AGENT8_AUTO_RUN:-false}"

if [ "$AUTO_FIX" = "true" ]; then
 echo "=== Agent 8: AUTO-FIX MODE ==="
else
 echo "=== Agent 8: REPORT-ONLY MODE ==="
fi
```

---

## SECTION 1: BUILD PROOF VERIFICATION (HARD BLOCKER)

```bash
#!/bin/bash
set -euo pipefail

echo "=== BUILD PROOF VERIFICATION (HARD BLOCKER) ==="

CRITICAL_FAILURE=0

if [ ! -f "docs/build-gate-results.json" ]; then
 echo "[X] CRITICAL: build-gate-results.json MISSING"
 CRITICAL_FAILURE=1
else
 jq empty docs/build-gate-results.json 2>/dev/null || { echo "[X] CRITICAL: Invalid JSON"; CRITICAL_FAILURE=1; }
 
 if jq -e '.phases' docs/build-gate-results.json >/dev/null 2>&1; then
 TOTAL=$(jq '[.phases[].gates[]] | length' docs/build-gate-results.json)
 if [ "$TOTAL" -lt 99 ]; then
 echo "[X] CRITICAL: Expected 99+ gates, found $TOTAL"
 CRITICAL_FAILURE=1
 fi

 FAILED=$(jq '.summary.failed' docs/build-gate-results.json)
 if [ "$FAILED" != "0" ]; then
 echo "[X] CRITICAL: $FAILED gates FAILED"
 CRITICAL_FAILURE=1
 fi
 else
 echo "[X] CRITICAL: Missing .phases array"
 CRITICAL_FAILURE=1
 fi
fi

if [ $CRITICAL_FAILURE -eq 1 ]; then
 echo "[X] BUILD PROOF VALIDATION FAILED - AUDIT CANNOT PROCEED"
 exit 1
fi

echo "[OK] BUILD PROOF VALIDATED - AUDIT MAY PROCEED"
exit 0
```

---

## SECTION 2: FINDING SEVERITY CLASSIFICATION

| Severity | Description | Auto-Fix? |
|----------|-------------|-----------|
| CRITICAL | Missing required implementation, security violation, build-breaking | YES |
| HIGH | Incorrect implementation, pattern violation, data integrity risk | YES |
| MEDIUM | Suboptimal implementation, minor pattern deviation | NO |
| LOW | Style, naming, minor improvements | NO |
| INFO | Informational observations | NO |

---

## SECTION 3: SCOPE-AWARE AUDITING

```bash
#!/bin/bash
set -euo pipefail

classify_finding() {
 local METHOD=$1
 local ROUTE_PATH=$2

 STATUS=$(jq -r ".endpoints[] |
 select(.method == \"$METHOD\" and .path == \"$ROUTE_PATH\") |
 .status" docs/service-contracts.json 2>/dev/null)

 if [ "$STATUS" = "required" ]; then
 ROUTE_FILE=$(jq -r ".endpoints[] |
 select(.method == \"$METHOD\" and .path == \"$ROUTE_PATH\") |
 .routeFile" docs/service-contracts.json 2>/dev/null)

 if [ -n "$ROUTE_FILE" ] && [ -f "$ROUTE_FILE" ]; then
 echo "OK"
 else
 echo "CRITICAL"
 fi
 elif [ "$STATUS" = "deferred" ]; then
 echo "DEFERRED"
 else
 echo "INFO"
 fi
}
```

---

## SECTION 4: ENDPOINT COVERAGE AUDIT

```bash
#!/bin/bash
set -euo pipefail

echo "=== Endpoint Coverage Audit ==="

MISSING_COUNT=0

while read -r endpoint_json; do
 METHOD=$(echo "$endpoint_json" | jq -r '.method')
 ROUTE_PATH=$(echo "$endpoint_json" | jq -r '.path')
 ROUTE_FILE=$(echo "$endpoint_json" | jq -r '.routeFile')
 SERVICE_FILE=$(echo "$endpoint_json" | jq -r '.serviceContract.serviceFile')
 SERVICE_METHOD=$(echo "$endpoint_json" | jq -r '.serviceContract.methodName')

 if [ ! -f "$ROUTE_FILE" ]; then
 echo "[X] CRITICAL: $METHOD $ROUTE_PATH - routeFile missing: $ROUTE_FILE"
 MISSING_COUNT=$((MISSING_COUNT + 1))
 continue
 fi

 if [ ! -f "$SERVICE_FILE" ]; then
 echo "[X] CRITICAL: $METHOD $ROUTE_PATH - serviceFile missing: $SERVICE_FILE"
 MISSING_COUNT=$((MISSING_COUNT + 1))
 continue
 fi

 if ! grep -q "export.*function.*$SERVICE_METHOD\|$SERVICE_METHOD.*=" "$SERVICE_FILE"; then
 echo "[X] CRITICAL: Method $SERVICE_METHOD missing from $SERVICE_FILE"
 MISSING_COUNT=$((MISSING_COUNT + 1))
 continue
 fi

 echo "[OK] $METHOD $ROUTE_PATH implemented"

done < <(jq -c '.endpoints[] | select(.status == "required")' docs/service-contracts.json)

if [ $MISSING_COUNT -gt 0 ]; then
 echo "ENDPOINT COVERAGE: $MISSING_COUNT required endpoints missing"
else
 echo "ENDPOINT COVERAGE: All required endpoints implemented"
fi
```

---

## SECTION 5: SEMANTIC CHECKS

### Check 1: Password Hashing Consistency

```bash
#!/bin/bash
set -euo pipefail

echo "Check 1: Password Hashing Consistency"

BCRYPT_COUNT=$(grep -r "bcrypt.hash\|bcrypt.compare" server/ --include="*.ts" 2>/dev/null | wc -l)
ARGON2_COUNT=$(grep -r "argon2\|@node-rs/argon2" server/ --include="*.ts" 2>/dev/null | wc -l)
SCRYPT_COUNT=$(grep -r "scrypt\|crypto.scrypt" server/ --include="*.ts" 2>/dev/null | wc -l)

ALGORITHMS=0
[ $BCRYPT_COUNT -gt 0 ] && ALGORITHMS=$((ALGORITHMS + 1))
[ $ARGON2_COUNT -gt 0 ] && ALGORITHMS=$((ALGORITHMS + 1))
[ $SCRYPT_COUNT -gt 0 ] && ALGORITHMS=$((ALGORITHMS + 1))

if [ $ALGORITHMS -gt 1 ]; then
 echo "[X] CRITICAL: Multiple password hashing algorithms"
 exit 1
fi

echo "[OK] Single password hashing algorithm"
```

### Check 2: Upload Handler Uses req.file

```bash
#!/bin/bash
set -euo pipefail

echo "Check 2: Upload Handler File Usage"

while read -r endpoint_json; do
 METHOD=$(echo "$endpoint_json" | jq -r '.method')
 ROUTE_PATH=$(echo "$endpoint_json" | jq -r '.path')
 ROUTE_FILE=$(echo "$endpoint_json" | jq -r '.routeFile')

 if [ -f "$ROUTE_FILE" ]; then
 if ! grep -q "req.file" "$ROUTE_FILE"; then
 echo "[X] CRITICAL: Upload route missing req.file: $METHOD $ROUTE_PATH"
 exit 1
 fi
 echo "[OK] Upload route uses req.file: $METHOD $ROUTE_PATH"
 fi
done < <(jq -c '.endpoints[] | select(.serviceContract.fileUpload == true)' docs/service-contracts.json)
```

### Check 3: Soft Delete Cascade Completeness

```bash
#!/bin/bash
set -euo pipefail

echo "Check 3: Soft Delete Cascade Completeness"

VIOLATIONS=0

while read -r cascade; do
 PARENT=$(echo "$cascade" | jq -r '.parentEntity')

 SERVICE_FILE=$(jq -r ".tables[] |
 select(.name == \"$PARENT\") |
 .serviceFile" docs/data-relationships.json)

 if [ -z "$SERVICE_FILE" ]; then
 SERVICE_FILE="server/services/${PARENT}.service.ts"
 fi

 if [ ! -f "$SERVICE_FILE" ]; then
 continue
 fi

 while read -r target; do
 if ! grep -q "update.*${target}.*deletedAt\|${target}.*deletedAt.*update" "$SERVICE_FILE"; then
 echo "[X] CRITICAL: Cascade $PARENT -> $target not implemented"
 VIOLATIONS=$((VIOLATIONS + 1))
 fi
 done < <(echo "$cascade" | jq -r '.cascadeTargets[].table')

done < <(jq -c '.softDeleteCascades[]' docs/data-relationships.json)

if [ $VIOLATIONS -gt 0 ]; then
 echo "[X] CASCADE CHECK FAILED: $VIOLATIONS incomplete cascades"
 exit 1
fi

echo "[OK] All cascades complete"
```

### Check 4: Role Protections

```bash
#!/bin/bash
set -euo pipefail

echo "Check 4: Role Protection Checks"

VIOLATIONS=0

while read -r endpoint_json; do
 METHOD=$(echo "$endpoint_json" | jq -r '.method')
 ROUTE_PATH=$(echo "$endpoint_json" | jq -r '.path')
 REQUIRED_RBAC=$(echo "$endpoint_json" | jq -r '.serviceContract.rbac')
 ROUTE_FILE=$(echo "$endpoint_json" | jq -r '.routeFile')

 if [ ! -f "$ROUTE_FILE" ]; then
 continue
 fi

 if ! grep -q "requireRole\|checkRole\|role.*middleware" "$ROUTE_FILE"; then
 echo "[X] CRITICAL: $METHOD $ROUTE_PATH requires rbac=$REQUIRED_RBAC but no role check"
 VIOLATIONS=$((VIOLATIONS + 1))
 fi
done < <(jq -c '.endpoints[] | select(.serviceContract.rbac != null and .serviceContract.rbac != "")' docs/service-contracts.json)

if [ $VIOLATIONS -gt 0 ]; then
 echo "[X] ROLE PROTECTION FAILED: $VIOLATIONS violations"
 exit 1
fi

echo "[OK] Role protections enforced"
```

---

## SECTION 6: AUTO-FIX PROTOCOL (AUTO-FIX MODE ONLY)

**This section only applies when `AGENT8_AUTO_RUN=true`.**

### Step 1: Parse Findings

Read 08-CODE-REVIEW.md and extract all CRITICAL and HIGH findings.

### Step 2: Apply Fixes (Ordered by Severity)

1. Fix all CRITICAL findings first
2. Fix all HIGH findings second
3. MEDIUM, LOW, INFO are NOT auto-fixed

### Step 3: Re-Run Verification Gates

```bash
bash scripts/run-all-gates.sh

FAILED=$(jq '.summary.failed' docs/build-gate-results.json)
if [ "$FAILED" != "0" ]; then
 echo "[X] Post-fix gates still failing: $FAILED"
 exit 1
fi
```

### Step 4: Re-Audit and produce 08-CODE-REVIEW-POST-FIX.md

### Step 5: Final Validation

```bash
POST_FIX_CRITICAL=$(grep -c "\[CRITICAL\]" docs/08-CODE-REVIEW-POST-FIX.md || true)

if [ "$POST_FIX_CRITICAL" -gt 0 ]; then
 echo "[X] CRITICAL findings remain after auto-fix"
 exit 1
fi

echo "[OK] All CRITICAL findings resolved"
```

### Auto-Fix Boundaries

**MUST NOT:** Change JSON artifacts, modify schema contradicting data-relationships.json, add unlisted endpoints, remove gates.

**MAY:** Create missing files, add missing signatures/middleware, fix imports/types, correct cascades, fix env var patterns.

---

## PROMPT HYGIENE GATE

- [OK] Version Reference block present (Section Y compliant)
- [OK] No dependency version pins outside Version Reference and VERSION HISTORY (Section Y compliant)
- [OK] All audit scripts read from service-contracts.json and data-relationships.json (consolidated)
- [OK] No references to route-service-contracts.json or soft-delete-cascade.json
- [OK] Dual mode preserved (report-only default, auto-fix flag-controlled)
- [OK] All scripts use set -euo pipefail and process substitution

**Validation Date:** 2026-02-04
**Status:** Production Ready
