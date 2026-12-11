import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, requireAdminSession } from '@/server/identity';
import { listCertificates } from '@/server/compliance';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    requireAdminSession(session);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }

  const permissionDenied = denyWithoutPermission(session, 'compliance:read');
  if (permissionDenied) return permissionDenied;

  const { searchParams } = new URL(req.url);
  const siteId = searchParams.get('siteId') || undefined;
  const status = searchParams.get('status') || undefined;

  const certs = await listCertificates({ siteId, status }, session);
  return NextResponse.json({ success: true, certificates: certs });
}
