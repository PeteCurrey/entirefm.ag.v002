/**
 * SERVICE REPORT REVIEW — POST /api/admin/service-reports/[id]/review
 * ===================================================================
 * Records the operations review decision on a submitted field service report.
 * Writes the decision only — see reviewServiceReport for why this does not
 * complete the linked work order or release it for billing.
 */

import { NextRequest, NextResponse } from 'next/server';
import { reviewServiceReport } from '@/server/field';
import { requireAdminApi } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminApi('operations:write');
  if (!guard.ok) return guard.response;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({} as any));
    const { decision, reason } = body;

    if (decision !== 'ACCEPTED' && decision !== 'REJECTED') {
      return NextResponse.json(
        { error: "decision must be 'ACCEPTED' or 'REJECTED'" },
        { status: 400 }
      );
    }

    const result = await reviewServiceReport(id, decision, guard.session, reason);
    if (!result.success) {
      // Not-found and wrong-state are caller errors, not server faults.
      const status = /not found/i.test(result.error || '')
        ? 404
        : /required|currently/i.test(result.error || '')
          ? 400
          : 500;
      return NextResponse.json({ error: result.error }, { status });
    }

    return NextResponse.json({
      success: true,
      report: result.report,
      message:
        decision === 'ACCEPTED'
          ? 'Service report accepted.'
          : 'Service report rejected and returned for correction.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 });
  }
}
