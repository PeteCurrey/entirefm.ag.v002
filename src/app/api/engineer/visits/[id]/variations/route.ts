import { NextRequest, NextResponse } from 'next/server';
import { requestVariation } from '@/server/field/operations-store';
import { requireEngineerApi, resolveFieldOperativeId } from '@/server/identity/api-guard';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  const guard = await requireEngineerApi();
  if (!guard.ok) return guard.response;
  const session = guard.session;
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      reason,
      additional_scope,
      estimated_labour_hours,
      estimated_parts_cost_gbp,
      operativeId: requestedOperativeId,
      idempotencyKey = req.headers.get('x-idempotency-key') || undefined,
    } = body;

    // Identity comes from the verified session, never the request body.
    const operativeId = resolveFieldOperativeId(session, requestedOperativeId);

    if (!reason || !additional_scope || estimated_labour_hours === undefined || estimated_parts_cost_gbp === undefined) {
      return NextResponse.json(
        { error: 'reason, additional_scope, estimated_labour_hours, and estimated_parts_cost_gbp are required' },
        { status: 400 }
      );
    }

    const result = await requestVariation(
      id,
      {
        reason,
        additional_scope,
        estimated_labour_hours: Number(estimated_labour_hours),
        estimated_parts_cost_gbp: Number(estimated_parts_cost_gbp),
      },
      idempotencyKey,
      operativeId
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      variation: result.variation,
      message: result.variation?.nte_breached
        ? 'Variation requested. Total estimate exceeds standard NTE ceiling and requires TAFM client approval.'
        : 'Variation requested and queued for approval.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
