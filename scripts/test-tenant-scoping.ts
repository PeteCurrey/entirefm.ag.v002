/**
 * TENANT SCOPING — WIRE-LEVEL TEST
 * ================================
 * Asserts the PostgREST query each scope actually produces, by intercepting
 * fetch before it leaves the process.
 *
 * Why at this level: the unit tests in test-api-authorisation check that the
 * filter functions return the right string. That is not the same claim as "the
 * query that reaches the database carries the predicate" — a domain function
 * can compute a correct filter and then forget to append it, which is exactly
 * the kind of mistake this layer is meant to prevent. So these assertions read
 * the outgoing URL.
 *
 * No database is contacted: fetch is replaced before the modules load.
 */

process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://tenant-scope-test.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only-not-a-real-key';

const outgoing: string[] = [];
globalThis.fetch = (async (url: unknown) => {
  outgoing.push(String(url).replace('http://tenant-scope-test.invalid/rest/v1/', ''));
  return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
}) as typeof fetch;

let passed = 0;
function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    process.exit(1);
  }
  passed++;
  console.log(`✅ ${message}`);
}

function predicatesOf(query: string | undefined): string {
  if (!query) return '(no query)';
  const found = query.match(/&(organisation_id|provider_organisation_id|site_id)=[^&]*/g);
  return found ? found.join('') : '(unrestricted)';
}

async function main() {
  const { listWorkOrders, listServiceRequests } = await import('@/server/work');
  const { listAssets } = await import('@/server/estate');
  const { SYSTEM_SCOPE } = await import('@/server/identity/scope');

  const base = {
    personId: 'p',
    email: 'e@x.test',
    name: 'n',
    permissions: [],
    scopes: [],
    expiresAt: Date.now() + 60_000,
  } as any;

  const internal = { ...base, role: 'CEO', orgId: 'tafm', orgType: 'ENTIREFM', activeApplication: 'ADMIN' };
  const client = { ...base, role: 'CLIENT_ADMIN', orgId: 'org-client-1', orgType: 'CLIENT', activeApplication: 'CLIENT' };
  const clientSited = {
    ...client,
    role: 'CLIENT_SITE_MANAGER',
    scopes: [{ type: 'SITE', id: 'site-a' }, { type: 'SITE', id: 'site-b' }],
  };
  const contractor = { ...base, role: 'CONTRACTOR_ADMIN', orgId: 'org-contr-9', orgType: 'CONTRACTOR', activeApplication: 'CONTRACTOR' };
  const viewAs = {
    ...base,
    role: 'CLIENT_ADMIN',
    orgId: 'org-client-7',
    orgType: 'CLIENT',
    activeApplication: 'CLIENT',
    viewAsContext: {
      isViewAs: true, operatorPersonId: 'a', operatorEmail: 'a@x.test',
      operatorName: 'A', originalRole: 'CEO', startedAt: '',
    },
  };

  async function workOrderQuery(scope: any): Promise<string | undefined> {
    outgoing.length = 0;
    await listWorkOrders({ scope, limit: 5 });
    return outgoing[0];
  }
  async function serviceRequestQuery(scope: any): Promise<string | undefined> {
    outgoing.length = 0;
    await listServiceRequests({ scope });
    return outgoing[0];
  }

  console.log('\n── work_orders: organisation_id + provider_organisation_id + site_id ──');
  assert(
    predicatesOf(await workOrderQuery(internal)) === '(unrestricted)',
    'An internal session queries work orders across every tenant'
  );
  assert(
    predicatesOf(await workOrderQuery(client)) === '&organisation_id=eq.org-client-1',
    'A client session carries its own organisation predicate to the database'
  );
  assert(
    predicatesOf(await workOrderQuery(clientSited)) ===
      '&organisation_id=eq.org-client-1&site_id=in.(site-a,site-b)',
    'Site scopes reach the database as a narrowing inside the tenant'
  );
  assert(
    predicatesOf(await workOrderQuery(contractor)) === '&provider_organisation_id=eq.org-contr-9',
    'A contractor is confined to work it is the provider on, never the client estate'
  );
  assert(
    predicatesOf(await workOrderQuery(viewAs)) === '&organisation_id=eq.org-client-7',
    'A View-As session queries as the tenant it is viewing, not as TAFM'
  );
  assert(
    predicatesOf(await workOrderQuery(SYSTEM_SCOPE)) === '(unrestricted)',
    'SYSTEM_SCOPE reaches every row, for cron sweeps and platform roll-ups'
  );
  assert(
    (await workOrderQuery(null)) === undefined,
    'A null scope issues no query at all — nothing is read without an identity'
  );

  console.log('\n── service_requests: no provider column, so a contractor has no claim ──');
  assert(
    predicatesOf(await serviceRequestQuery(client)) === '&organisation_id=eq.org-client-1',
    'A client session is scoped on service requests'
  );
  assert(
    (await serviceRequestQuery(contractor)) === undefined,
    'A contractor querying service requests is denied, not silently given the client scope'
  );
  assert(
    (await serviceRequestQuery(null)) === undefined,
    'A null scope issues no service-request query'
  );

  console.log('\n── assets: site_id only, so the reach is resolved before querying ──');
  outgoing.length = 0;
  await listAssets({ scope: client });
  const assetQueries = [...outgoing];
  assert(
    assetQueries.some((q) => q.startsWith('sites?organisation_id=eq.org-client-1')),
    "A client's asset query first resolves which sites its organisation owns"
  );
  assert(
    !assetQueries.some((q) => q.startsWith('assets?') && !/site_id=in\.\(/.test(q)),
    'No unscoped assets query is issued for a client session'
  );

  outgoing.length = 0;
  await listAssets({ scope: null });
  assert(outgoing.length === 0, 'A null scope issues no asset query');

  outgoing.length = 0;
  await listAssets({ scope: internal });
  assert(
    outgoing.some((q) => q.startsWith('assets?') && !/site_id=in\.\(/.test(q)),
    'An internal session reads assets unscoped'
  );

  console.log(`\n✅ ALL ${passed} ASSERTIONS PASSED — tenant scoping reaches the wire.\n`);
}

main();
