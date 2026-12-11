import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { getHighCostAssets } from '@/server/asset-intelligence';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export async function GET(request: NextRequest) {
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

  const url = new URL(request.url);
  const siteId = url.searchParams.get('siteId') || undefined;
  const periodDays = parseInt(url.searchParams.get('days') || '365', 10);
  const limit = parseInt(url.searchParams.get('limit') || '20', 10);

  const assets = await getHighCostAssets({ scope: session, siteId }, periodDays, limit);
  return NextResponse.json(assets);
}
