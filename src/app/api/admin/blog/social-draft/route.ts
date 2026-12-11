import { NextResponse } from 'next/server';
import { generateLinkedInDraft } from '@/server/newsletter/linkedin';
import { requireAdminApi } from '@/server/identity/api-guard';

export async function POST(req: Request) {
  const guard = await requireAdminApi('comms:access');
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const draft = generateLinkedInDraft(body);
    return NextResponse.json({ success: true, draft });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
