import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { getSiteAssetExposure } from '@/server/asset-intelligence';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ siteId: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Asset intelligence carries cost, failure and condition data for a client's
  // estate. Every route here authenticated and stopped, so any signed-in
  // session of any org type could read it; no contractor role holds this
  // permission, and the queries below are tenant-scoped on top of it.
  const permissionDenied = denyWithoutPermission(session, 'asset_intelligence:view');
  if (permissionDenied) return permissionDenied;

  const { siteId } = await context.params;
  const exposure = await getSiteAssetExposure(siteId, session);
  // Null means the site is outside this session's scope. Answered as 404 rather
  // than 403 so the response does not confirm that the site exists.
  if (!exposure) {
    return NextResponse.json({ error: 'Site not found' }, { status: 404 });
  }
  return NextResponse.json(exposure);
}
