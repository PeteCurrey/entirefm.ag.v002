import { NextRequest, NextResponse } from 'next/server';
import { recordWorkStarted } from '@/server/field';
import { requireEngineerApi, resolveFieldOperativeId } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireEngineerApi();
  if (!guard.ok) return guard.response;
  const session = guard.session;

  const { id } = await context.params;
  const result = await recordWorkStarted(id, session);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
