/**
 * COMMERCIAL EXCEPTION RESOLVE — POST /api/admin/commercial/exceptions/[id]/resolve
 * =================================================================================
 * Clears a commercial exception off the desk and records who resolved it, when,
 * and why. Records the resolution only — see resolveCommercialException for why
 * this does not re-price quotes, add missing rates or raise missing POs.
 */

import { NextRequest, NextResponse } from 'next/server';
import { resolveCommercialException } from '@/server/commercial';
import { requireAdminApi } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminApi('commercial:write');
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({} as any));
    const { notes } = body;

    const result = await resolveCommercialException(id, guard.session, notes);

    if (!result.success) {
      const status = /not found/i.test(result.error || '')
        ? 404
        : /already/i.test(result.error || '')
          ? 409
          : /required/i.test(result.error || '')
            ? 400
            : 500;
      return NextResponse.json({ error: result.error }, { status });
    }

    return NextResponse.json({
      success: true,
      exception: result.exception,
      message: 'Exception resolved.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 });
  }
}
