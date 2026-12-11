import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, requireAdminSession } from '@/server/identity';
import { generateAuditPack, exportAuditPack } from '@/server/compliance';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    requireAdminSession(session);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }

  const permissionDenied = denyWithoutPermission(session, 'compliance:audit_generate');
  if (permissionDenied) return permissionDenied;

  const body = await req.json();
  const pack = await generateAuditPack(body, session);
  return NextResponse.json({ success: true, pack });
}
