/**
 * TENANT QUERY SCOPING
 * ====================
 * Turns a verified session into the PostgREST predicate that confines a query
 * to the rows that session is entitled to see.
 *
 * Why this lives below the route layer
 * ------------------------------------
 * The domain list functions (listWorkOrders, listSites, listAssets, …) queried
 * every tenant's rows and left it to each caller to narrow them. That is the
 * wrong default: a route that forgets to pass a filter leaks silently and
 * returns a plausible-looking result, so the mistake is invisible in testing.
 * These functions now take the session and scope the query themselves, which
 * makes the safe behaviour the one you get by doing nothing.
 *
 * Fail-closed rule
 * ----------------
 * An unrecognised org type, or a tenant org asking for a table with no column
 * tying rows to it, yields `denyAll` — the caller returns an empty list rather
 * than an unscoped query. An empty id list is never interpolated into an
 * `in.()` predicate, because PostgREST rejects it and the surrounding filter
 * would then widen the query instead of narrowing it.
 */

import { dbQuery } from '../db/client';
import type { UserSession } from './index';
import { getAuthorizedSiteIds } from './session-access';

export interface ScopeFilter {
  /** Append directly to a PostgREST query string (may be ''). */
  filter: string;
  /** True when the caller may see every row (internal universal scope). */
  unrestricted: boolean;
  /** True when the caller has no authorised rows at all — return empty. */
  denyAll: boolean;
}

export const UNRESTRICTED: ScopeFilter = { filter: '', unrestricted: true, denyAll: false };
export const DENY_ALL: ScopeFilter = { filter: '', unrestricted: false, denyAll: true };

/**
 * The columns on a table that tie a row to a tenant. Omit one and that
 * relationship is treated as absent, not as permission.
 */
export interface TenantColumns {
  /** The client organisation the row belongs to. */
  organisation?: string;
  /** The delivery organisation (contractor or supplier) carrying out the work. */
  provider?: string;
  /** The site the row sits under, for site-level membership scopes. */
  site?: string;
}

/** An internal session with no View-As context sees across tenants. */
export function isUnscopedInternal(session: UserSession): boolean {
  return session.orgType === 'ENTIREFM' && !session.viewAsContext?.isViewAs;
}

/**
 * The organisation a session's rows must belong to.
 *
 * A View-As session is minted with orgId, orgType, role and scopes already
 * swapped to the target tenant (see startViewAsSession), so the session's own
 * orgId is the tenant's. The only thing viewAsContext changes here is that it
 * withholds the cross-tenant visibility an internal session would otherwise
 * have: an operator reviewing a client's portal sees what that client sees.
 */
export function effectiveOrgId(session: UserSession): string {
  return session.orgId;
}

/**
 * Narrows within a tenant, when the membership says which sites.
 *
 * Two different things are deliberately kept apart here. The organisation
 * predicate is the TENANT BOUNDARY and is applied unconditionally by the caller.
 * Site scopes are an INTRA-TENANT permission — which of my own sites may I see —
 * and they narrow only when present.
 *
 * So an empty site-scope list means "no narrowing inside my organisation", not
 * "deny everything". Conflating the two would lock out every client whose
 * membership_scopes rows have not been populated, while adding nothing: the
 * unconditional organisation predicate is what stops a client reaching another
 * tenant, and that holds whether or not site scopes exist.
 */
function siteNarrowing(session: UserSession, column?: string): ScopeFilter | null {
  if (!column) return null;
  const authorised = getAuthorizedSiteIds(session);
  if (authorised === '*') return null;
  if (authorised.length === 0) return null;
  const list = authorised.map((id) => encodeURIComponent(id)).join(',');
  return { filter: `&${column}=in.(${list})`, unrestricted: false, denyAll: false };
}

/**
 * Confines a query to the caller's own tenant.
 *
 *   internal            → unrestricted
 *   client              → its own organisation, narrowed by site scopes
 *   contractor/supplier → only rows where it is the delivery organisation
 *   anything else       → deny all
 */
export function tenantScopeFilter(session: UserSession, columns: TenantColumns): ScopeFilter {
  if (isUnscopedInternal(session)) return UNRESTRICTED;

  const orgId = effectiveOrgId(session);

  if (session.orgType === 'CLIENT' || session.orgType === 'ENTIREFM') {
    if (!columns.organisation) return DENY_ALL;
    const narrowed = siteNarrowing(session, columns.site);
    if (narrowed?.denyAll) return DENY_ALL;
    return {
      filter: `&${columns.organisation}=eq.${encodeURIComponent(orgId)}${narrowed?.filter || ''}`,
      unrestricted: false,
      denyAll: false,
    };
  }

  if (session.orgType === 'CONTRACTOR' || session.orgType === 'SUPPLIER') {
    // A contractor is not the tenant that owns the work — it is the party
    // delivering it, so scoping it by organisation_id would show it the client's
    // whole estate. Without a provider column there is nothing to scope by.
    if (!columns.provider) return DENY_ALL;
    return {
      filter: `&${columns.provider}=eq.${encodeURIComponent(orgId)}`,
      unrestricted: false,
      denyAll: false,
    };
  }

  return DENY_ALL;
}

/**
 * Site ids a session may see, resolving an organisation-wide scope into the
 * actual site list. Needed for tables such as `assets` that carry only
 * `site_id` and no organisation column, where an org-level membership scope
 * cannot be expressed as a predicate without a lookup.
 */
export async function resolveAuthorizedSiteIds(session: UserSession): Promise<'*' | string[]> {
  if (isUnscopedInternal(session)) return '*';

  const explicit = getAuthorizedSiteIds(session);
  if (explicit !== '*' && explicit.length > 0) return explicit;

  const orgId = effectiveOrgId(session);

  if (session.orgType === 'CLIENT' || session.orgType === 'ENTIREFM') {
    const { data } = await dbQuery<{ id: string }[]>(
      `sites?organisation_id=eq.${encodeURIComponent(orgId)}&select=id`
    );
    return (data || []).map((row) => row.id);
  }

  if (session.orgType === 'CONTRACTOR' || session.orgType === 'SUPPLIER') {
    // A provider's reach is the sites it has been given work on, not an estate.
    const { data } = await dbQuery<{ site_id: string }[]>(
      `work_orders?provider_organisation_id=eq.${encodeURIComponent(orgId)}&select=site_id`
    );
    const unique = new Set((data || []).map((row) => row.site_id).filter(Boolean));
    return [...unique];
  }

  return [];
}

/**
 * The same, as a predicate on a site column. Returns `denyAll` when the
 * session reaches no sites at all.
 */
export async function siteIdScopeFilter(
  session: UserSession,
  column = 'site_id'
): Promise<ScopeFilter> {
  const ids = await resolveAuthorizedSiteIds(session);
  if (ids === '*') return UNRESTRICTED;
  if (ids.length === 0) return DENY_ALL;
  const list = ids.map((id) => encodeURIComponent(id)).join(',');
  return { filter: `&${column}=in.(${list})`, unrestricted: false, denyAll: false };
}

// --------------------------------------------------------------------------
// QUERY SCOPE — the value every tenant-aware domain query must be given
// --------------------------------------------------------------------------

/**
 * Marks a query made by the platform itself rather than on behalf of a user:
 * cron sweeps, notification fan-out, internal reporting roll-ups. Named and
 * greppable on purpose — `grep -rn SYSTEM_SCOPE` lists every place the tenancy
 * filter is deliberately skipped, so the exceptions stay auditable instead of
 * hiding behind an omitted argument.
 */
export const SYSTEM_SCOPE = 'SYSTEM_SCOPE_UNRESTRICTED' as const;

/**
 * A session, the system sentinel, or null. `null` denies everything: a query
 * made with no identity returns nothing rather than everything.
 *
 * This is a required argument on the tenant-aware list functions, so adding a
 * caller is a decision TypeScript makes you take rather than one you can omit.
 */
export type QueryScope = UserSession | typeof SYSTEM_SCOPE | null;

/** Resolves a QueryScope into a predicate for the given table's columns. */
export function scopeToFilter(scope: QueryScope, columns: TenantColumns): ScopeFilter {
  if (scope === SYSTEM_SCOPE) return UNRESTRICTED;
  if (!scope) return DENY_ALL;
  return tenantScopeFilter(scope, columns);
}

/** The site-id form, for tables carrying no organisation column. */
export async function scopeToSiteFilter(
  scope: QueryScope,
  column = 'site_id'
): Promise<ScopeFilter> {
  if (scope === SYSTEM_SCOPE) return UNRESTRICTED;
  if (!scope) return DENY_ALL;
  return siteIdScopeFilter(scope, column);
}

// --------------------------------------------------------------------------
// SINGLE-ROW REACH
// For the by-id getters, where there is no predicate to narrow — only a row
// to accept or reject. Checked after the read, because the row's own tenancy
// columns are what decide, so an id cannot be guessed into access.
// --------------------------------------------------------------------------

/** Whether a scope reaches a specific site. */
export async function scopeReachesSite(
  scope: QueryScope,
  siteId: string,
  siteOrganisationId?: string
): Promise<boolean> {
  if (scope === SYSTEM_SCOPE) return true;
  if (!scope) return false;
  if (isUnscopedInternal(scope)) return true;
  if (siteOrganisationId && scope.orgType === 'CLIENT') {
    return siteOrganisationId === effectiveOrgId(scope);
  }
  const reachable = await resolveAuthorizedSiteIds(scope);
  return reachable === '*' || reachable.includes(siteId);
}

/** Whether a scope reaches a specific asset, via the site the asset sits on. */
export async function scopeReachesAsset(scope: QueryScope, assetId: string): Promise<boolean> {
  if (scope === SYSTEM_SCOPE) return true;
  if (!scope) return false;
  if (isUnscopedInternal(scope)) return true;
  const { data } = await dbQuery<{ site_id: string }[]>(
    `assets?id=eq.${encodeURIComponent(assetId)}&select=site_id&limit=1`
  );
  const siteId = data?.[0]?.site_id;
  if (!siteId) return false;
  return scopeReachesSite(scope, siteId);
}
