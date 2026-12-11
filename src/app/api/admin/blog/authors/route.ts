import { NextResponse } from 'next/server';
import { memoryStore } from '@/server/blog/store';
import { requireAdminApi } from '@/server/identity/api-guard';

export async function GET() {
  const guard = await requireAdminApi('comms:access');
  if (!guard.ok) return guard.response;

  return NextResponse.json(memoryStore.authors);
}
