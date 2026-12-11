import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { dbQuery } from '@/server/db/client';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export async function GET(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const permissionDenied = denyWithoutPermission(session, 'commercial:read');
  if (permissionDenied) return permissionDenied;

    const { data } = await dbQuery<any[]>('commercial_exceptions?select=*&order=created_at.desc');
  return NextResponse.json({ data: data || [] });
}
