import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { getAssetIntelligenceProfile } from '@/server/asset-intelligence';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ assetId: string }> }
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

  const { assetId } = await context.params;
  const profile = await getAssetIntelligenceProfile(assetId, session);

  if (!profile) {
    return NextResponse.json({ error: 'Asset not found or restricted' }, { status: 404 });
  }

  return NextResponse.json(profile);
}
