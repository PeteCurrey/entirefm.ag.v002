import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { listAssetCandidates, createAssetCandidate } from '@/server/ppm';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const permissionDenied = denyWithoutPermission(session, 'estate:read');
  if (permissionDenied) return permissionDenied;

    const { searchParams } = new URL(request.url);
  const candidates = await listAssetCandidates({
    clientAccountId: searchParams.get('clientAccountId') || undefined,
    siteId: searchParams.get('siteId') || undefined,
    status: searchParams.get('status') || undefined,
  });
  return NextResponse.json({ candidates });
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const permissionDenied = denyWithoutPermission(session, 'asset_intelligence:manage');
  if (permissionDenied) return permissionDenied;

    let body: any = {};
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (!body.clientAccountId || !body.proposedName || !body.sourceType) {
    return NextResponse.json({ error: 'clientAccountId, proposedName, sourceType required' }, { status: 400 });
  }
  const result = await createAssetCandidate(body, session);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ id: result.id });
}
