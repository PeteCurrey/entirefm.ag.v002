import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { completeWorkOrder, isWorkflowViolation } from '@/server/work';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session || session.orgType !== 'ENTIREFM') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const permissionDenied = denyWithoutPermission(session, 'operations:write');
  if (permissionDenied) return permissionDenied;

    try {
    const { id } = await context.params;
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      // Empty body allowed
    }

    const workOrder = await completeWorkOrder({
      work_order_id: id,
      completion_notes: body.completion_notes,
      actual_cost_gbp: body.actual_cost_gbp,
      actual_revenue_gbp: body.actual_revenue_gbp,
      // An override is only honoured with a recorded reason, and is audited.
      managerOverride: body.manager_override === true,
      overrideReason: body.override_reason,
      overridingPersonId: session.personId,
    });

    return NextResponse.json({
      success: true,
      workOrder,
    });
  } catch (err: any) {
    // A blocked evidence gate or illegal transition is a client conflict, not a
    // server fault — return 409 with the specific blocking reasons.
    if (isWorkflowViolation(err)) {
      return NextResponse.json(
        { error: err.message, code: err.code, reasons: err.reasons },
        { status: err.httpStatus }
      );
    }
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
