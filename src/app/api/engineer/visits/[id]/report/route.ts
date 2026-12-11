import { NextRequest, NextResponse } from 'next/server';
import { submitDigitalServiceReport } from '@/server/field/operations-store';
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
      operativeId: requestedOperativeId,
      work_completed_narrative = 'Work completed in accordance with TAFM standard operating procedures.',
      engineer_recommendations = 'Continue routine planned maintenance schedule.',
      completion_outcome = 'COMPLETED',
      site_signatory,
      idempotencyKey = req.headers.get('x-idempotency-key') || undefined,
    } = body;

    // Identity comes from the verified session, never the request body.
    const operativeId = resolveFieldOperativeId(session, requestedOperativeId);

    const result = await submitDigitalServiceReport(
      id,
      operativeId,
      {
        work_completed_narrative,
        engineer_recommendations,
        completion_outcome,
        site_signatory,
      },
      idempotencyKey
    );

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      report: result.report,
      reportNumber: result.report?.report_number,
      revisionNumber: result.report?.revision_number,
      message: 'Service report submitted successfully for TAFM Operations validation.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
