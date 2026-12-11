/**
 * TAFM ADMIN API BOUNDARY GUARD
 * =================================
 * Single enforcement point for every /api/admin/* route handler.
 *
 * Why this exists:
 *   Next.js middleware gates the /admin/* PAGE routes, but /api/admin/* paths
 *   begin with /api/ and therefore never reach that gate. Each admin API route
 *   must authorise itself. Doing that inline, route by route, is how 32 handlers
 *   ended up publicly callable in production. This module makes the correct
 *   behaviour a one-line import so new routes cannot silently omit it.
 *
 * Security properties:
 *   - FAILS CLOSED. Any error resolving the session yields 401, never a pass.
 *   - Verifies the HMAC-signed session cookie (via getCurrentSession).
 *   - Requires orgType TAFM *and* activeApplication ADMIN, so a client,
 *     contractor, supplier or engineer session cannot reach internal endpoints.
 *   - Optionally requires a granular PermissionCode, so read endpoints and
 *     mutating endpoints are not equivalent.
 *   - Never echoes the thrown message to the caller; internal guard text is
 *     logged server-side and the client receives a fixed, non-enumerating body.
 */

import { NextResponse } from 'next/server';
import {
  getCurrentSession,
  hasPermission,
  requireAdminSession,
  type PermissionCode,
  type UserSession,
} from './index';

export type AdminApiGuard =
  | { ok: true; session: UserSession; response?: undefined }
  | { ok: false; session?: undefined; response: NextResponse };

const UNAUTHENTICATED = { success: false, error: 'Unauthorized' } as const;
const FORBIDDEN = {
  success: false,
  error: 'Forbidden: this endpoint is restricted to TAFM internal operations staff',
} as const;

/**
 * Authorises the caller for an internal admin API route.
 *
 * @param permission Optional granular permission the caller must hold.
 *                   SUPER_ADMIN / CEO / ADMINISTRATOR satisfy any permission
 *                   (see hasPermission).
 *
 * Usage:
 *   const guard = await requireAdminApi('operations:write');
 *   if (!guard.ok) return guard.response;
 *   const session = guard.session;
 */
export async function requireAdminApi(permission?: PermissionCode): Promise<AdminApiGuard> {
  let session: UserSession | null = null;

  try {
    session = await getCurrentSession();
  } catch (err) {
    console.error('[admin-api-guard] Session resolution failed — denying request.', err);
    return { ok: false, response: NextResponse.json(UNAUTHENTICATED, { status: 401 }) };
  }

  if (!session) {
    return { ok: false, response: NextResponse.json(UNAUTHENTICATED, { status: 401 }) };
  }

  try {
    requireAdminSession(session);
  } catch (err: any) {
    console.warn(
      `[admin-api-guard] Denied non-internal session (orgType=${session.orgType}, portal=${session.activeApplication}): ${err?.message}`
    );
    return { ok: false, response: NextResponse.json(FORBIDDEN, { status: 403 }) };
  }

  if (permission && !hasPermission(session, permission)) {
    console.warn(
      `[admin-api-guard] Session ${session.personId} (role=${session.role}) lacks required permission '${permission}'.`
    );
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: `Forbidden: missing required permission '${permission}'` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

// =============================================================================
// PORTAL API GUARDS — client, contractor, engineer and supplier surfaces
// =============================================================================
//
// Same reasoning as requireAdminApi: middleware gates the PAGE routes for each
// portal, but /api/<portal>/* paths begin with /api/ and never reach that gate.
// Edge gating also decodes the session cookie WITHOUT verifying its HMAC, so a
// forged cookie passes middleware. These guards call getCurrentSession, which
// verifies the signature, and are therefore the real enforcement point.

import {
  canAccessSite,
  getAuthorizedSiteIds,
  type OrgType,
  type RoleCode,
} from './index';

export interface PortalApiRequirement {
  /** Org types permitted on this surface. */
  orgTypes: OrgType[];
  /** If set, the session role must be one of these. */
  roles?: RoleCode[];
  /** Granular permission the caller must hold. */
  permission?: PermissionCode;
  /**
   * Whether internal TAFM staff may act on this surface (support and
   * dispatch legitimately operate across portals). Defaults to true.
   */
  allowInternal?: boolean;
  /** Whether an audited View-As context satisfies the org-type check. Defaults to true. */
  allowViewAs?: boolean;
  /** Human-readable surface name, used in the refusal message. */
  surface: string;
}

export type PortalApiGuard =
  | { ok: true; session: UserSession; response?: undefined }
  | { ok: false; session?: undefined; response: NextResponse };

export async function requirePortalApi(req: PortalApiRequirement): Promise<PortalApiGuard> {
  const allowInternal = req.allowInternal !== false;
  const allowViewAs = req.allowViewAs !== false;

  let session: UserSession | null = null;
  try {
    session = await getCurrentSession();
  } catch (err) {
    console.error('[portal-api-guard] Session resolution failed — denying request.', err);
    return { ok: false, response: NextResponse.json(UNAUTHENTICATED, { status: 401 }) };
  }

  if (!session) {
    return { ok: false, response: NextResponse.json(UNAUTHENTICATED, { status: 401 }) };
  }

  const isViewAs = !!session.viewAsContext?.isViewAs;
  const orgTypeAllowed =
    req.orgTypes.includes(session.orgType) ||
    (allowInternal && session.orgType === 'ENTIREFM') ||
    (allowViewAs && isViewAs);

  if (!orgTypeAllowed) {
    console.warn(
      `[portal-api-guard] Denied ${session.orgType} session on ${req.surface} (allowed: ${req.orgTypes.join(', ')}).`
    );
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: `Forbidden: ${req.surface} is not available to your account type` },
        { status: 403 }
      ),
    };
  }

  if (req.roles && req.roles.length > 0) {
    const roleAllowed =
      req.roles.includes(session.role) ||
      (allowInternal && session.orgType === 'ENTIREFM') ||
      (allowViewAs && isViewAs);
    if (!roleAllowed) {
      console.warn(`[portal-api-guard] Role ${session.role} denied on ${req.surface}.`);
      return {
        ok: false,
        response: NextResponse.json(
          { success: false, error: `Forbidden: ${req.surface} requires a different role` },
          { status: 403 }
        ),
      };
    }
  }

  if (req.permission && !hasPermission(session, req.permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: `Forbidden: missing required permission '${req.permission}'` },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

/** Client portal (/api/clients, /api/client). */
export function requireClientApi(permission?: PermissionCode) {
  return requirePortalApi({ orgTypes: ['CLIENT'], permission, surface: 'the client portal' });
}

/** Contractor office portal (/api/contractor). Approved suppliers included. */
export function requireContractorApi(permission?: PermissionCode) {
  return requirePortalApi({
    orgTypes: ['CONTRACTOR', 'SUPPLIER'],
    permission,
    surface: 'the contractor portal',
  });
}

/** Field engineer surface (/api/engineer). */
export function requireEngineerApi(permission?: PermissionCode) {
  return requirePortalApi({
    orgTypes: ['CONTRACTOR', 'SUPPLIER', 'CLIENT'],
    roles: ['ENGINEER', 'CONTRACTOR_ENGINEER'],
    permission,
    surface: 'the engineer app',
  });
}

/** Supplier portal (/api/supplier, /api/supplier-portal). */
export function requireSupplierApi(permission?: PermissionCode) {
  return requirePortalApi({ orgTypes: ['SUPPLIER'], permission, surface: 'the supplier portal' });
}

// =============================================================================
// TENANCY FILTERS — turn session scope into a PostgREST predicate
// =============================================================================

export interface ScopeFilter {
  /** Append directly to a PostgREST query string (may be ''). */
  filter: string;
  /** True when the caller may see every row (internal universal scope). */
  unrestricted: boolean;
  /**
   * True when the caller has no authorised rows at all. Callers MUST return an
   * empty result rather than querying — an empty IN list is not valid PostgREST
   * and would otherwise widen, not narrow, the query.
   */
  denyAll: boolean;
}

/**
 * Restricts a query to the caller's own organisation.
 * Internal TAFM sessions are unrestricted; every other org type is pinned
 * to its own orgId regardless of what the request asked for.
 */
export function orgScopeFilter(session: UserSession, column = 'organisation_id'): ScopeFilter {
  if (session.orgType === 'ENTIREFM' && !session.viewAsContext?.isViewAs) {
    return { filter: '', unrestricted: true, denyAll: false };
  }
  return {
    filter: `&${column}=eq.${encodeURIComponent(session.orgId)}`,
    unrestricted: false,
    denyAll: false,
  };
}

/**
 * Restricts a query to the sites the caller is scoped to, via membership_scopes.
 */
export function siteScopeFilter(session: UserSession, column = 'site_id'): ScopeFilter {
  const authorised = getAuthorizedSiteIds(session);
  if (authorised === '*') {
    return { filter: '', unrestricted: true, denyAll: false };
  }
  if (authorised.length === 0) {
    return { filter: '', unrestricted: false, denyAll: true };
  }
  const list = authorised.map((id) => encodeURIComponent(id)).join(',');
  return { filter: `&${column}=in.(${list})`, unrestricted: false, denyAll: false };
}

/**
 * Confirms the caller may act on a specific site, reading the site's owning
 * organisation so a client cannot reach another tenant's site by id.
 * Returns null when permitted, or the refusal to return.
 */
export async function assertSiteAccess(
  session: UserSession,
  siteId: string,
  siteOrganisationId?: string
): Promise<NextResponse | null> {
  if (!canAccessSite(session, siteId, siteOrganisationId)) {
    console.warn(
      `[portal-api-guard] Session ${session.personId} (${session.orgType}) denied access to site ${siteId}.`
    );
    return NextResponse.json(
      { success: false, error: 'Forbidden: this site is not within your authorised scope' },
      { status: 403 }
    );
  }
  return null;
}

/**
 * Resolves which field operative a request acts as.
 *
 * Field routes previously read the operative id from the request body with a
 * hardcoded demo default ('op-jack-turner'), so an unauthenticated caller could
 * act as whichever operative happened to be assigned to the visit. Identity now
 * comes from the verified session. Internal staff (and an audited View-As
 * context) may still act on behalf of an operative, because dispatch and
 * support legitimately do so.
 */
export function resolveFieldOperativeId(session: UserSession, requested?: unknown): string {
  const isInternal = session.orgType === 'ENTIREFM' || !!session.viewAsContext?.isViewAs;
  if (isInternal && typeof requested === 'string' && requested.trim().length > 0) {
    return requested.trim();
  }
  return session.personId;
}

/**
 * Asserts a granular permission on a session that has already been
 * authenticated and portal-checked. Returns the refusal to return, or null.
 *
 * Routes across the admin surface resolved a session and stopped there, so any
 * authenticated internal user — including READ_ONLY and narrow finance or
 * billing roles — could drive quote approval, compliance risk acceptance, asset
 * imports and estate mutations. SUPER_ADMIN / CEO / ADMINISTRATOR still satisfy
 * every permission (see hasPermission).
 */
export function denyWithoutPermission(
  session: UserSession | null,
  permission: PermissionCode
): NextResponse | null {
  if (!session) {
    return NextResponse.json(UNAUTHENTICATED, { status: 401 });
  }
  if (!hasPermission(session, permission)) {
    console.warn(
      `[api-guard] Session ${session.personId} (role=${session.role}) lacks required permission '${permission}'.`
    );
    return NextResponse.json(
      { success: false, error: `Forbidden: missing required permission '${permission}'` },
      { status: 403 }
    );
  }
  return null;
}
