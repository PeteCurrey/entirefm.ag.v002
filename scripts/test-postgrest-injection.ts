/**
 * POSTGREST FILTER INJECTION — BEHAVIOURAL + STATIC TEST
 * ======================================================
 * Queries are built as PostgREST query strings, so an un-encoded value can add
 * its own filters. `&` starts a new filter and `=` separates name from value,
 * so a value of `x&status=eq.CANCELLED` silently rewrites the query — the
 * injected filter is then ANDed in by PostgREST, and the caller sees a
 * plausible but wrong result rather than an error.
 *
 * Part 1 sends hostile values through real domain functions and reads the
 * outgoing URL, proving the payload lands as a value and not as structure.
 * Part 2 is the regression lock: it fails if any new filter interpolation is
 * added without encoding.
 */

process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://injection-test.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-only-not-a-real-key';

import fs from 'node:fs';
import { execSync } from 'node:child_process';

const outgoing: string[] = [];
globalThis.fetch = (async (url: unknown) => {
  outgoing.push(String(url).replace('http://injection-test.invalid/rest/v1/', ''));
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

/** The filters PostgREST would actually parse out of a query string. */
function filterNames(query: string): string[] {
  const [, qs = ''] = query.split('?');
  return qs
    .split('&')
    .map((part) => part.split('=')[0])
    .filter(Boolean);
}

const PAYLOADS: [string, string][] = [
  ['extra filter', 'x&status=eq.CANCELLED'],
  ['widen with or', 'x&or=(id.not.is.null)'],
  ['escape the value', 'x&select=*,organisation:organisations(*)'],
  ['comma breakout', 'x,y'],
  ['limit override', 'x&limit=10000'],
];

async function main() {
  const { listWorkOrders, listServiceRequests } = await import('@/server/work');
  const { SYSTEM_SCOPE } = await import('@/server/identity/scope');

  console.log('\n── 1. Hostile values land as values, not as query structure ──');
  for (const [label, payload] of PAYLOADS) {
    outgoing.length = 0;
    await listWorkOrders({ scope: SYSTEM_SCOPE, siteId: payload });
    const query = outgoing[0] || '';
    const names = filterNames(query);

    assert(
      !names.includes('status') &&
        !names.includes('or') &&
        !names.includes('limit') &&
        names.filter((n) => n === 'select').length <= 1,
      `${label}: payload adds no filter of its own`
    );
    assert(
      !query.includes(payload),
      `${label}: the raw payload never appears unencoded in the query`
    );
  }

  console.log('\n── 2. The encoded value still round-trips to the original ──');
  outgoing.length = 0;
  const hostile = 'x&status=eq.CANCELLED';
  await listServiceRequests({ scope: SYSTEM_SCOPE, siteId: hostile });
  const sent = outgoing[0] || '';
  const siteFilter = sent
    .split('&')
    .find((p) => p.startsWith('site_id='))
    ?.slice('site_id='.length);
  assert(siteFilter !== undefined, 'The site filter is present');
  assert(
    decodeURIComponent(siteFilter!.replace(/^eq\./, '')) === hostile,
    'Decoding gives back exactly the value supplied — encoded, not mangled or stripped'
  );

  console.log('\n── 3. Regression lock: every filter interpolation is encoded ──');
  // Matches an operator immediately followed by an interpolation — the position
  // where a value becomes part of the query string. `in.(...)` lists do not
  // match, because the operator is followed by '(' and those lists are built
  // from ids encoded individually before joining.
  const OPERATORS =
    '(?:eq|neq|gt|gte|lt|lte|like|ilike|is|fts|plfts|phfts|wfts|cs|cd|ov|sl|sr|nxl|nxr|adj|match|imatch)';
  const interpolation = new RegExp(`\\b${OPERATORS}\\.\\$\\{`, 'g');

  const files = execSync("find src -name '*.ts' -o -name '*.tsx'", { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);

  const offenders: string[] = [];
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    // Identifiers this file assigns from encodeURIComponent are already encoded;
    // wrapping them again would yield %2520 and break the query.
    const preEncoded = new Set<string>();
    for (const m of src.matchAll(
      /(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*[^;]*encodeURIComponent/g
    )) {
      preEncoded.add(m[1]);
    }

    for (const m of src.matchAll(interpolation)) {
      const start = m.index! + m[0].length - 2;
      // Walk to the matching close brace.
      let depth = 0;
      let end = start;
      for (let i = start + 1; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }
      const expr = src.slice(start + 2, end).trim();
      if (expr.includes('encodeURIComponent')) continue;
      const root = expr.match(/^([A-Za-z_$][\w$]*)/)?.[1];
      if (root && preEncoded.has(root)) continue;
      offenders.push(`${file}: \${${expr}}`);
    }
  }

  assert(
    offenders.length === 0,
    `No un-encoded PostgREST filter interpolation anywhere in src${
      offenders.length ? ` (found ${offenders.length}: ${offenders.slice(0, 5).join('; ')})` : ''
    }`
  );

  console.log(`\n✅ ALL ${passed} ASSERTIONS PASSED — filter values cannot become query structure.\n`);
}

main();
