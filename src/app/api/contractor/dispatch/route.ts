import { NextRequest, NextResponse } from 'next/server';
import { requireContractorApi, resolveFieldOperativeId } from '@/server/identity/api-guard';
import {
  listVisitsForProvider,
  listFieldOperatives,
  assignOperativeToVisit,
  evaluateOperativeCompetencyForJob,
} from '@/server/field/operations-store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const guard = await requireContractorApi();
  if (!guard.ok) return guard.response;
  const session = guard.session;

  try {
    // The provider org was previously read from the query string with a demo
    // default, so any caller could list another contractor's visits and
    // operatives. It is now pinned to the caller's own organisation; internal
    // staff may still target a provider explicitly for dispatch support.
    const { searchParams } = new URL(req.url);
    const requestedProviderOrgId = searchParams.get('providerOrgId');
    const providerOrgId =
      session.orgType === 'ENTIREFM' && requestedProviderOrgId
        ? requestedProviderOrgId
        : session.orgId;

    const [visits, operatives] = await Promise.all([
      listVisitsForProvider(providerOrgId),
      listFieldOperatives(providerOrgId),
    ]);

    const operativesWithCompetencies = operatives.map((op) => ({
      ...op,
      competencies_summary: op.competencies.map((c) => c.title).join(', '),
    }));

    return NextResponse.json({
      providerOrgId,
      visits,
      operatives: operativesWithCompetencies,
      unassignedCount: visits.filter((v) => !v.assigned_engineer_id || v.status === 'AWARDED').length,
      activeCount: visits.filter((v) => ['ASSIGNED', 'TRAVELLING', 'ARRIVED', 'IN_PROGRESS'].includes(v.status)).length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireContractorApi();
  if (!guard.ok) return guard.response;
  const session = guard.session;

  try {
    const body = await req.json();
    const { visitId, operativeId, providerOrgId: requestedProviderOrgId, dispatcherName } = body;
    const providerOrgId =
      session.orgType === 'ENTIREFM' && requestedProviderOrgId
        ? requestedProviderOrgId
        : session.orgId;

    if (!visitId || !operativeId) {
      return NextResponse.json({ error: 'visitId and operativeId are required' }, { status: 400 });
    }

    const result = await assignOperativeToVisit(visitId, operativeId, providerOrgId, dispatcherName);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      visit: result.visit,
      message: `Operative ${result.visit?.assigned_engineer_name} assigned successfully.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
