/**
 * PURE SESSION ACCESS HELPERS
 * ===========================
 * Predicates that read entitlements straight off a verified session object.
 *
 * Why these are not in ./index
 * ----------------------------
 * `./index` imports `next/headers` in order to mint and read the session
 * cookie. Anything that imports it at runtime is therefore server-only, and
 * Next refuses the build if such a module reaches a Client Component's import
 * graph. `scope.ts` needs these predicates but is itself pulled in by
 * `@/server/work`, which a client component (SLAPill) imports for the pure
 * `computeSlaStatus` — so routing them through `./index` put `next/headers`
 * in a client graph and broke `next build`.
 *
 * These functions never touch the request: they take a session and return a
 * verdict. Keeping them in their own module lets the scoping layer stay
 * request-free, and the type-only import below is erased at compile time, so
 * this file has no runtime edge back to `./index`.
 */

import type { UserSession } from './index';

/**
 * Site ids a session is entitled to, or '*' for every site.
 *
 * Internal admin roles see everything. An organisation-level scope is also
 * universal within that tenant — the tenant predicate is what confines it.
 * Otherwise the answer is exactly the sites named by SITE scopes.
 */
export function getAuthorizedSiteIds(session: UserSession): string[] | '*' {
  if (session.orgType === 'ENTIREFM' && (session.role === 'SUPER_ADMIN' || session.role === 'CEO' || session.role === 'ADMINISTRATOR')) {
    return '*';
  }
  // If user has organization-level universal scope
  const hasOrgScope = session.scopes.some((s) => s.type === 'ORGANISATION' && s.id === session.orgId);
  if (hasOrgScope) {
    return '*';
  }
  // Otherwise collect explicitly scoped sites
  const siteScopes = session.scopes.filter((s) => s.type === 'SITE').map((s) => s.id);
  return siteScopes;
}
