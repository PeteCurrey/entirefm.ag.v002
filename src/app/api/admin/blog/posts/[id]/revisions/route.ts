import { NextRequest, NextResponse } from 'next/server';
import { listPostRevisions } from '@/server/blog/posts';
import { requireAdminApi } from '@/server/identity/api-guard';

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdminApi('comms:access');
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const revisions = await listPostRevisions(id);
  return NextResponse.json(revisions);
}
