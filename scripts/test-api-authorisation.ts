/**
 * API AUTHORISATION COVERAGE & SCOPE TEST SUITE
 * =============================================
 * Static + unit coverage for the API authorisation layer.
 *
 * Why static assertions: the holes closed here were not logic bugs but MISSING
 * calls — routes that resolved a session and stopped, routes with no session
 * check at all, and a header-based admin bypass. A unit test cannot catch a
 * guard that was never added, so this suite asserts over the route files
 * themselves and fails if the coverage regresses.
 *
 * Covers:
 *   1. No hardcoded auth bypass anywhere in the API surface
 *   2. No hardcoded demo identities in field/dispatch routes
 *   3. Every private portal route resolves a verified session
 *   4. No route makes authorisation conditional on NODE_ENV
 *   5. Tenancy filters pin non-internal callers to their own org
 *   6. Site scope filters deny-all rather than widening on empty scope
 */

import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { orgScopeFilter, siteScopeFilter } from '../src/server/identity/api-guard';
import {
  scopeToFilter,
  tenantScopeFilter,
  SYSTEM_SCOPE,
  type TenantColumns,
} from '../src/server/identity/scope';
import type { UserSession } from '../src/server/identity';

let passed = 0;
function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    process.exit(1);
  }
  passed++;
  console.log(`✅ ${message}`);
}

const routeFiles = execSync('find src/app/api -name route.ts', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

const read = (f: string) => fs.readFileSync(f, 'utf8');
const stripComments = (s: string) =>
  s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

console.log(`\n── Scanning ${routeFiles.length} route handlers ──`);

console.log('\n── 1. No hardcoded authentication bypass ──');
const BYPASS_PATTERNS = [
  /admin-test-token/,
  /admin-curl-/,
  /headers\.get\('x-admin-role'\)/,
  /headers\.get\("x-admin-role"\)/,
];
const bypassOffenders = routeFiles.filter((f) => {
  const src = stripComments(read(f));
  return BYPASS_PATTERNS.some((p) => p.test(src));
});
assert(
  bypassOffenders.length === 0,
  `No route grants admin from a bearer token or request header${bypassOffenders.length ? ` (found: ${bypassOffenders.join(', ')})` : ''}`
);

console.log('\n── 2. No hardcoded demo identities ──');
const DEMO_IDS = [/'op-jack-turner'/, /'sup-test-01'/];
const demoOffenders = routeFiles.filter((f) => {
  const src = stripComments(read(f));
  return DEMO_IDS.some((p) => p.test(src));
});
assert(
  demoOffenders.length === 0,
  `No route falls back to a demo operative or provider org${demoOffenders.length ? ` (found: ${demoOffenders.join(', ')})` : ''}`
);

console.log('\n── 3. Private portal routes resolve a verified session ──');
const PRIVATE_PREFIXES = [
  'src/app/api/admin/',
  'src/app/api/engineer/',
  'src/app/api/contractor/',
  'src/app/api/clients/',
  'src/app/api/client/',
  'src/app/api/field/',
  'src/app/api/import/',
  'src/app/api/asset-intelligence/',
  'src/app/api/work-orders/',
];
// Endpoints that are public by design.
const PUBLIC_EXCEPTIONS = [
  'src/app/api/admin/login/route.ts',
  'src/app/api/admin/logout/route.ts',
  'src/app/api/clients/jobs/log/route.ts',
  'src/app/api/clients/jobs/analyze/route.ts',
];
const SESSION_MARKERS = /getCurrentSession|requireAdminApi|requirePortalApi|require(Client|Contractor|Engineer|Supplier)Api|verifySessionToken/;

const unguarded = routeFiles.filter(
  (f) =>
    PRIVATE_PREFIXES.some((p) => f.startsWith(p)) &&
    !PUBLIC_EXCEPTIONS.includes(f) &&
    !SESSION_MARKERS.test(read(f))
);
assert(
  unguarded.length === 0,
  `Every private portal route resolves a session${unguarded.length ? ` (missing: ${unguarded.join(', ')})` : ''}`
);

console.log('\n── 4. Authorisation is not conditional on NODE_ENV ──');
const envConditional = routeFiles.filter((f) =>
  /!session\s*&&\s*process\.env\.NODE_ENV/.test(stripComments(read(f)))
);
assert(
  envConditional.length === 0,
  `No route skips auth outside production${envConditional.length ? ` (found: ${envConditional.join(', ')})` : ''}`
);

console.log('\n── 5. Org tenancy filter ──');
const base: UserSession = {
  personId: 'p1',
  email: 'a@b.test',
  name: 'Test',
  role: 'CLIENT_ADMIN',
  orgId: 'org-client-1',
  orgName: 'Client One',
  orgType: 'CLIENT',
  activeApplication: 'CLIENT',
  permissions: [],
  scopes: [],
  expiresAt: Date.now() + 60_000,
} as UserSession;

const clientFilter = orgScopeFilter(base);
assert(
  clientFilter.filter === '&organisation_id=eq.org-client-1',
  'A client session is pinned to its own organisation'
);
assert(!clientFilter.unrestricted, 'A client session is never unrestricted');

const internal = { ...base, orgType: 'ENTIREFM', role: 'CEO' } as UserSession;
assert(orgScopeFilter(internal).unrestricted, 'An internal session is unrestricted');
assert(orgScopeFilter(internal).filter === '', 'An internal session adds no org predicate');

const viewAs = {
  ...base,
  orgType: 'ENTIREFM',
  viewAsContext: { isViewAs: true },
} as unknown as UserSession;
assert(
  !orgScopeFilter(viewAs).unrestricted,
  'An internal session acting as a tenant (View-As) is scoped, not unrestricted'
);

console.log('\n── 6. Site scope filter fails closed ──');
const noScopes = siteScopeFilter(base);
assert(noScopes.denyAll, 'A session with no site scopes denies all rows');
assert(noScopes.filter === '', 'Deny-all emits no predicate (never an empty IN list)');

const scoped = {
  ...base,
  scopes: [
    { type: 'SITE', id: 'site-a' },
    { type: 'SITE', id: 'site-b' },
  ],
} as UserSession;
assert(
  siteScopeFilter(scoped).filter === '&site_id=in.(site-a,site-b)',
  'Explicit site scopes become an IN predicate'
);
assert(!siteScopeFilter(scoped).denyAll, 'A scoped session is not deny-all');

const orgWide = {
  ...base,
  scopes: [{ type: 'ORGANISATION', id: 'org-client-1' }],
} as UserSession;
assert(
  siteScopeFilter(orgWide).unrestricted,
  'An organisation-level scope sees every site in that organisation'
);

console.log('\n── 7. Domain queries require an explicit scope ──');
// The tenancy filter only helps if it cannot be skipped by omission. These
// signatures take a required `scope`, so a new caller is a decision the
// compiler forces rather than one that can be left out silently.
const SCOPED_SIGNATURES: { file: string; fn: string }[] = [
  { file: 'src/server/work/index.ts', fn: 'listWorkOrders' },
  { file: 'src/server/work/index.ts', fn: 'listServiceRequests' },
  { file: 'src/server/work/index.ts', fn: 'listActiveSLARisks' },
  { file: 'src/server/estate/index.ts', fn: 'listSites' },
  { file: 'src/server/estate/index.ts', fn: 'listAssets' },
  { file: 'src/server/estate/index.ts', fn: 'getSite' },
  { file: 'src/server/estate/index.ts', fn: 'getAsset' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getHighCostAssets' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getRepeatFailureAssets' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetDataQuality' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getReplacementReviewCandidates' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getSiteAssetExposure' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetCostLedger' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetFailureHistory' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getConditionAssessmentHistory' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetClassPerformance' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetLifecycleProfile' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'computeRepairToReplacementRatio' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getAssetsApproachingExpectedLife' },
  { file: 'src/server/asset-intelligence/index.ts', fn: 'getEnrichmentQueue' },
];
const unscopedSignatures = SCOPED_SIGNATURES.filter(({ file, fn }) => {
  const src = read(file);
  const at = src.indexOf(`export async function ${fn}(`);
  if (at === -1) return true;
  // The parameter list ends at the return type annotation.
  const params = src.slice(at, src.indexOf('): Promise<', at));
  return !/\bscope\s*[:?]|scope: QueryScope/.test(params);
});
assert(
  unscopedSignatures.length === 0,
  `Every tenant-aware domain query takes a required scope${unscopedSignatures.length ? ` (missing: ${unscopedSignatures.map((u) => u.fn).join(', ')})` : ''}`
);

console.log('\n── 8. Tenant scope resolution ──');
const WORK_ORDER_COLUMNS: TenantColumns = {
  organisation: 'organisation_id',
  provider: 'provider_organisation_id',
  site: 'site_id',
};

assert(
  tenantScopeFilter(base, WORK_ORDER_COLUMNS).filter ===
    '&organisation_id=eq.org-client-1',
  'A client sees only work orders belonging to its own organisation'
);

const contractor = {
  ...base,
  orgId: 'org-contractor-9',
  orgType: 'CONTRACTOR',
  role: 'CONTRACTOR_ADMIN',
} as UserSession;
assert(
  tenantScopeFilter(contractor, WORK_ORDER_COLUMNS).filter ===
    '&provider_organisation_id=eq.org-contractor-9',
  'A contractor is scoped by delivery organisation, not by the client that owns the work'
);
assert(
  tenantScopeFilter(contractor, { organisation: 'organisation_id' }).denyAll,
  'A contractor querying a table with no provider column is denied, not scoped to the client'
);
assert(
  tenantScopeFilter({ ...base, orgType: 'UNKNOWN_TYPE' } as unknown as UserSession, WORK_ORDER_COLUMNS)
    .denyAll,
  'An unrecognised org type is denied rather than treated as internal'
);
assert(
  tenantScopeFilter(internal, WORK_ORDER_COLUMNS).unrestricted,
  'An internal session sees across tenants'
);

// The organisation predicate is the tenant boundary; site scopes narrow within
// it. A client with site scopes gets both; a client with none still gets the
// boundary, rather than being locked out of its own estate.
const clientWithSites = {
  ...base,
  scopes: [
    { type: 'SITE', id: 'site-a' },
    { type: 'SITE', id: 'site-b' },
  ],
} as UserSession;
assert(
  tenantScopeFilter(clientWithSites, WORK_ORDER_COLUMNS).filter ===
    '&organisation_id=eq.org-client-1&site_id=in.(site-a,site-b)',
  'Site scopes narrow within the tenant, on top of the organisation boundary'
);
assert(
  tenantScopeFilter(base, WORK_ORDER_COLUMNS).filter.startsWith('&organisation_id=eq.'),
  'A client with no site scopes still carries the organisation boundary'
);
assert(
  !tenantScopeFilter(viewAs, WORK_ORDER_COLUMNS).unrestricted,
  'A View-As session is confined to the tenant being viewed'
);

console.log('\n── 9. QueryScope sentinels ──');
assert(
  scopeToFilter(SYSTEM_SCOPE, WORK_ORDER_COLUMNS).unrestricted,
  'SYSTEM_SCOPE is unrestricted, for cron sweeps and platform roll-ups'
);
assert(
  scopeToFilter(null, WORK_ORDER_COLUMNS).denyAll,
  'A null scope denies everything — no identity returns nothing, not everything'
);
assert(
  scopeToFilter(null, WORK_ORDER_COLUMNS).filter === '',
  'A denied scope emits no predicate'
);

console.log('\n── 10. SYSTEM_SCOPE use stays auditable ──');
const systemScopeUsers = execSync(
  "grep -rl 'SYSTEM_SCOPE' --include='*.ts' --include='*.tsx' src || true",
  { encoding: 'utf8' }
)
  .split('\n')
  .filter(Boolean)
  .filter((f) => !f.includes('identity/scope.ts'));
// Not a cap on correctness — a tripwire. If this list grows, the bypass is
// spreading and each new site deserves to be looked at rather than assumed.
assert(
  systemScopeUsers.every((f) => f.startsWith('src/server/')),
  `SYSTEM_SCOPE is used only in platform code, never in a route or page (found: ${systemScopeUsers.filter((f) => !f.startsWith('src/server/')).join(', ') || 'none'})`
);

console.log(`\n✅ ALL ${passed} ASSERTIONS PASSED — API authorisation coverage holds.\n`);
