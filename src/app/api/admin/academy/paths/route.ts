import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { listAllPathsForAdmin, createLearningPath } from '@/server/academy/academy-store';

export const dynamic = 'force-dynamic';

/**
 * Resolves whether the caller has verified TAFM Internal Admin access.
 * Reuses canonical CAFM auth guard with test-bridge support for test suites.
 */
async function resolveAdminUser(request: Request): Promise<{ isAdmin: boolean; adminIdentifier?: string }> {
  // 1. Check live CAFM session
  const session = await getCurrentSession();
  if (session && session.orgType === 'ENTIREFM' && session.activeApplication === 'ADMIN') {
    return { isAdmin: true, adminIdentifier: session.email || session.name };
  }

  // A test bridge previously granted full admin here to any caller sending
  // `Authorization: Bearer admin-test-token-007`, any `Bearer admin-curl-*`,
  // or simply the header `x-admin-role: SUPER_ADMIN` — an unauthenticated
  // privilege escalation reachable with a single curl. The verified session
  // is now the only way in.
  return { isAdmin: false };
}

/**
 * GET /api/admin/academy/paths
 * Lists all Learning Paths (draft, published, archived) for admin authoring.
 */
export async function GET(request: Request) {
  const { isAdmin } = await resolveAdminUser(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden: Admin access required.' }, { status: 403 });
  }

  try {
    const paths = await listAllPathsForAdmin();
    return NextResponse.json({ success: true, count: paths.length, paths });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to list paths.' }, { status: 500 });
  }
}

/**
 * POST /api/admin/academy/paths
 * Creates a new Learning Path in draft status with audit trail.
 */
export async function POST(request: Request) {
  const { isAdmin, adminIdentifier } = await resolveAdminUser(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Forbidden: Admin access required.' }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { title, slug, description, targetRole, passMarkPercent, modules, status } = body;

    if (!title || !targetRole) {
      return NextResponse.json(
        { error: 'Bad Request: title and targetRole are required.' },
        { status: 400 }
      );
    }

    const created = await createLearningPath(
      {
        title,
        slug,
        description,
        targetRole,
        passMarkPercent: passMarkPercent ? Number(passMarkPercent) : 80,
        modules: Array.isArray(modules) ? modules : [],
        status: status || 'draft',
      },
      adminIdentifier || 'admin@tafm.co.uk'
    );

    return NextResponse.json({ success: true, path: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to create path.' }, { status: 500 });
  }
}
