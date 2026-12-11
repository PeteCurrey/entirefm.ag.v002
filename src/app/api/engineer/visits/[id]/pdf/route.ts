import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { generateServiceReportDocument } from '@/server/field/operations-store';
import { requireEngineerApi, resolveFieldOperativeId } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireEngineerApi();
  if (!guard.ok) return guard.response;
  const session = guard.session;
  try {
    const { id } = await params;

    // This previously fell back to a fabricated demo identity
    // ('op-jack-turner' / 'sup-test-01') whenever no session was present, which
    // let an unauthenticated caller generate a service report as that operative.
    // The guard above now supplies a verified session.
    const result = await generateServiceReportDocument(id, {
      personId: session.personId,
      orgId: session.orgId,
      role: session.role,
    });

    if (!result.success || !result.document) {
      return NextResponse.json({ error: result.error || 'Failed to generate document' }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      document: result.document,
      download_filename: `${result.document.report_reference}.pdf`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
