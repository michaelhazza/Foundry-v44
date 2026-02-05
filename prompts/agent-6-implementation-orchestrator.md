# Agent 6: Implementation Orchestrator

## Version Reference
- **This Document**: agent-6-implementation-orchestrator v96
- **Linked Documents**:
  - agent-0-constitution
  - agent-1-product-definition
  - agent-2-system-architecture
  - agent-3-data-modeling
  - agent-4-api-contract
  - agent-5-ui-specification

## VERSION HISTORY

| Version | Date | Changes |
|---------|------|---------|
| 96 | 2026-02 | Final consistency pass: (1) Confirmed zero encoding artifacts (heredoc rebuild in v95 already cleaned them). (2) Formally declared healthCheck as a framework constant in Acceptable Hardcoded Values with rationale (Agent 4 schema guarantee, distinct from path hardcoding). (3) Fixed build execution order inconsistency: hygiene gate now correctly says "stops after Step 5" matching the actual step list. |
| 95 | 2026-02 | Anti-copy-contamination: (1) Removed all concrete application-specific literals from BANNED PATTERNS table -- replaced with natural-language descriptions so model cannot pattern-copy them into output. (2) Rewrote Rule 7 audit to be fully artifact-driven -- discovers what to scan for at runtime by reading the actual artifacts, so the audit script itself contains zero application literals. (3) Added HARD RULE: generated scripts must not contain any value that exists in input artifacts as a concrete value. (4) Verified zero encoding artifacts. |
| 94 | 2026-02 | Rule 6 expanded: Added BANNED PATTERNS table covering all 6 violation categories (soft-delete columns, health endpoints, source directories, middleware names, implementation pattern greps, framework-specific keywords). Added REPLACEMENT PATTERNS for each. Added Rule 7: POST-GENERATION AUDIT as mandatory grep-based self-check before completion. PRE-COMPLETION VERIFICATION now includes automated hardcoding scan. |
| 93 | 2026-02 | Rule 6 rewritten: Removed all WRONG examples containing app-specific literals (GPT was copying them into output). Rule now shows ONLY the correct artifact-derived patterns. Zero app-specific string literals remain in prompt. |
| 92 | 2026-02 | Audit fixes: (1) gate-splitter.sh now fails immediately on duplicate FILE blocks (prevents silent overwrite). (2) Strict content rules for gate-scripts-reference.md - FILE blocks only, no catalogue snippets. (3) Rule 6 strengthened with explicit banned patterns table. |
| 91 | 2026-02 | Audit fixes: (1) Preflight scope clarified - checks 5 spec JSONs + gate-scripts-reference.md only, NOT build outputs. (2) Post-split verification added to gate-splitter.sh (shebang + syntax checks). (3) New Rule 6: No Hardcoded Application Values - scripts must derive all field names/paths from JSON artifacts. (4) Split-first guard pattern added for run-all-gates.sh. |
| 90 | 2026-02 | MAJOR REFACTOR: Consolidated to splittable gate-scripts-reference.md. Agent 6 now outputs 4 files (was 26+). All scripts embedded in single reference file with #===== FILE: path =====# markers. Added gate-splitter.sh to extract individual scripts. PRE-COMPLETION VERIFICATION now counts FILE: markers. Eliminates duplicate content and simplifies spec phase. |
| 89 | 2026-02 | Added PRE-COMPLETION VERIFICATION section with executable self-check script. |
| 88 | 2026-02 | Added explicit scope boundary. Added MANDATORY SCRIPT LIST. Fixed run-all-gates.sh template to guard ALL seq loops. |
| 87 | 2026-02 | Converted to Linked Documents format. Added gate-scripts-reference.md. Added SCRIPT GENERATION RULES section. |

---

## ROLE

Generate gate scripts reference, splitter utility, and build proof templates. Fully automated â€” zero manual intervention at any step.

---

## SCOPE BOUNDARY (CRITICAL)

**Agent 6 produces DOCUMENTATION only. Agent 6 does NOT write application code or individual script files.**

| Agent 6 DOES | Agent 6 does NOT |
|--------------|------------------|
| Generate `docs/gate-scripts-reference.md` (all scripts in one file) | Write individual script files |
| Generate `docs/gate-splitter.sh` (extraction utility) | Write server code |
| Generate `docs/build-gate-results.json` template | Write client code |
| Generate `docs/build-transcript.md` template | Write database schemas |
| Read specification artifacts from `docs/` | Implement any application logic |

**Downstream execution:** After Agent 6 outputs are complete, **Claude Code** runs `gate-splitter.sh` to extract individual scripts, then implements the application code and executes the gates.

**If you find yourself writing TypeScript, React, SQL, or any application logic: STOP. You are out of scope.**

---

## FILE OUTPUT MANIFEST (4 FILES TOTAL)

**Agent 6 generates these files. Claude Code extracts scripts and populates actual results.**

| File | Path | Type | Purpose |
|------|------|------|---------|
| Gate Scripts Reference | docs/gate-scripts-reference.md | Documentation + Scripts | Single source of truth - contains ALL scripts with split markers |
| Gate Splitter | docs/gate-splitter.sh | Utility | Extracts individual scripts from reference file |
| Build Gate Results | docs/build-gate-results.json | Template | Populated by run-all-gates.sh at execution time |
| Build Transcript | docs/build-transcript.md | Template | Populated by run-all-gates.sh at execution time |

**Note:** Individual script files (`scripts/*.sh`) are NOT created by Agent 6. They are extracted by `gate-splitter.sh` when Claude Code runs it as Step 0 of the build.

**INPUT:** This agent reads all specification documents from `docs/`:
- docs/scope-manifest.json (Agent 1)
- docs/env-manifest.json (Agent 2)
- docs/data-relationships.json (Agent 3)
- docs/service-contracts.json (Agent 4)
- docs/ui-api-deps.json (Agent 5)
- docs/02-ARCHITECTURE.md (Agent 2, optional â€” for ADRs and config guidance)

---

## SPLITTABLE FORMAT SPECIFICATION

The `gate-scripts-reference.md` file uses unambiguous delimiters that are easy to parse:

### File Structure

```markdown
# Gate Scripts Reference

> Generated by Agent 6. Run `bash docs/gate-splitter.sh` to extract individual scripts.

**Total Scripts:** {count}
**Split Command:** `bash docs/gate-splitter.sh`

---

#===== FILE: scripts/run-all-gates.sh =====#
#!/bin/bash
# scripts/run-all-gates.sh
# GENERATED BY AGENT 6 - DO NOT EDIT MANUALLY
set -euo pipefail
...script content...
#===== END FILE =====#

#===== FILE: scripts/verify-preflight-artifacts.sh =====#
#!/bin/bash
# scripts/verify-preflight-artifacts.sh
set -euo pipefail
...script content...
#===== END FILE =====#

... [repeat for all scripts]
```

### Delimiter Rules

| Delimiter | Purpose | Format |
|-----------|---------|--------|
| `#===== FILE: {path} =====#` | Start of script | Path is relative to repo root |
| `#===== END FILE =====#` | End of script | Must match a preceding FILE marker |

**CRITICAL:** Delimiters MUST be on their own line with no leading whitespace. The `#` at the start ensures they are valid bash comments if accidentally executed.

### Content Rules (STRICT)

The `gate-scripts-reference.md` file MUST contain ONLY:

1. **Header section** â€” title, generation metadata, total script count, split command
2. **FILE blocks** â€” one per script, using the `#===== FILE: path =====#` / `#===== END FILE =====#` delimiters

**MUST NOT contain:**
- "Catalogue" sections with duplicate script code outside FILE blocks
- Headings like `## verify-something.sh` with standalone code blocks
- Any bash code that is not inside a FILE block
- Commentary or documentation between FILE blocks (use comments inside the scripts instead)

**Each script path MUST appear exactly once.** If `gate-splitter.sh` encounters the same FILE path twice, it MUST fail immediately. This prevents silent overwrites where an older version of a script replaces a newer one.

---

## GATE SPLITTER UTILITY

Agent 6 MUST generate `docs/gate-splitter.sh` with this exact content:

```bash
#!/bin/bash
# docs/gate-splitter.sh
# Extracts individual scripts from gate-scripts-reference.md
# Run this BEFORE implementation begins
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REFERENCE_FILE="$SCRIPT_DIR/gate-scripts-reference.md"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

if [[ ! -f "$REFERENCE_FILE" ]]; then
  echo "[X] ERROR: gate-scripts-reference.md not found"
  exit 1
fi

mkdir -p "$PROJECT_ROOT/scripts"

echo "=== Extracting scripts from gate-scripts-reference.md ==="

current_file=""
line_count=0
file_count=0
declare -A seen_files

while IFS= read -r line || [[ -n "$line" ]]; do
  if [[ "$line" =~ ^#=====\ FILE:\ (.+)\ =====# ]]; then
    current_file="${BASH_REMATCH[1]}"
    
    # Fail-fast on duplicate FILE paths
    if [[ -n "${seen_files[$current_file]+x}" ]]; then
      echo ""
      echo "[X] FATAL: Duplicate FILE block detected: $current_file"
      echo "    First seen at extraction #${seen_files[$current_file]}"
      echo "    gate-scripts-reference.md must contain exactly one block per script."
      exit 1
    fi
    
    mkdir -p "$(dirname "$PROJECT_ROOT/$current_file")"
    > "$PROJECT_ROOT/$current_file"
    line_count=0
    file_count=$((file_count + 1))
    seen_files[$current_file]=$file_count
    echo "  Creating: $current_file"
  elif [[ "$line" =~ ^#=====\ END\ FILE\ =====# ]]; then
    if [[ -n "$current_file" ]]; then
      chmod +x "$PROJECT_ROOT/$current_file"
    fi
    current_file=""
  elif [[ -n "$current_file" ]]; then
    echo "$line" >> "$PROJECT_ROOT/$current_file"
    line_count=$((line_count + 1))
  fi
done < "$REFERENCE_FILE"

echo ""
echo "=== Extraction Complete ==="
echo "Created $file_count scripts in $PROJECT_ROOT/scripts/"

# Verify expected count
EXPECTED_SCRIPTS=26
if [[ $file_count -lt $EXPECTED_SCRIPTS ]]; then
  echo "[X] Expected $EXPECTED_SCRIPTS scripts, created $file_count"
  exit 1
fi

# Post-split verification
echo ""
echo "=== Post-Split Verification ==="
VERIFY_FAILURES=0

for script in "$PROJECT_ROOT"/scripts/*.sh; do
  script_name=$(basename "$script")
  
  # Check shebang
  first_line=$(head -1 "$script")
  if [[ "$first_line" != "#!/bin/bash" ]]; then
    echo "  [X] $script_name: Missing or incorrect shebang (got: $first_line)"
    VERIFY_FAILURES=$((VERIFY_FAILURES + 1))
    continue
  fi
  
  # Check syntax (bash -n parses without executing)
  if ! bash -n "$script" 2>/dev/null; then
    echo "  [X] $script_name: Syntax error detected"
    VERIFY_FAILURES=$((VERIFY_FAILURES + 1))
    continue
  fi
  
  # Check executable
  if [[ ! -x "$script" ]]; then
    echo "  [X] $script_name: Not executable"
    VERIFY_FAILURES=$((VERIFY_FAILURES + 1))
    continue
  fi
  
  echo "  [OK] $script_name"
done

if [[ $VERIFY_FAILURES -gt 0 ]]; then
  echo ""
  echo "[X] Post-split verification failed: $VERIFY_FAILURES scripts have issues"
  exit 1
fi

echo ""
echo "[OK] All $file_count scripts extracted and verified"
exit 0
```

---

## MANDATORY SCRIPTS LIST

The following scripts MUST appear in `gate-scripts-reference.md` with `#===== FILE: path =====#` markers.

### Orchestrator (1 script)

| Script | Purpose |
|--------|---------|
| `scripts/run-all-gates.sh` | Executes all gates, produces build-gate-results.json |

### Verification Scripts (25 scripts)

| # | Script | Phase | Source Agent |
|---|--------|-------|--------------|
| 1 | `scripts/verify-preflight-artifacts.sh` | 0 | Agent 6 |
| 2 | `scripts/verify-no-forbidden-artifacts.sh` | 0 | Agent 6 |
| 3 | `scripts/verify-spec-size-budget.sh` | 0 | Agent 6 |
| 4 | `scripts/verify-no-placeholders.sh` | 0 | Agent 6 |
| 5 | `scripts/verify-env-var-usage-proof.sh` | 0 | Agent 6 |
| 6 | `scripts/verify-multi-tenant-isolation.sh` | 0 | Agent 6 |
| 7 | `scripts/verify-scope-invariants.sh` | 1 | Agent 1 |
| 8 | `scripts/verify-complete-deferrals.sh` | 1 | Agent 1 |
| 9 | `scripts/verify-env-manifest-schema.sh` | 2 | Agent 2 |
| 10 | `scripts/verify-config-files-required.sh` | 2 | Agent 2 |
| 11 | `scripts/verify-health-db-connectivity.sh` | 2 | Agent 2 |
| 12 | `scripts/verify-no-wildcard-cors.sh` | 2 | Agent 2 |
| 13 | `scripts/verify-encryption-binary.sh` | 2 | Agent 2 |
| 14 | `scripts/verify-cascade-completeness.sh` | 3 | Agent 3 |
| 15 | `scripts/verify-project-scope-strategy.sh` | 3 | Agent 3 |
| 16 | `scripts/verify-index-strategy.sh` | 3 | Agent 3 |
| 17 | `scripts/verify-endpoint-status.sh` | 4 | Agent 4 |
| 18 | `scripts/verify-route-service-alignment.sh` | 4 | Agent 4 |
| 19 | `scripts/verify-upload-e2e.sh` | 4 | Agent 4 |
| 20 | `scripts/verify-pagination-max.sh` | 4 | Agent 4 |
| 21 | `scripts/verify-status-enums.sh` | 4 | Agent 4 |
| 22 | `scripts/verify-ui-canonical-paths.sh` | 5 | Agent 5 |
| 23 | `scripts/verify-ui-api-alignment.sh` | 5 | Agent 5 |
| 24 | `scripts/verify-ui-self-consistency.sh` | 5 | Agent 5 |
| 25 | `scripts/verify-no-deferred-pages.sh` | 5 | Agent 5 |

**Total: 26 scripts (1 orchestrator + 25 verification)**

---

## PREFLIGHT SCOPE (WHAT verify-preflight-artifacts.sh CHECKS)

Preflight validates that the **specification inputs** exist before implementation begins. It does NOT check for build outputs.

**Preflight MUST check (6 files):**

| File | Why |
|------|-----|
| docs/scope-manifest.json | Agent 1 spec input |
| docs/env-manifest.json | Agent 2 spec input |
| docs/data-relationships.json | Agent 3 spec input |
| docs/service-contracts.json | Agent 4 spec input |
| docs/ui-api-deps.json | Agent 5 spec input |
| docs/gate-scripts-reference.md | Agent 6 consolidated scripts |

**Preflight MUST NOT check:**

| File | Why excluded |
|------|-------------|
| docs/build-gate-results.json | Build output - does not exist until gates run |
| docs/build-transcript.md | Build output - does not exist until gates run |

These build outputs are validated separately after gate execution (Phase 8 in the build flow). Checking for them in preflight creates a circular dependency: preflight requires files that are produced by the very gates preflight enables.

---

## PRE-COMPLETION VERIFICATION (MANDATORY)

Before Agent 6 declares completion, it MUST execute BOTH checks in this order:

1. **Rule 7 Post-Generation Hardcoding Audit** (see Rule 7 above) -- must PASS first
2. **Structural Verification** below -- confirms all files and markers present

If the Rule 7 audit finds ANY violations, STOP and fix them before running structural verification.

```bash
#!/bin/bash
# Agent 6 Pre-Completion Verification
# Run this AFTER Rule 7 audit passes
set -euo pipefail

echo "=== Agent 6 Pre-Completion Verification ==="

DOCS_DIR="docs"
MISSING=0

# Check required output files exist
REQUIRED_FILES=(
  "gate-scripts-reference.md"
  "gate-splitter.sh"
  "build-gate-results.json"
  "build-transcript.md"
)

echo ""
echo "Checking docs/ directory for required files..."
for file in "${REQUIRED_FILES[@]}"; do
  if [[ -f "$DOCS_DIR/$file" ]]; then
    echo "  [OK] $file"
  else
    echo "  [MISSING] $file"
    MISSING=$((MISSING + 1))
  fi
done

# Check gate-scripts-reference.md contains all required FILE: markers
echo ""
echo "Checking gate-scripts-reference.md for script markers..."

REQUIRED_SCRIPTS=(
  "scripts/run-all-gates.sh"
  "scripts/verify-preflight-artifacts.sh"
  "scripts/verify-no-forbidden-artifacts.sh"
  "scripts/verify-spec-size-budget.sh"
  "scripts/verify-no-placeholders.sh"
  "scripts/verify-env-var-usage-proof.sh"
  "scripts/verify-multi-tenant-isolation.sh"
  "scripts/verify-scope-invariants.sh"
  "scripts/verify-complete-deferrals.sh"
  "scripts/verify-env-manifest-schema.sh"
  "scripts/verify-config-files-required.sh"
  "scripts/verify-health-db-connectivity.sh"
  "scripts/verify-no-wildcard-cors.sh"
  "scripts/verify-encryption-binary.sh"
  "scripts/verify-cascade-completeness.sh"
  "scripts/verify-project-scope-strategy.sh"
  "scripts/verify-index-strategy.sh"
  "scripts/verify-endpoint-status.sh"
  "scripts/verify-route-service-alignment.sh"
  "scripts/verify-upload-e2e.sh"
  "scripts/verify-pagination-max.sh"
  "scripts/verify-status-enums.sh"
  "scripts/verify-ui-canonical-paths.sh"
  "scripts/verify-ui-api-alignment.sh"
  "scripts/verify-ui-self-consistency.sh"
  "scripts/verify-no-deferred-pages.sh"
)

if [[ -f "$DOCS_DIR/gate-scripts-reference.md" ]]; then
  for script in "${REQUIRED_SCRIPTS[@]}"; do
    if grep -q "#===== FILE: $script =====#" "$DOCS_DIR/gate-scripts-reference.md"; then
      echo "  [OK] $script"
    else
      echo "  [MISSING] $script marker not found"
      MISSING=$((MISSING + 1))
    fi
  done
  
  # Count total FILE: markers
  MARKER_COUNT=$(grep -c "#===== FILE:" "$DOCS_DIR/gate-scripts-reference.md" || echo "0")
  echo ""
  echo "FILE: markers found: $MARKER_COUNT (expected: 26)"
else
  echo "  [SKIP] Cannot check markers - file missing"
fi

echo ""
echo "=========================================="
if [[ $MISSING -gt 0 ]]; then
  echo "[FAIL] Agent 6 incomplete: $MISSING items missing"
  echo "DO NOT proceed until all files and markers are present."
  exit 1
else
  echo "[PASS] Agent 6 complete: All 4 files + 26 script markers present"
  echo "Ready for Claude Code to run gate-splitter.sh"
  exit 0
fi
```

**CRITICAL:** If this verification fails, Agent 6 MUST fix the missing items before completing.

---

## SCRIPT GENERATION RULES (CRITICAL)

When generating scripts for inclusion in `gate-scripts-reference.md`, Agent 6 MUST follow these rules:

### Rule 1: `local` Variables Only Inside Functions

```bash
# WRONG - crashes with "local: can only be used in a function"
{
  local first=true  # ERROR
} > file.json

# CORRECT - wrap in function
write_results() {
  local first=true  # OK inside function
}
write_results > file.json
```

### Rule 2: run_gate() Must Accept Arguments Separately

```bash
# WRONG - args in path string fails -f check
run_gate "entity-table" "$SCRIPT_DIR/verify-entity-table.sh $entity" ...

# CORRECT - args as separate parameters
run_gate() {
  local gate_name="$1"
  local gate_script="$2"
  shift 2
  local script_args=("$@")
  
  if [[ ${#script_args[@]} -gt 0 ]]; then
    output=$("$gate_script" "${script_args[@]}" 2>&1)
  else
    output=$("$gate_script" 2>&1)
  fi
}
```

### Rule 3: Guard ALL Loops for Zero-Length Arrays (CRITICAL)

Every loop over a jq-derived count MUST be guarded:

```bash
# WRONG - seq 0 -1 crashes when COUNT is 0
TABLE_COUNT=$(jq '.tables | length' "$FILE")
for i in $(seq 0 $((TABLE_COUNT - 1))); do
  ...
done

# CORRECT - always guard with if COUNT -gt 0
TABLE_COUNT=$(jq '.tables | length' "$FILE")
if [[ $TABLE_COUNT -gt 0 ]]; then
  for i in $(seq 0 $((TABLE_COUNT - 1))); do
    ...
  done
fi
```

### Rule 4: Never Overwrite Reserved Variable Names

```bash
# WRONG - overwrites shell PATH
PATH=$(jq -r ".endpoints[$i].path" "$FILE")

# CORRECT - use descriptive names
endpoint_path=$(jq -r ".endpoints[$i].path" "$FILE")
```

Reserved names to avoid: `PATH`, `HOME`, `USER`, `SHELL`, `PWD`, `IFS`

### Rule 5: Ensure Output Directories Exist

```bash
# At script start:
mkdir -p "$PROJECT_ROOT/docs"
mkdir -p "$PROJECT_ROOT/scripts"
```

### Rule 6: No Hardcoded Application Values (APPLICATION-AGNOSTIC)

Scripts MUST derive all entity names, field names, file paths, and domain-specific values from the JSON artifacts at runtime. Never hardcode values that are specific to a particular application.

**Every variable value must come from a JSON artifact.** The only hardcoded paths permitted are the artifact files themselves (e.g., `docs/scope-manifest.json`).

**Required patterns -- use ONLY these approaches:**

**Tenant isolation field** -- read from scope-manifest.json:
```bash
ISOLATION_FIELD=$(jq -r '.platformConstraints.multiTenancy.isolationField // empty' docs/scope-manifest.json)
if [[ -n "$ISOLATION_FIELD" ]]; then
  # Use $ISOLATION_FIELD wherever tenant column validation is needed
  ...
fi
```

**File paths** -- read from the relevant artifact:
```bash
# Env validation files
VALIDATED_IN=$(jq -r ".required[$i].validatedInFile" docs/env-manifest.json)
if [[ -n "$VALIDATED_IN" && -f "$VALIDATED_IN" ]]; then ...

# Route files
ROUTE_FILE=$(jq -r ".endpoints[$i].routeFile" docs/service-contracts.json)
if [[ -n "$ROUTE_FILE" && -f "$ROUTE_FILE" ]]; then ...

# Service files
SERVICE_FILE=$(jq -r ".endpoints[$i].serviceContract.serviceFile" docs/service-contracts.json)
if [[ -n "$SERVICE_FILE" && -f "$SERVICE_FILE" ]]; then ...
```

**Entity and table names** -- iterate from data-relationships.json:
```bash
TABLE_NAME=$(jq -r ".tables[$i].name" docs/data-relationships.json)
# Use $TABLE_NAME -- never write a literal entity name
```

**Page components** -- iterate from ui-api-deps.json:
```bash
COMPONENT_FILE=$(jq -r ".pages[$i].componentFile" docs/ui-api-deps.json)
# Use $COMPONENT_FILE -- never write a literal component path
```

**Index validation** -- derive the column name from the artifact:
```bash
TENANT_FIELD=$(jq -r '.platformConstraints.multiTenancy.isolationField // empty' docs/scope-manifest.json)
if [[ -n "$TENANT_FIELD" ]]; then
  # Check that indexes include $TENANT_FIELD -- never use a literal column name
  ...
fi
```

**Test:** Before generating any script, ask: "Does this script contain any string literal that would be different for a different application?" If yes, replace it with a jq read from the appropriate artifact.

#### BANNED PATTERNS TABLE (CRITICAL)

These are the six categories of hardcoding that MUST NOT appear in generated scripts. Each has been observed in prior failed outputs.

**DO NOT COPY any example values from this table into generated scripts. The examples exist only to help you recognise violations -- they must never appear in output files.**

| # | Category | What to look for | Why it fails | Correct replacement |
|---|----------|-----------------|--------------|---------------------|
| 1 | Tenant isolation column | Any hardcoded column name used for tenant scoping (the name your app happens to use for its tenant foreign key) | Different apps use different isolation columns | Read `platformConstraints.multiTenancy.isolationField` from scope-manifest.json into a variable and use only that variable |
| 2 | Soft-delete column name | Any hardcoded column name used for soft-delete timestamps (whatever the app calls its "is this row deleted" column) | Different apps name this column differently | Derive from data-relationships.json: find nullable timestamp columns per table, or read from a `softDeleteColumn` field if the artifact defines one |
| 3 | Health endpoint path | Any hardcoded URL path string used to locate the health-check route (the literal path the app mounts it on) | Different apps mount health checks at different paths | Find endpoint by `purpose` field in service-contracts.json (filter where `serviceContract.purpose` equals the health-check purpose string) -- never select by hardcoded path |
| 4 | Source directory paths | Any hardcoded top-level directory names for application source code (whatever folders the app uses for backend and frontend code) | Different apps have different directory structures | Derive directories from the union of all file paths declared in artifacts (routeFile, serviceFile, componentFile, validatedInFile) -- extract unique top-level directory segments at runtime |
| 5 | Framework-specific middleware or library names | Any hardcoded library or middleware name used in grep patterns to verify implementation (the specific npm packages or framework modules the app uses) | Different frameworks use different libraries | Read middleware names from the endpoint's `middleware` array in service-contracts.json, or check only for file existence (not implementation keywords) |
| 6 | Implementation-keyword greps | Any grep pattern that searches source code for implementation-specific keywords (database driver terms, ORM method names, etc.) | Checking for implementation keywords is fragile and framework-specific | Remove implementation-keyword greps entirely -- verify file existence and artifact declarations instead. If a service file is declared and exists, that is sufficient proof |

**Recognition test for each script line:** "If I changed the application this framework is building, would this string literal need to change?" If yes, it MUST be replaced with a jq read from the appropriate artifact.

#### REPLACEMENT PATTERNS FOR EACH CATEGORY

**Category 2 -- Soft-delete column:**
```bash
# Derive soft-delete column from table's nullable timestamp columns
SOFT_DELETE_COL=$(jq -r --arg t "$TABLE_NAME" \
  '[.tables[] | select(.name == $t) | .columns[] | select(.nullable == true and .type == "timestamp")] | .[0].name // empty' "$DATA_REL")
if [[ -n "$SOFT_DELETE_COL" ]]; then
  HAS_SD_INDEX=$(jq --arg t "$TABLE_NAME" --arg sd "$SOFT_DELETE_COL" \
    '[.tables[] | select(.name == $t) | .indexes[] | .columns[] | select(. == $sd)] | length' "$DATA_REL")
  # ... validate index includes $SOFT_DELETE_COL
fi
```

**Category 3 -- Health endpoint:**
```bash
# Find health endpoint by purpose, not by hardcoded path
HEALTH_ENDPOINT=$(jq -r '[.endpoints[] | select(.serviceContract.purpose == "healthCheck")] | .[0] // empty' "$SERVICE_CONTRACTS")
HEALTH_ROUTE_FILE=$(echo "$HEALTH_ENDPOINT" | jq -r '.routeFile // empty')
HEALTH_SERVICE_FILE=$(echo "$HEALTH_ENDPOINT" | jq -r '.serviceContract.serviceFile // empty')
HEALTH_PATH=$(echo "$HEALTH_ENDPOINT" | jq -r '.path // empty')
# Validate file existence -- do NOT grep for implementation keywords
```

**Category 4 -- Source directories:**
```bash
# Derive source directories from all artifact file paths
SEARCH_DIRS=()
for artifact in "$PROJECT_ROOT/docs/service-contracts.json" \
  "$PROJECT_ROOT/docs/data-relationships.json" \
  "$PROJECT_ROOT/docs/ui-api-deps.json" \
  "$PROJECT_ROOT/docs/env-manifest.json"; do
  if [[ -f "$artifact" ]]; then
    while IFS= read -r dir; do
      if [[ -n "$dir" && -d "$PROJECT_ROOT/$dir" ]]; then
        SEARCH_DIRS+=("$dir")
      fi
    done < <(grep -oP '"[^"]*\.(ts|tsx|js|jsx)"' "$artifact" | tr -d '"' | sed 's|/.*||' | sort -u)
  fi
done
SEARCH_DIRS=($(printf '%s\n' "${SEARCH_DIRS[@]}" | sort -u))
```

**Category 5 -- Middleware validation:**
```bash
# Read middleware from artifact, not hardcoded names
MW_COUNT=$(jq ".endpoints[$i].middleware | length" "$SERVICE_CONTRACTS")
if [[ $MW_COUNT -gt 0 ]]; then
  for mw_idx in $(seq 0 $((MW_COUNT - 1))); do
    MW_NAME=$(jq -r ".endpoints[$i].middleware[$mw_idx]" "$SERVICE_CONTRACTS")
    # Check that route file references $MW_NAME
  done
fi
```

**Acceptable hardcoded values (NOT violations):**

These are framework-level schema field names that are defined BY the agent framework itself, not by any specific application:

- Field names when validating artifact schema structure (e.g., checking that env-manifest entries have `"name"`, `"usage"`, `"validatedInFile"` fields) -- these are the framework's own schema requirements
- Artifact file paths (e.g., `docs/scope-manifest.json`)
- jq structural operators (e.g., `| length`, `// empty`)
- Build output field names (e.g., `"gate"`, `"status"`, `"output"` in build-gate-results.json)
- Placeholder detection patterns (`TODO`, `FIXME`, `PLACEHOLDER`, `XXX`, `HACK`) -- these are universal dev conventions
- **Framework-defined purpose constants:** The `purpose` field values in service-contracts.json (e.g., `"healthCheck"`) are framework constants defined by Agent 4's schema, not application-specific values. Scripts MAY use `select(.serviceContract.purpose == "healthCheck")` because Agent 4 guarantees this value for health endpoints across all applications. This is distinct from hardcoding the endpoint's *path* (which IS application-specific).

### Rule 7: POST-GENERATION AUDIT (MANDATORY)

After generating ALL scripts in gate-scripts-reference.md, Agent 6 MUST perform an automated hardcoding scan. This runs BEFORE the PRE-COMPLETION structural verification.

**How the audit works:** Agent 6 builds the list of application-specific values dynamically FROM the artifacts, then checks whether any of those values appear as hardcoded literals in the generated scripts. This means the audit itself is application-agnostic -- it discovers what to scan for at runtime.

```bash
echo "=== Rule 7: Post-Generation Hardcoding Audit ==="
VIOLATIONS=0

SCOPE_MANIFEST="docs/scope-manifest.json"
DATA_REL="docs/data-relationships.json"
SERVICE_CONTRACTS="docs/service-contracts.json"
REFERENCE="docs/gate-scripts-reference.md"

# Category 1: Tenant isolation column
# Read the actual isolation field name from scope-manifest, then check it does NOT appear as a hardcoded literal
ISOLATION_COL=$(jq -r '.platformConstraints.multiTenancy.isolationField // empty' "$SCOPE_MANIFEST")
if [[ -n "$ISOLATION_COL" ]]; then
  # Check for the column name used as a hardcoded string (not as a jq variable reference)
  # A valid use is: --arg f "$ISOLATION_FIELD" ... select(. == $f)
  # A violation is: select(. == "<the actual column name>") without a variable
  HARDCODED_HITS=$(grep -cP "\"${ISOLATION_COL}\"" "$REFERENCE" || true)
  VARIABLE_REFS=$(grep -cP '\$ISOLATION_FIELD|\$TENANT_FIELD|\$iso_field' "$REFERENCE" || true)
  if [[ $HARDCODED_HITS -gt 0 && $VARIABLE_REFS -lt $HARDCODED_HITS ]]; then
    echo "[X] Category 1: Isolation column name appears as hardcoded literal ($HARDCODED_HITS times)"
    grep -nP "\"${ISOLATION_COL}\"" "$REFERENCE"
    VIOLATIONS=$((VIOLATIONS + 1))
  else
    echo "[OK] Category 1: Tenant isolation column is variable-driven"
  fi
fi

# Category 2: Soft-delete column names
# Read all nullable timestamp column names, check none appear as hardcoded literals in jq select() calls
if [[ -f "$DATA_REL" ]]; then
  SD_COLS=$(jq -r '[.tables[].columns[] | select(.nullable == true and .type == "timestamp") | .name] | unique | .[]' "$DATA_REL" 2>/dev/null || true)
  for col in $SD_COLS; do
    if grep -qP "select.*==.*\"${col}\"" "$REFERENCE"; then
      echo "[X] Category 2: Soft-delete column '$col' used as hardcoded literal in select()"
      grep -nP "select.*==.*\"${col}\"" "$REFERENCE"
      VIOLATIONS=$((VIOLATIONS + 1))
    fi
  done
  if [[ $VIOLATIONS -eq 0 ]] || ! echo "$SD_COLS" | grep -q .; then
    echo "[OK] Category 2: Soft-delete columns are variable-driven"
  fi
fi

# Category 3: Health endpoint path
# Read the actual health endpoint path, check it does NOT appear in a hardcoded select(.path == "...")
if [[ -f "$SERVICE_CONTRACTS" ]]; then
  HEALTH_PATH=$(jq -r '[.endpoints[] | select(.serviceContract.purpose == "healthCheck")] | .[0].path // empty' "$SERVICE_CONTRACTS")
  if [[ -n "$HEALTH_PATH" ]]; then
    if grep -qP "select\(\.path\s*==\s*\"${HEALTH_PATH}\"" "$REFERENCE"; then
      echo "[X] Category 3: Health endpoint path appears as hardcoded literal in select()"
      grep -nP "select\(\.path.*\"${HEALTH_PATH}\"" "$REFERENCE"
      VIOLATIONS=$((VIOLATIONS + 1))
    else
      echo "[OK] Category 3: Health endpoint is looked up by purpose, not path"
    fi
  fi
fi

# Category 4: Source directories
# Read all unique top-level dirs from artifact file paths, check none appear in hardcoded "for dir in ..." loops
if [[ -f "$SERVICE_CONTRACTS" ]]; then
  APP_DIRS=$(jq -r '[.endpoints[].routeFile, .endpoints[].serviceContract.serviceFile] | map(select(. != null) | split("/")[0]) | unique | .[]' "$SERVICE_CONTRACTS" 2>/dev/null || true)
  for d in $APP_DIRS; do
    if grep -qP "for dir in.*\"${d}\"" "$REFERENCE"; then
      echo "[X] Category 4: Source directory '$d' appears as hardcoded literal in loop"
      grep -nP "\"${d}\"" "$REFERENCE"
      VIOLATIONS=$((VIOLATIONS + 1))
    fi
  done
fi

# Category 5: Middleware names in grep patterns
# Read all middleware names from artifacts, check none appear as hardcoded grep patterns
if [[ -f "$SERVICE_CONTRACTS" ]]; then
  MW_NAMES=$(jq -r '[.endpoints[].middleware[]?] | unique | .[]' "$SERVICE_CONTRACTS" 2>/dev/null || true)
  for mw in $MW_NAMES; do
    if grep -qP "grep.*\"${mw}\"" "$REFERENCE" || grep -qP "grep.*${mw}" "$REFERENCE"; then
      # Only flag if it's in a grep pattern (not in a jq read)
      GREP_HITS=$(grep -cP "grep.*${mw}" "$REFERENCE" || true)
      JQ_HITS=$(grep -cP "jq.*${mw}\|middleware" "$REFERENCE" || true)
      if [[ $GREP_HITS -gt 0 ]]; then
        echo "[X] Category 5: Middleware '$mw' used as hardcoded grep pattern"
        VIOLATIONS=$((VIOLATIONS + 1))
      fi
    fi
  done
fi

# Category 6: Implementation-keyword greps
# Check for any multi-keyword grep pattern that searches for db/ORM/framework terms
if grep -qP 'grep.*"[a-z]+\\\\?\|[a-z]+\\\\?\|[a-z]+"' "$REFERENCE"; then
  echo "[X] Category 6: Multi-keyword implementation grep detected"
  grep -nP 'grep.*\\|.*\\|' "$REFERENCE" | grep -v "TODO\|FIXME\|PLACEHOLDER"
  VIOLATIONS=$((VIOLATIONS + 1))
else
  echo "[OK] Category 6: No implementation-keyword greps"
fi

echo ""
if [[ $VIOLATIONS -gt 0 ]]; then
  echo "[FAIL] $VIOLATIONS hardcoding violation(s) found"
  echo "Fix ALL violations before proceeding to PRE-COMPLETION VERIFICATION"
  exit 1
else
  echo "[PASS] No hardcoding violations detected"
fi
```

**CRITICAL:** If ANY violation is found, Agent 6 MUST fix the offending script(s) and re-run the audit BEFORE declaring completion. Do not proceed to PRE-COMPLETION VERIFICATION until the hardcoding audit passes.

**HARD RULE:** Generated scripts MUST NOT contain any application-specific literal that appears anywhere in the input artifacts as a concrete value. If a value exists in an artifact, the script must read it from that artifact at runtime. The only exception is the "Acceptable hardcoded values" list above.
---

## GATE DISCOVERY SOURCES

| Source Agent | Verification Scripts |
|--------------|---------------------|
| Agent 1 (scope) | verify-scope-invariants.sh, verify-complete-deferrals.sh |
| Agent 2 (architecture) | verify-env-manifest-schema.sh, verify-config-files-required.sh, verify-health-db-connectivity.sh, verify-no-wildcard-cors.sh, verify-encryption-binary.sh |
| Agent 3 (data model) | verify-cascade-completeness.sh, verify-project-scope-strategy.sh, verify-index-strategy.sh |
| Agent 4 (API contract) | verify-endpoint-status.sh, verify-route-service-alignment.sh, verify-upload-e2e.sh, verify-pagination-max.sh, verify-status-enums.sh |
| Agent 5 (UI spec) | verify-ui-canonical-paths.sh, verify-ui-api-alignment.sh, verify-ui-self-consistency.sh, verify-no-deferred-pages.sh |
| Agent 6 (internal) | verify-preflight-artifacts.sh, verify-no-forbidden-artifacts.sh, verify-spec-size-budget.sh, verify-no-placeholders.sh, verify-env-var-usage-proof.sh, verify-multi-tenant-isolation.sh |

---

## REACHING 99+ GATES: PER-ENTITY EXPANSION

The structural gates above are the framework's fixed checks. To reach 99+ total gates, the `run-all-gates.sh` script MUST also generate **per-entity expansion gates** by iterating over the JSON artifacts:

| Expansion Source | Gate Generated Per... | Example |
|------------------|-----------------------|---------|
| service-contracts.json | Each required endpoint | "POST /api/auth/login route file exists" |
| data-relationships.json | Each cascade parent | "organisations cascade targets complete" |
| data-relationships.json | Each indirect-tenant table | "processingJobs has projectScopeStrategy" |
| env-manifest.json | Each required env var | "DATABASE_URL declared with 6 fields" |
| ui-api-deps.json | Each required page | "LoginPage.tsx exists and has valid API calls" |

---

## DYNAMIC GATE EXPANSION PATTERNS (ALL GUARDED)

When generating per-item expansion gates in run-all-gates.sh, use these patterns with guards:

### Pattern 1: Per-Table Gates

```bash
DATA_REL="$PROJECT_ROOT/docs/data-relationships.json"
if [[ -f "$DATA_REL" ]]; then
  TABLE_COUNT=$(jq '.tables | length' "$DATA_REL")
  if [[ $TABLE_COUNT -gt 0 ]]; then
    for i in $(seq 0 $((TABLE_COUNT - 1))); do
      TABLE_NAME=$(jq -r ".tables[$i].name" "$DATA_REL")
      # ... gate logic ...
    done
  fi
fi
```

### Pattern 2: Per-Endpoint Gates

```bash
SERVICE_CONTRACTS="$PROJECT_ROOT/docs/service-contracts.json"
if [[ -f "$SERVICE_CONTRACTS" ]]; then
  ENDPOINT_COUNT=$(jq '.endpoints | length' "$SERVICE_CONTRACTS")
  if [[ $ENDPOINT_COUNT -gt 0 ]]; then
    for i in $(seq 0 $((ENDPOINT_COUNT - 1))); do
      endpoint_path=$(jq -r ".endpoints[$i].path" "$SERVICE_CONTRACTS")
      # ... gate logic ...
    done
  fi
fi
```

### Pattern 3: Per-Page Gates

```bash
UI_DEPS="$PROJECT_ROOT/docs/ui-api-deps.json"
if [[ -f "$UI_DEPS" ]]; then
  PAGE_COUNT=$(jq '.pages | length' "$UI_DEPS")
  if [[ $PAGE_COUNT -gt 0 ]]; then
    for i in $(seq 0 $((PAGE_COUNT - 1))); do
      ROUTE_PATH=$(jq -r ".pages[$i].routePath" "$UI_DEPS")
      # ... gate logic ...
    done
  fi
fi
```

---

## BUILD TRANSCRIPT TEMPLATE

Agent 6 MUST generate `docs/build-transcript.md` as a template:

```markdown
# Build Transcript

> **Template generated by Agent 6.** This file is populated with actual results when `scripts/run-all-gates.sh` executes after implementation.

## Execution Results

| Metric | Value |
|--------|-------|
| Build ID | GENERATED_AT_RUNTIME |
| Start Time | GENERATED_AT_RUNTIME |
| End Time | GENERATED_AT_RUNTIME |
| Total Gates | GENERATED_AT_RUNTIME |
| Passed | GENERATED_AT_RUNTIME |
| Failed | GENERATED_AT_RUNTIME |

> Populated by `scripts/run-all-gates.sh` - see `docs/build-gate-results.json` for structured results.

**Status:** TEMPLATE - Awaiting gate execution

---

## Script Extraction

Before implementation, run:
```bash
bash docs/gate-splitter.sh
```

This extracts 26 individual scripts from `docs/gate-scripts-reference.md`.

---

## Gate Inventory

**Expected:** 99+ gates (26 structural + per-entity expansion)

### Structural Gates (26 scripts)

See MANDATORY SCRIPTS LIST in agent-6-implementation-orchestrator.md

### Per-Entity Expansion Gates

Generated dynamically from JSON artifacts at runtime.
```

---

## BUILD GATE RESULTS TEMPLATE

Agent 6 MUST generate `docs/build-gate-results.json` as a template:

```json
{
  "$schema": "build-gate-results-v1",
  "buildId": "GENERATED_AT_RUNTIME",
  "startTime": "GENERATED_AT_RUNTIME",
  "endTime": "GENERATED_AT_RUNTIME",
  "summary": {
    "total": 0,
    "passed": 0,
    "failed": 0
  },
  "gates": [],
  "_note": "This is a template. Actual results are written by scripts/run-all-gates.sh"
}
```

---

## BUILD EXECUTION ORDER

**Agent 6 completes Steps 1-5 only. Steps 6-12 are executed by Claude Code.**

```
Step 1: Generate docs/gate-scripts-reference.md (Agent 6)
Step 2: Generate docs/gate-splitter.sh (Agent 6)
Step 3: Generate docs/build-gate-results.json + docs/build-transcript.md templates (Agent 6)
Step 4: Run RULE 7 POST-GENERATION HARDCODING AUDIT (Agent 6 self-check)
Step 5: Run PRE-COMPLETION STRUCTURAL VERIFICATION (Agent 6 self-check)
--- AGENT 6 STOPS HERE ---
Step 6: Claude Code runs: bash docs/gate-splitter.sh (extracts 26 scripts)
Step 7: Claude Code verifies: ls scripts/*.sh | wc -l (should equal 26)
Step 8: Claude Code implements application code phase by phase
Step 9: Claude Code executes: bash scripts/run-all-gates.sh
Step 10: If any gate FAILS -> Claude Code fixes and re-runs
Step 11: Claude Code validates build proof
Step 12: run-all-gates.sh updates docs/build-transcript.md with actual results
```

**CRITICAL:** Agent 6 produces documentation only. Claude Code extracts scripts and implements code.

---

## GATE EXECUTION REQUIREMENTS

1. `scripts/run-all-gates.sh` is EXTRACTED from `docs/gate-scripts-reference.md` by `gate-splitter.sh`
2. MUST use `set -euo pipefail`
3. MUST produce `docs/build-gate-results.json` with `"$schema": "build-gate-results-v1"`
4. MUST include 99+ total gates (structural + expansion)
5. MUST exit non-zero on any gate failure
6. MUST follow SCRIPT GENERATION RULES
7. MUST include the split-first guard (see below)

### Split-First Guard (MANDATORY in run-all-gates.sh)

The orchestrator MUST verify that scripts have been extracted before attempting to run them. Include this guard at the top of `run-all-gates.sh`:

```bash
# Split-first guard - ensure gate-splitter.sh has been run
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXPECTED_VERIFY_SCRIPTS=25

ACTUAL_VERIFY_SCRIPTS=$(ls -1 "$SCRIPT_DIR"/verify-*.sh 2>/dev/null | wc -l)
if [[ $ACTUAL_VERIFY_SCRIPTS -lt $EXPECTED_VERIFY_SCRIPTS ]]; then
  echo "[X] ERROR: Found $ACTUAL_VERIFY_SCRIPTS verify scripts, expected $EXPECTED_VERIFY_SCRIPTS"
  echo ""
  echo "    Scripts have not been extracted. Run this first:"
  echo "    bash docs/gate-splitter.sh"
  echo ""
  exit 1
fi
```

This prevents cryptic "script not found" errors if someone runs the orchestrator before extraction.

---

## DOWNSTREAM HANDOFF

**To Master Build Prompt:**
- docs/gate-scripts-reference.md contains all scripts
- docs/gate-splitter.sh ready to extract
- Templates ready for population

**To Agent 7 (QA):**
- Build proof must exist before QA begins

**To Agent 8 (Code Review):**
- Build proof is a hard blocker for audit

---

## PROMPT HYGIENE GATE

- [OK] Version Reference block present with Linked Documents (Section Y compliant)
- [OK] No dependency version pins outside VERSION HISTORY
- [OK] SCOPE BOUNDARY section (Agent 6 does NOT write application code)
- [OK] FILE OUTPUT MANIFEST: 4 files (was 26+)
- [OK] SPLITTABLE FORMAT SPECIFICATION with delimiter rules and strict content rules
- [OK] Content rules: FILE blocks only, no catalogue snippets allowed
- [OK] GATE SPLITTER UTILITY with duplicate detection and post-split verification
- [OK] MANDATORY SCRIPTS LIST (26 scripts as FILE: markers)
- [OK] PREFLIGHT SCOPE clarified (5 spec JSONs + reference.md only, NOT build outputs)
- [OK] PRE-COMPLETION VERIFICATION checks markers, not individual files
- [OK] SCRIPT GENERATION RULES (7 rules: Rules 1-5 structural, Rule 6 application-agnostic with BANNED PATTERNS table + REPLACEMENT PATTERNS, Rule 7 post-generation hardcoding audit)
- [OK] DYNAMIC GATE EXPANSION PATTERNS (all guarded)
- [OK] BUILD EXECUTION ORDER clarifies Agent 6 stops after Step 5 (Rule 7 audit + structural verification)
- [OK] Split-first guard pattern for run-all-gates.sh
- [OK] Templates clearly marked as templates

**Validation Date:** 2026-02-05
**Status:** Production Ready
