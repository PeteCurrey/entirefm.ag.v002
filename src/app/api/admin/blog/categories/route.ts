import { NextResponse } from 'next/server';
import { memoryStore } from '@/server/blog/store';
import { BlogCategory } from '@/server/blog/types';
import { requireAdminApi } from '@/server/identity/api-guard';

export async function GET() {
  const guard = await requireAdminApi('comms:access');
  if (!guard.ok) return guard.response;

  return NextResponse.json(memoryStore.categories);
}

export async function POST(req: Request) {
  const guard = await requireAdminApi('comms:access');
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const category: BlogCategory = {
    id: `cat-${Date.now()}`,
    name: body.name,
    slug: body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    description: body.description || '',
    isActive: true,
    sortOrder: memoryStore.categories.length + 1,
    postCount: 0,
  };
  memoryStore.categories.push(category);
  return NextResponse.json(category, { status: 201 });
}
