/**
 * EXCEPTION TRIAGE — POST /api/admin/operational-exceptions/[id]/triage
 * =====================================================================
 * Acknowledge (take ownership of) or resolve an active operational exception.
 * Records the triage decision only — see triageOperationalException for why this
 * does not complete work orders, clear SLA clocks or touch billing.
 */

import { NextRequest, NextResponse } from 'next/server';
import { triageOperationalException } from '@/server/work/live-control';
import { requireAdminApi } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminApi('operations:write');
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({} as any));
    const { action, notes } = body;

    if (action !== 'ACKNOWLEDGE' && action !== 'RESOLVE') {
      return NextResponse.json(
        { error: "action must be 'ACKNOWLEDGE' or 'RESOLVE'" },
        { status: 400 }
      );
    }

    const result = await triageOperationalException(
      id,
      action,
      { personId: guard.session.personId, name: guard.session.name || 'TAFM Operations' },
      notes
    );

    if (!result.success) {
      const status = /not found/i.test(result.error || '')
        ? 404
        : /already|can be/i.test(result.error || '')
          ? 409
          : 500;
      return NextResponse.json({ error: result.error }, { status });
    }

    return NextResponse.json({
      success: true,
      exception: result.exception,
      message: action === 'ACKNOWLEDGE' ? 'Exception acknowledged.' : 'Exception resolved.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 });
  }
}
