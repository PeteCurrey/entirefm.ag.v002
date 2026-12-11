import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { approveQuoteToIssue } from '@/server/commercial';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const permissionDenied = denyWithoutPermission(session, 'quote:approve');
  if (permissionDenied) return permissionDenied;

  const { id } = await params;

  try {
    const body = await request.json().catch(() => ({}));
    const notes = body.notes || '';

    const result = await approveQuoteToIssue(id, notes, session);
    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to approve quote' }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: 'Quote approved for issuing' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
