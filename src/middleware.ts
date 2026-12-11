import { NextResponse, type NextRequest } from 'next/server';

const PRODUCTION_HOSTNAME = 'www.tafm.co.uk';

/**
 * TAFM UNIFIED EDGE PROXY & MIDDLEWARE (Next.js 16)
 * ====================================================
 * Combines:
 * 1. Non-WWW Canonical 301 Redirect:
 *    Permanently redirects all traffic on 'tafm.co.uk' to 'www.tafm.co.uk'.
 * 2. Legacy /client to /clients 308 Redirect.
 * 3. Strict Context Separation:
 *    - Internal Admin Control Plane (/admin/*): Gated to internal TAFM staff only.
 *      Unauthenticated -> /admin/login. Authenticated non-admin -> /admin/access-denied.
 *    - Supplier Portal (/supplier-portal/*): Gated to SUPPLIER orgType.
 *    - Client Portal (/clients/*): Gated to CLIENT orgType.
 *    - Contractor Portal (/contractor/*): Gated to CONTRACTOR orgType.
 *    - Engineer Portal (/engineer/*): Gated to FIELD_ENGINEER role.
 * 4. Search Indexing Protection:
 *    Enforces 'X-Robots-Tag: noindex, nofollow, noarchive' across private routes.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';
  const hostname = host.split(':')[0].toLowerCase();
  const { pathname, search } = request.nextUrl;

  // 1. Non-WWW to WWW 308 Permanent Redirect (Preserves HTTP Method & Body on API / Form submissions)
  if (hostname === 'tafm.co.uk') {
    const destination = `https://${PRODUCTION_HOSTNAME}${pathname}${search}`;
    return NextResponse.redirect(destination, {
      status: 308,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  // 2. Controlled migration for legacy /client route -> /clients (308)
  if (pathname === '/client' || pathname.startsWith('/client/')) {
    const canonicalPath = pathname.replace(/^\/client/, '/clients');
    const redirectUrl = new URL(canonicalPath, request.url);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl, { status: 308 });
  }

  // 2b. Typo migration: /facilities-management-services-lond -> /facilities-management-services-london (301)
  if (pathname === '/facilities-management-services-lond' || pathname === '/facilities-management-services-lond/') {
    const destination = `https://${PRODUCTION_HOSTNAME}/facilities-management-services-london${search}`;
    return NextResponse.redirect(destination, {
      status: 301,
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  }

  // 3. Skip public static assets and API auth endpoints
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/enquiry') ||
    pathname.startsWith('/api/newsletter') ||
    pathname.startsWith('/branding') ||
    pathname === '/favicon.ico' ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/manifest.json'
  ) {
    return NextResponse.next();
  }

  // Helper to extract session payload safely
  const token = request.cookies.get('efm_session')?.value || request.cookies.get('efm_admin')?.value;
  let session: any = null;
  if (token) {
    try {
      const parts = token.split('.');
      if (parts.length === 2) {
        const payloadStr = Buffer.from(parts[0], 'base64url').toString('utf8');
        const parsed = JSON.parse(payloadStr);
        if (!parsed.expiresAt || parsed.expiresAt >= Date.now()) {
          session = parsed;
        }
      }
    } catch {
      session = null;
    }
  }

  // Extract Lobby Member session token
  const memberToken = request.cookies.get('efm_member_session')?.value;
  let memberSession: any = null;
  if (memberToken) {
    try {
      const parts = memberToken.split('.');
      if (parts.length === 2) {
        const payloadStr = Buffer.from(parts[0], 'base64url').toString('utf8');
        const parsed = JSON.parse(payloadStr);
        if (!parsed.expiresAt || parsed.expiresAt >= Date.now()) {
          memberSession = parsed;
        }
      }
    } catch {
      memberSession = null;
    }
  }

  // Inject x-pathname header so Server Components & Layouts know the requested path
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);

  // ─────────────────────────────────────────────────────────────────────────────
  // 4A-API. INTERNAL ADMIN API GATING (/api/admin/*)
  // ─────────────────────────────────────────────────────────────────────────────
  // The page gate below only matches /admin/* — it never covered the admin API
  // surface, which left every /api/admin/* handler without an inline session
  // check publicly callable. Gate it here and answer with JSON (never a
  // redirect) so fetch() callers receive a usable status code.
  const PUBLIC_ADMIN_API_ROUTES = ['/api/admin/login', '/api/admin/logout'];
  const isAdminApiRoute = pathname.startsWith('/api/admin/') || pathname === '/api/admin';

  if (isAdminApiRoute && !PUBLIC_ADMIN_API_ROUTES.includes(pathname)) {
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: sign in required' },
        { status: 401, headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } }
      );
    }
    if (session.orgType !== 'ENTIREFM') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: TAFM internal operations staff only' },
        { status: 403, headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } }
      );
    }
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4A-API2. PRIVATE PORTAL API GATING (/api/<portal>/*)
  // ─────────────────────────────────────────────────────────────────────────────
  // The same gap as /api/admin/*: the page gates below never matched /api/*,
  // so the engineer, contractor, client and field API surfaces were reachable
  // without a session. This is an edge gate only — it decodes the cookie but
  // does NOT verify its HMAC, so a forged cookie passes here. Real enforcement
  // lives in the route guards (src/server/identity/api-guard.ts), which verify
  // the signature; this layer exists to refuse anonymous traffic early.
  const PRIVATE_API_PREFIXES = [
    '/api/engineer/',
    '/api/contractor/',
    '/api/clients/',
    '/api/client/',
    '/api/field/',
    '/api/import/',
    '/api/asset-intelligence/',
    '/api/work-orders/',
  ];
  // Endpoints on those prefixes that must stay reachable without a session.
  const PUBLIC_API_EXCEPTIONS = [
    '/api/clients/jobs/log',    // public "log a job" intake
    '/api/clients/jobs/analyze',
  ];

  const isPrivateApiRoute =
    PRIVATE_API_PREFIXES.some((prefix) => pathname.startsWith(prefix)) &&
    !PUBLIC_API_EXCEPTIONS.some((p) => pathname === p || pathname.startsWith(p + '/'));

  if (isPrivateApiRoute && !session) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized: sign in required' },
      { status: 401, headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } }
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4A. INTERNAL ADMIN CONTROL PLANE GATING (/admin/*)
  // ─────────────────────────────────────────────────────────────────────────────
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isPublicAdminRoute = pathname === '/admin/login' || pathname === '/admin/access-denied';

  if (isAdminRoute) {
    // Public admin routes (Login & Access Denied)
    if (isPublicAdminRoute) {
      // If already authenticated as internal Admin and visiting /admin/login, bounce to /admin
      if (pathname === '/admin/login' && session?.orgType === 'ENTIREFM') {
        const adminUrl = new URL('/admin', request.url);
        return NextResponse.redirect(adminUrl);
      }
      const res = NextResponse.next({ request: { headers: requestHeaders } });
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    // Protected Admin Cockpit Subroutes (/admin, /admin/careers, /admin/finance, etc.)
    if (!session) {
      // Unauthenticated visitor -> dedicated admin login with return destination
      const adminLoginUrl = new URL('/admin/login', request.url);
      if (pathname !== '/admin') {
        adminLoginUrl.searchParams.set('next', pathname);
      }
      const res = NextResponse.redirect(adminLoginUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    // Authenticated user exists: verify internal TAFM authorization
    if (session.orgType !== 'ENTIREFM') {
      // Authenticated as Client, Supplier, Engineer, Contractor -> show explicit access denied screen
      // Do NOT destroy their session and do NOT redirect to public /login role cards
      const deniedUrl = new URL('/admin/access-denied', request.url);
      const res = NextResponse.redirect(deniedUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    // Valid internal TAFM admin session -> allow access
    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4B. SUPPLIER PORTAL GATING (/supplier-portal/*)
  // ─────────────────────────────────────────────────────────────────────────────
  const PUBLIC_SUPPLIER_ROUTES = [
    '/supplier-portal/register',
    '/supplier-portal/sign-in',
    '/supplier-portal/forgot-password',
    '/supplier-portal/reset-password',
    '/supplier-portal/verify-email',
  ];
  const AUTHENTICATED_SETUP_ROUTES = ['/supplier-portal/org-setup'];

  const isSupplierPortal = pathname === '/supplier-portal' || pathname.startsWith('/supplier-portal/');
  const isPublicSupplierRoute = PUBLIC_SUPPLIER_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + '/')
  );
  const isSetupRoute = AUTHENTICATED_SETUP_ROUTES.some(
    (p) => pathname === p || pathname.startsWith(p + '/')
  );
  const isPrivateSupplierPortal = isSupplierPortal && !isPublicSupplierRoute;

  // Gate for /supplier-portal/org-setup
  if (isSetupRoute) {
    if (!session) {
      const registerUrl = new URL('/supplier-portal/register', request.url);
      const res = NextResponse.redirect(registerUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }
  }

  // Dedicated Supplier Portal Security Gate (Strict SUPPLIER orgType only)
  if (isPrivateSupplierPortal) {
    if (!session) {
      const signInUrl = new URL('/supplier-portal/sign-in', request.url);
      if (pathname !== '/supplier-portal') {
        signInUrl.searchParams.set('redirect', pathname);
      }
      const res = NextResponse.redirect(signInUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    if (session.orgType !== 'SUPPLIER') {
      const res = NextResponse.redirect(new URL('/supplier-portal/sign-in?error=forbidden_supplier', request.url));
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4C. CLIENT, CONTRACTOR, & FIELD ENGINEER PORTAL GATING
  // ─────────────────────────────────────────────────────────────────────────────
  // Public Log a Job exemption: redirect unauthenticated visitors directly to public /log-a-job
  if (pathname === '/clients/log-a-job' && !session) {
    return NextResponse.redirect(new URL('/log-a-job', request.url));
  }

  const isPrivateClients = pathname === '/clients' || pathname.startsWith('/clients/');
  const isPrivateContractor = pathname === '/contractor' || pathname.startsWith('/contractor/');
  const isPrivateEngineer = pathname === '/engineer' || pathname.startsWith('/engineer/');

  if (isPrivateClients || isPrivateContractor || isPrivateEngineer) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      const res = NextResponse.redirect(loginUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    const isViewAs = !!session.viewAsContext?.isViewAs;

    // /clients is STRICTLY CLIENT (or internal View-As)
    if (isPrivateClients) {
      if (session.orgType !== 'CLIENT' && !isViewAs) {
        return NextResponse.redirect(new URL('/login?error=forbidden_client', request.url));
      }
    }

    // /contractor is CONTRACTOR or APPROVED SUPPLIER (or internal View-As)
    if (isPrivateContractor) {
      const isAllowedContractorOrg =
        session.orgType === 'CONTRACTOR' ||
        (session.orgType as string) === 'SUPPLIER' ||
        session.orgType === 'ENTIREFM';

      if (!isAllowedContractorOrg && !isViewAs) {
        return NextResponse.redirect(new URL('/login?error=forbidden_contractor', request.url));
      }
    }

    // /engineer is STRICTLY FIELD ENGINEER
    if (isPrivateEngineer) {
      const isEngineerRole = session.role === 'ENGINEER' || session.role === 'CONTRACTOR_ENGINEER';
      if (!isEngineerRole && !isViewAs && session.orgType !== 'ENTIREFM') {
        return NextResponse.redirect(new URL('/login?error=forbidden_engineer', request.url));
      }
    }

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4D. LOBBY MEMBER PRIVATE AREA GATING (/member/* & /lobby/messages/*)
  // ─────────────────────────────────────────────────────────────────────────────
  const isMemberRoute = pathname === '/member' || pathname.startsWith('/member/');
  const isPrivateLobbyRoute =
    pathname.startsWith('/lobby/messages') ||
    pathname.startsWith('/lobby/notifications') ||
    pathname.startsWith('/lobby/preferences');

  if (isMemberRoute || isPrivateLobbyRoute) {
    if (!memberSession) {
      const signInUrl = new URL('/sign-in', request.url);
      signInUrl.searchParams.set('redirect', pathname);
      const res = NextResponse.redirect(signInUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    if (memberSession.status === 'pending_verification') {
      const verifyUrl = new URL('/verify-email', request.url);
      if (memberSession.email) {
        verifyUrl.searchParams.set('email', memberSession.email);
      }
      const res = NextResponse.redirect(verifyUrl);
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    if (memberSession.status !== 'active') {
      const res = NextResponse.redirect(new URL('/sign-in?error=account_restricted', request.url));
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
      return res;
    }

    const res = NextResponse.next({ request: { headers: requestHeaders } });
    res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
    return res;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. HOSTNAME-AWARE SEARCH INDEXING PROTECTION FOR PUBLIC ROUTES
  // ─────────────────────────────────────────────────────────────────────────────
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  const isProductionHost = hostname === PRODUCTION_HOSTNAME || hostname === 'localhost' || hostname === '127.0.0.1';
  const isExplicitlyDisallowed = process.env.DISALLOW_SEARCH_INDEXING === 'true';

  // Apply noindex only to staging/preview deployments (e.g. *.vercel.app) or if explicitly disallowed
  if ((!isProductionHost && process.env.ALLOW_SEARCH_INDEXING !== 'true') || isExplicitlyDisallowed) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for static files and asset directories:
     */
    '/((?!_next/static|_next/image|favicon.ico|logos|video|branding|Images).*)',
  ],
};
